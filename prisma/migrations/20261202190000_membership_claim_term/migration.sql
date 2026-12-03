-- The last day is required. Existing rows are filled before the column is
-- constrained, and the approved UAT claim stays in force through 2027-12-02
-- with no proof image.

ALTER TABLE "membership_claim" ADD COLUMN "validUntil" DATE,
ADD COLUMN "proofPath" TEXT;

UPDATE "membership_claim"
SET "validUntil" = DATE '2027-12-02'
WHERE "id" = 'claim-piotr-23439';

UPDATE "membership_claim"
SET "validUntil" = "createdAt"::date
WHERE "validUntil" IS NULL;

ALTER TABLE "membership_claim" ALTER COLUMN "validUntil" SET NOT NULL;
