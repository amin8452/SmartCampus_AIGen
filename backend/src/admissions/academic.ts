import type { Subject } from './equivalence.js';

export function normalized(text: string) {
  return text
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}
const numberValue = (v: string) =>
  /^\d+(?:[.,]\d+)?\s*(?:h|ects)?$/i.test(v.trim())
    ? parseFloat(v.replace(',', '.'))
    : null;
export function proposeSubjects(text: string): Subject[] {
  const out: Subject[] = [];
  let header: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const cols = line.split(/\s*[;|\t]\s*|\s{2,}/).map((x) => x.trim());
    if (cols.length < 2) continue;
    const labels = cols.map(normalized);
    if (
      labels.some((x) =>
        /^(matiere|module|intitule|subject|nom|enseignement)/.test(x),
      ) &&
      labels.some((x) =>
        /credit|ects|heure|description|volume|competence/.test(x),
      )
    ) {
      header = labels;
      continue;
    }
    const at = (re: RegExp) => cols[header.findIndex((x) => re.test(x))] || '';
    const name =
      at(/^(matiere|intitule|subject|nom|enseignement)/) ||
      at(/^module/) ||
      cols[0];
    if (
      !name ||
      name.length > 250 ||
      /^(total|semestre|annee|page)\b/.test(normalized(name))
    )
      continue;
    const credits = numberValue(
      header.length
        ? at(/credit|ects/)
        : cols.find((c) => /ects/i.test(c)) || '',
    );
    const hours = numberValue(
      header.length
        ? at(/heures?|volume|^vh$/)
        : cols.find((c) => /\d\s*h$/i.test(c)) || '',
    );
    const description = at(/description|contenu|programme/),
      skills = at(/competence|acquis/);
    if (
      (credits !== null || hours !== null || description || skills) &&
      !out.some((s) => s.name === name)
    )
      out.push({ name, credits, hours, description, skills });
  }
  return out.slice(0, 100);
}
export async function similarities(
  sources: string[],
  targets: string[],
): Promise<number[][] | null> {
  if (!sources.length || !targets.length || sources.length > 100) return null;
  // The local embedding endpoint accepts at most 300 targets. Preserve row order.
  if (targets.length > 300) {
    const joined = sources.map(() => [] as number[]);
    for (let i = 0; i < targets.length; i += 300) {
      const part = await similarities(sources, targets.slice(i, i + 300));
      if (!part) return null;
      part.forEach((row, j) => joined[j].push(...row));
    }
    return joined;
  }
  try {
    const base = (
      process.env.AI_SERVICE_URL || 'http://localhost:8000'
    ).replace(/\/+$/, '');
    const r = await fetch(base + '/api/v1/academic/similarity', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sources, targets }),
      signal: AbortSignal.timeout(60000),
    });
    if (!r.ok) return null;
    const { scores } = (await r.json()) as { scores: number[][] };
    if (
      scores.length === sources.length &&
      scores.every(
        (row) => row.length === targets.length && row.every(v => Number.isFinite(v) && v >= -1 && v <= 1),
      )
    )
      return scores;
  } catch {
    /* A service outage must not imply equivalence. */
  }
  return null;
}
const numbers =
  'zéro un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize'
    .split(' ')
    .map(normalized);
function canonical(s: string) {
  const value = normalized(s)
      .replace(/[.!?]+$/, '')
      .trim(),
    i = numbers.indexOf(value);
  return i >= 0 ? String(i) : value;
}
export async function assess(
  answer: string,
  reference: string,
  criteria: string,
) {
  if (canonical(answer) && canonical(answer) === canonical(reference))
    return {
      evaluation: 'CORRECT_EXACT',
      reason: 'Référence reconnue après normalisation',
      similarity: 1,
    };
  const matrix = await similarities([answer], [reference, criteria]);
  const tokens = (s: string) =>
    normalized(s)
      .split(/[^\p{L}\d]+/u)
      .filter((t) => t.length >= 4);
  const found = new Set(tokens(answer));
  const terms = [...new Set(tokens(criteria))];
  return {
    evaluation: 'A_EXAMINER',
    similarity: matrix?.[0][0] ?? null,
    criteriaSimilarity: matrix?.[0][1] ?? null,
    covered: terms.filter((w) => found.has(w)),
    toCheck: terms.filter((w) => !found.has(w)),
    reason:
      'Réponse ouverte ou différente. Vérifier la justesse et les critères avant notation.',
  };
}
