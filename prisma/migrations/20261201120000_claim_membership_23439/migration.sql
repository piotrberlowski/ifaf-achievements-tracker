-- Approve membership 23439 for piotr.berlowski@gmail.com so the private
-- archer page can be opened in UAT. The account row is created when that
-- address has not signed in yet, so the claim survives the first login that
-- matches the email.

INSERT INTO "user" (
    "id",
    "name",
    "email",
    "emailVerified",
    "createdAt",
    "updatedAt"
)
SELECT
    'user-piotr-berlowski',
    'Piotr Berlowski',
    'piotr.berlowski@gmail.com',
    true,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
WHERE NOT EXISTS (
    SELECT 1 FROM "user" WHERE "email" = 'piotr.berlowski@gmail.com'
);

INSERT INTO "membership_claim" (
    "id",
    "userId",
    "membershipNumber",
    "personId",
    "status",
    "reviewedAt",
    "createdAt",
    "updatedAt"
)
SELECT
    'claim-piotr-23439',
    "user"."id",
    '23439',
    person.id,
    'approved',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "user"
LEFT JOIN "person" person ON person."membershipNumber" = '23439'
WHERE "user"."email" = 'piotr.berlowski@gmail.com'
  AND NOT EXISTS (
      SELECT 1
      FROM "membership_claim" existing
      WHERE existing."userId" = "user"."id"
        AND existing."membershipNumber" = '23439'
  );
