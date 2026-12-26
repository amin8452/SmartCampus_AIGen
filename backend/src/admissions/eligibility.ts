export const submittedStatuses = ['SOUMISE', 'EN_COURS', 'ACCEPTEE'] as const;
export function submitted(status: string): boolean { return (submittedStatuses as readonly string[]).includes(status); }
export function admissionThreshold(raw = process.env.ADMISSION_TEST_THRESHOLD): number {
  if (raw === undefined || raw.trim() === '') return 60;
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0 || value > 100) throw new Error('Seuil de test invalide (strictement positif, max 100)');
  return value;
}
export function eligibility(test: {score: number|null; seuilAdmission: number; progression: unknown}|null|undefined) {
  if (!test) return 'NON_COMMENCE';
  const q = Array.isArray(test.progression) ? test.progression : [];
  if (!q.length || q.some(x => typeof x?.answer !== 'string' || !x.answer.trim())) return 'EN_COURS';
  if (test.score === null || !Number.isFinite(test.score)) return 'A_EXAMINER';
  return test.score >= test.seuilAdmission ? 'ELIGIBLE' : 'NON_ELIGIBLE';
}
