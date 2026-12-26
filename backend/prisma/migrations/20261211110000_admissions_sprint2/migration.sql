ALTER TABLE equivalences ADD COLUMN subjects JSONB NOT NULL DEFAULT '[]', ADD COLUMN report JSONB;
ALTER TABLE entretiens ADD COLUMN progression JSONB NOT NULL DEFAULT '[]';
CREATE TABLE equivalence_evidence (
 id SERIAL PRIMARY KEY, "equivalenceId" INTEGER NOT NULL REFERENCES equivalences(id) ON DELETE CASCADE,
 filename TEXT NOT NULL, content BYTEA NOT NULL, "extractedText" TEXT, "extractionStatus" TEXT NOT NULL,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX equivalence_evidence_equivalenceId_idx ON equivalence_evidence("equivalenceId");
CREATE TABLE availability_slots (
 id SERIAL PRIMARY KEY, "responsableId" INTEGER NOT NULL REFERENCES responsables(id) ON DELETE CASCADE,
 "dateHeure" TIMESTAMP(3) NOT NULL, booked BOOLEAN NOT NULL DEFAULT false,
 UNIQUE ("responsableId","dateHeure")
);
CREATE TABLE interview_questions (
 id SERIAL PRIMARY KEY, "formationId" INTEGER NOT NULL REFERENCES formations(id) ON DELETE CASCADE,
 prompt TEXT NOT NULL, reference TEXT NOT NULL, criteria TEXT NOT NULL, difficulty TEXT NOT NULL,
 active BOOLEAN NOT NULL DEFAULT true
);
CREATE INDEX interview_questions_formationId_idx ON interview_questions("formationId");
