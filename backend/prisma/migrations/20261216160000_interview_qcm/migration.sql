-- Existing historical interview snapshots remain unchanged.
ALTER TABLE "interview_questions" ADD COLUMN "questionType" TEXT,
 ADD COLUMN "options" JSONB, ADD COLUMN "correctOptions" JSONB;
UPDATE "interview_questions" SET active = false;
ALTER TABLE "interview_questions" ADD CONSTRAINT "interview_questions_qcm_shape" CHECK (
 ("questionType" IS NULL AND "options" IS NULL AND "correctOptions" IS NULL AND NOT active)
 OR ("questionType" IN ('UNIQUE','MULTIPLE') AND "questionType" IS NOT NULL
 AND "options" IS NOT NULL AND "correctOptions" IS NOT NULL
 AND jsonb_typeof("options") = 'array' AND jsonb_typeof("correctOptions") = 'array')
);
