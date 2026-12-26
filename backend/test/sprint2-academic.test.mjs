import assert from 'node:assert/strict';
import test from 'node:test';
import { assess, proposeSubjects } from '../src/admissions/academic.ts';
import { compareSubjects } from '../src/admissions/equivalence.ts';
test('Accents, crédits décimaux et volume horaire', () => {
  const rows = proposeSubjects(
    'Matière | Crédits | Volume | Compétences\nRéseaux | 4,5 ECTS | 35 h | Routage\nTotal | 10 | 40 h | ',
  );
  assert.deepEqual(rows, [
    {
      name: 'Réseaux',
      credits: 4.5,
      hours: 35,
      skills: 'Routage',
      description: '',
    },
  ]);
});
test('Une donnée manquante reste inconnue', () => {
  const [s] = proposeSubjects('Module; ECTS; Heures\nPython; 3; n/a');
  assert.equal(s.hours, null);
  assert.equal(compareSubjects([s], [s], [[1]]).coverage, 0);
});
test('Une réponse numérique en lettres est reconnue', async () => {
  assert.equal(
    (await assess('Quatre !', '4', 'calcul')).evaluation,
    'CORRECT_EXACT',
  );
});
