-- A refusal stores the reviewer's reason. Older refusals have none.

ALTER TABLE "membership_claim" ADD COLUMN "rejectionReason" TEXT;
