-- Preserve legacy appointments and interviews; new tests are linked to dossiers.
ALTER TABLE "entretiens" ALTER COLUMN "rendezVousId" DROP NOT NULL;
ALTER TABLE "entretiens" ADD COLUMN "preinscriptionId" INTEGER, ADD COLUMN "seuilAdmission" DOUBLE PRECISION NOT NULL DEFAULT 60;
CREATE UNIQUE INDEX "entretiens_preinscriptionId_key" ON "entretiens"("preinscriptionId");
ALTER TABLE "entretiens" ADD CONSTRAINT "entretiens_preinscriptionId_fkey" FOREIGN KEY ("preinscriptionId") REFERENCES "preinscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "entretiens" ADD CONSTRAINT "entretiens_one_parent" CHECK (("rendezVousId" IS NOT NULL) <> ("preinscriptionId" IS NOT NULL));
ALTER TABLE "entretiens" ADD CONSTRAINT "entretiens_seuil_valid" CHECK ("seuilAdmission" > 0 AND "seuilAdmission" <= 100);
