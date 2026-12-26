/**
 * Structured conversational state + typo tolerance + anti-repetition fallback policy.
 * Keeps conversational continuity independent of fragile re-parsing of assistant prose.
 * Database/documents remain the sole authority for official facts.
 */
export type ChatIntent =
  | 'catalogue'
  | 'document'
  | 'mixed'
  | 'orientation'
  | 'general'
  | 'action'
  | 'topic_opening'
  | 'followup'
  | 'clarification_reply'
  | 'greeting'
  | 'unknown';

export type ProfileSlot = 'diplome' | 'niveau' | 'domaine' | 'objectifs';

export type OrientationProfileState = Partial<Record<ProfileSlot, string>>;

export type PendingClarification = {
  kind:
    | 'orientation_slot'
    | 'orientation_retry'
    | 'catalogue_slot'
    | 'school_choice'
    | 'subject_intent';
  slot?: ProfileSlot | 'school' | 'formation' | 'year' | 'period';
  originalIntent?: ChatIntent;
  originalQuestion?: string;
  subject?: string;
};

export type ConversationState = {
  activeIntent: ChatIntent | null;
  schoolCodes: string[];
  groupScope: 'NAU' | null;
  formation: string | null;
  lastCatalogueKind: string | null;
  year: number | null;
  period: string | null;
  level: string | null;
  profile: OrientationProfileState;
  pending: PendingClarification | null;
  lastFallbackKey: string | null;
  fallbackCount: number;
  updatedAt: number;
};

export function createEmptyState(): ConversationState {
  return {
    activeIntent: null,
    schoolCodes: [],
    groupScope: null,
    formation: null,
    lastCatalogueKind: null,
    year: null,
    period: null,
    level: null,
    profile: {},
    pending: null,
    lastFallbackKey: null,
    fallbackCount: 0,
    updatedAt: Date.now(),
  };
}

const STATE_TTL_MS = 2 * 60 * 60 * 1000;
const MAX_STATES = 500;

export class ConversationStateStore {
  private readonly states = new Map<number, ConversationState>();

  get(conversationId: number): ConversationState {
    const existing = this.states.get(conversationId);
    if (existing && Date.now() - existing.updatedAt <= STATE_TTL_MS) {
      return existing;
    }
    const fresh = createEmptyState();
    this.set(conversationId, fresh);
    return fresh;
  }

  set(conversationId: number, state: ConversationState): void {
    state.updatedAt = Date.now();
    this.states.delete(conversationId);
    this.states.set(conversationId, state);
    if (this.states.size > MAX_STATES) {
      const oldest = this.states.keys().next().value;
      if (oldest !== undefined) this.states.delete(oldest);
    }
  }

  clear(conversationId: number): void {
    this.states.delete(conversationId);
  }
}

const normRaw = (s: string) =>
  s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();

/** Conservative typo normalization for frequent French/English chat slips. */
export function normalizeTypos(text: string): string {
  return text
    .replace(/\b(onjour|bnjour|bonjou|bjr|bonjr)\b/gi, 'bonjour')
    .replace(/\b(fill?i[eèé]res?|fili[eèé]rre?s?)\b/gi, 'filières')
    .replace(/\b(formtions?|formaton?s?)\b/gi, 'formations')
    .replace(/\b(tarrifs?|tariifs?|tarfis?)\b/gi, 'tarifs')
    .replace(/\b(mati[eèé]rres?|matires?)\b/gi, 'matières')
    .replace(/\b(ing[eèé]nieures?|ing[eèé]nieu?r|ingeneiur)\b/gi, 'ingénieur')
    .replace(/\b(bacheliee?r?s?|bachlier)\b/gi, 'bachelier')
    .replace(/\b(mastr?e?r?s?|mast[eèé]res?)\b/gi, (m) =>
      normRaw(m).startsWith('mast') && m.length >= 6 ? m : m,
    )
    .replace(/\b(sp[eèé]cialit[eèé]s?|sp[eèé]cialite)\b/gi, 'spécialités')
    .replace(/\bgenie\s+info\b/gi, 'génie informatique')
    .replace(/\b(durr?[eèé]e?)\b/gi, 'durée')
    .replace(/\b(pr[eèé]requis?e?s?)\b/gi, 'prérequis')
    .replace(/\b(orientaion|orienttion)\b/gi, 'orientation')
    .replace(/\b(progr?am?mes?)\b/gi, 'programme')
    .replace(/\b(d[eèé]marche[s]?)\b/gi, 'démarches')
    .replace(/\b(frai|frais)\b/gi, 'frais');
}

