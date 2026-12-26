export type Subject = {
  name: string;
  description: string;
  credits: number | null;
  hours: number | null;
  skills?: string;
};
const words = (s: string) =>
  new Set(
    s
      .normalize('NFKD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .split(/[^\p{L}\p{N}]+/u)
      .filter((x) => x.length >= 3),
  );
const overlap = (a: Set<string>, b: Set<string>) =>
  a.size && b.size
    ? [...a].filter((x) => b.has(x)).length / new Set([...a, ...b]).size
    : null;
const ratio = (a: number | null, b: number | null) =>
  a !== null && b !== null && Math.max(a, b) > 0
    ? Math.min(a, b) / Math.max(a, b)
    : null;
export function compareSubjects(
  source: Subject[],
  target: Subject[],
  semantic: number[][] | null = null,
) {
  const used = new Set<number>();
  const matches = target.map((t, j) => {
    const candidates = source
      .map((s, i) => {
        const details = {
          name: overlap(words(s.name), words(t.name)),
          content: overlap(words(s.description), words(t.description)),
          credits: ratio(s.credits, t.credits),
          hours: ratio(s.hours, t.hours),
          skills: overlap(words(s.skills || ''), words(t.skills || '')),
          semantic: semantic?.[i]?.[j] ?? null,
        };
        const terms: [number | null, number][] = [
          [details.name, 0.25],
          [details.content, 0.3],
          [details.credits, 0.15],
          [details.hours, 0.1],
          [details.skills, 0.2],
        ];
        const valid = terms.filter(([v]) => v !== null),
          weight = valid.reduce((sum, [, w]) => sum + w, 0);
        const lexical = weight
          ? valid.reduce((sum, [v, w]) => sum + (v || 0) * w, 0) / weight
          : 0;
        // Compare semantic proximity only as supporting evidence.
        const score =
          details.semantic === null
            ? lexical
            : 0.8 * lexical + 0.2 * Math.max(0, details.semantic);
        return {
          i,
          name: s.name,
          score,
          details,
          lexical,
          evidenceWeight: weight,
        };
      })
      .filter((x) => !used.has(x.i))
      .sort((a, b) => b.score - a.score);
    const best = candidates[0];
    const accepted =
      !!best &&
      best.score >= 0.65 &&
      best.evidenceWeight >= 0.55 &&
      best.lexical >= 0.5 &&
      // Equal credits/hours cannot establish academic identity alone.
      Math.max(best.details.name ?? 0, best.details.content ?? 0, best.details.skills ?? 0) >= 0.5;
    if (accepted) used.add(best.i);
    return {
      target: t.name,
      match: accepted ? best : null,
      reviewCandidate: !accepted ? best || null : null,
      status: accepted ? 'CORRESPONDANCE_INDICATIVE' : 'A_VERIFIER',
    };
  });
  return {
    kind: 'indicative_not_admission_decision',
    coverage: target.length
      ? matches.filter((m) => m.match).length / target.length
      : null,
    matches,
    missing: matches.filter((m) => !m.match).map((m) => m.target),
    semanticUsed: semantic !== null,
    limitation:
      'Estimation indicative sur données disponibles. Le responsable tranche.',
  };
}
