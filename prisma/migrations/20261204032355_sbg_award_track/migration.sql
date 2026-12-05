-- Standard Big Game is its own award track. Issued pins and scores stay as they are.

INSERT INTO "award_track" ("id", "code", "name")
SELECT 'sbg_award_track', 'SBG', 'SBG'
WHERE NOT EXISTS (
    SELECT 1 FROM "award_track" WHERE "code" = 'SBG'
);

UPDATE "round"
SET "awardTrackId" = (
    SELECT "id" FROM "award_track" WHERE "code" = 'SBG'
)
WHERE "code" IN ('SBG', 'SBG_ARCHIVED');

REFRESH MATERIALIZED VIEW "record_standing";
