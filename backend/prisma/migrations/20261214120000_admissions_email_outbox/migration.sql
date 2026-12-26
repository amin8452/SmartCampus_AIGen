-- Additive: original migrations remain intact.
CREATE TABLE "admission_emails" (
  "id" SERIAL PRIMARY KEY,
  "eventKey" TEXT NOT NULL UNIQUE,
  "recipient" TEXT NOT NULL,
  "subject" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING' CHECK ("status" IN ('PENDING','RETRY','SENT','FAILED')),
  "attempts" INTEGER NOT NULL DEFAULT 0 CHECK ("attempts" >= 0),
  "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "sentAt" TIMESTAMP(3),
  "lastError" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "admission_emails_status_nextAttemptAt_idx" ON "admission_emails"("status","nextAttemptAt");
