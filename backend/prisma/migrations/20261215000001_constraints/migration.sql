ALTER TABLE "Company" ALTER COLUMN "companySize" SET DEFAULT 'UNKNOWN';
ALTER TABLE "Job" DROP CONSTRAINT "Job_companyId_fkey",
 ADD CONSTRAINT "Job_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE UNIQUE INDEX "one_primary_per_company" ON "CompanyLocation" ("companyId") WHERE "isPrimary";