export const NAU_SCHOOLS = ['IIT', 'ISA', 'ISB'] as const;

export function extractSchoolScope(text: string): {
  schoolCodes: string[];
  groupScope: 'NAU' | null;
} {
  const words = normRaw(text).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const padded = ` ${words} `;
  const found: string[] = [];
  if (
    padded.includes(' iit ') ||
    padded.includes(' institut international de technologie ')
  ) {
    found.push('IIT');
  }
  if (
    padded.includes(' isa ') ||
    padded.includes(' international school of architecture ')
  ) {
    found.push('ISA');
  }
  if (
    padded.includes(' isb ') ||
    padded.includes(' international school of business ')
  ) {
    found.push('ISB');
  }
  if (found.length) {
    return { schoolCodes: found, groupScope: null };
  }
  if (
    padded.includes(' nau ') ||
    padded.includes(' north american private university ') ||
    padded.includes(' groupe nau ')
  ) {
    return { schoolCodes: [...NAU_SCHOOLS], groupScope: 'NAU' };
  }
  return { schoolCodes: [], groupScope: null };
}

export function extractLevelHint(text: string): {
  catalogLevel: string | null;
  postBacOnly: boolean;
  entryLevel: string | null;
} {
  const q = normRaw(text).replace(/[’']/g, ' ').replace(/[^\p{L}\p{N}+]+/gu, ' ').trim();
  const mentionsMaster = /\b(?:masters?|masteres?|msc|mba)\b/.test(q);
  const mentionsEngineer = /\b(?:(?:cycle|formations?|filieres?|diplome)\s+)?ingenieurs?\b/.test(q);
  // Separate an already earned qualification from a requested study cycle.
  // Without this, "j'ai un master et je veux continuer" is misread as a
  // request to list master's programmes rather than pathways after a master.
  const masterCredential = /\b(?:j ai|je suis titulaire d|titulaire d|diplome de|diplome en|avec un|avec une|j ai obtenu|je viens d obtenir|apres un|apres une|apres mon|apres ma)\s+(?:un|une|mon|ma)?\s*(?:masters?|masteres?|msc|mba)\b/.test(q);
  const engineerCredential = /\bje suis (?:un )?ingenieur(?: diplome)?\b/.test(q)
    || /\b(?:diplome d ingenieur|titulaire d un diplome d ingenieur|apres un diplome d ingenieur)\b/.test(q);
  const masterTarget = mentionsMaster && !masterCredential;
  const engineerTarget = mentionsEngineer && !engineerCredential;
  const continuing = isStudyContinuationRequest(q);
  const bacPlus = q.match(/\bbac\s*\+\s*(\d+)\b/);
  const hasLicence = /\b(?:licences?|bachelors?|licencie\w*)\b/.test(q);
  const hasPrepa = /\b(?:prepa|preparatoire|classes preparatoires)\b/.test(q);
  const hasBac2 = /\b(?:bts|dut|technicien(?:ne)? superieur\w*)\b/.test(q);
  const entryLevel = masterCredential || engineerCredential
    ? 'Bac+5'
    : bacPlus
    ? `Bac+${bacPlus[1]}`
    : hasLicence
      ? 'Bac+3'
      : hasPrepa || hasBac2
        ? 'Bac+2'
        : null;

  // Keep a specifically requested target cycle. A broad continuation request
  // is filtered by the user's entry qualification instead of assuming that
  // every licence holder is asking only about a mastère.
  if (masterTarget && !engineerTarget) return { catalogLevel: 'master', postBacOnly: false, entryLevel: continuing ? entryLevel : null };
  if (engineerTarget && !masterTarget) return { catalogLevel: 'ingenieur', postBacOnly: false, entryLevel: continuing ? entryLevel : null };
  if (continuing && entryLevel) return { catalogLevel: null, postBacOnly: false, entryLevel };
  if (masterTarget && engineerTarget) return { catalogLevel: null, postBacOnly: false, entryLevel };

  if (/\b(?:bachelier\w*|apres le bac|post bac|baccalaureat|terminale|lyceen\w*)\b/.test(q)) {
    return { catalogLevel: null, postBacOnly: true, entryLevel: 'Bac' };
  }
  if (bacPlus) return { catalogLevel: null, postBacOnly: false, entryLevel };
  if (hasLicence) return { catalogLevel: 'licence', postBacOnly: false, entryLevel: null };
  return { catalogLevel: null, postBacOnly: false, entryLevel: null };
}

export function isStudyContinuationRequest(text:string):boolean {
  const q=normRaw(text).replace(/[’']/g,' ').replace(/[^\p{L}\p{N}+]+/gu,' ').trim();
  return /\b(?:apres|suites?|poursuivre|poursuite|continuer|continue|etudes suivantes|niveau superieur|possibilites?|possibles?|options?|formations? accessibles?|parcours possibles?|que puis je faire|what can i do|what are my options|what next)\b/.test(q);
}

export function isShortSchoolSelection(text: string): string[] {
  const words = normRaw(text).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  if (words.split(/\s+/).filter(Boolean).length > 8) return [];
  const { schoolCodes, groupScope } = extractSchoolScope(text);
  if (!schoolCodes.length) return [];
  if (groupScope === 'NAU') return [...NAU_SCHOOLS];
  // Avoid hijacking a full catalogue/document question that just happens to mention a school.
  if (
    /\b(tarifs?|frais|prix|duree|matieres?|modules?|langue|horaires?|reglement|conditions?|prerequis|bourses?|stage|modalites?)\b/.test(
      words,
    )
  ) {
    return [];
  }
  return schoolCodes;
}

export function isShortLevelValue(text: string): string | null {
  const q = normRaw(text).replace(/[’']/g, ' ').replace(/[^\p{L}\p{N}+]+/gu, ' ').trim();
  if (q.split(/\s+/).filter(Boolean).length > 5) return null;
  const bacPlus = q.match(/^(?:j ai (?:un )?|niveau )?(bac\s*\+\s*\d+)$/);
  if (bacPlus) return bacPlus[1].replace(/\s+/g, '');
  if (/^(?:j ai (?:le |un )?|niveau )?(bac|baccalaureat|bachelier|terminale|prepa|preparatoire)$/.test(q)) {
    return text.trim().slice(0, 60);
  }
  return null;
}

export function isShortDomainValue(text: string): string | null {
  const q = normRaw(text).replace(/[’']/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  if (q.split(/\s+/).filter(Boolean).length > 6) return null;
  if (
    /\b(genie informatique|genie logiciel|genie civil|genie industriel|genie mecanique|genie biomedical|genie des procedes|informatique|data science|data|intelligence artificielle|ia|architecture|business|commerce|finance|marketing|gestion|reseaux|cybersecurite|mecatronique|biotechnologie|electronique|systemes embarques|energies? renouvelables?|developpement|programmation)\b/.test(
      q,
    )
  ) {
    return text.trim().slice(0, 80);
  }
  return null;
}

export type NluResult = {
  intent: ChatIntent;
  schoolCodes: string[];
  groupScope: 'NAU' | null;
  formation: string | null;
  year: number | null;
  period: string | null;
  diploma: string | null;
  level: string | null;
  domain: string | null;
  goal: string | null;
  standaloneQuery: string;
  needsClarification: boolean;
  clarificationQuestion: string | null;
  confidence: number;
};

/**
 * Guarantees we never repeat the exact same fallback message twice in a row.
 * After a first abstention, switches to actionable guidance based on state.
 */
export function buildAntiRepeatFallback(
  state: ConversationState,
  candidateResponse: string,
  fallbackKey: string,
): { response: string; key: string } {
  const repeated =
    state.fallbackCount >= 1 || state.lastFallbackKey === fallbackKey;
  if (!repeated) {
    return { response: candidateResponse, key: fallbackKey };
  }
  if (state.fallbackCount === 1) {
    const schoolHint =
      state.schoolCodes.length === 1
        ? ` pour ${state.schoolCodes[0]}`
        : '';
    return {
      key: `${fallbackKey}:guided`,
      response:
        `Je n’ai toujours pas trouvé de source publiée précise${schoolHint}. Pour que je puisse vous répondre tout de suite, choisissez une option :\n` +
        `- **Lister les formations** d’une école (IIT, ISA ou ISB)\n` +
        `- **Consulter un tarif, une durée ou les matières** en nommant la formation\n` +
        `- **Être orienté** selon votre diplôme, votre niveau (Bac, Bac+2, Bac+3…) et votre domaine\n` +
        `- **Poser une question générale** (ex. définition, méthode, comparaison)`,
    };
  }
  return {
    key: `${fallbackKey}:reset`,
    response:
      'Pour éviter de tourner en rond, dites-moi simplement en une phrase l’établissement souhaité (**IIT**, **ISA** ou **ISB**) et le sujet (**formations**, **tarifs**, **conditions d’admission**, **langue d’enseignement** ou **orientation**).',
  };
}
