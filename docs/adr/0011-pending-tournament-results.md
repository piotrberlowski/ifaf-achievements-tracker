# ADR-0011: Pending tournament results

## Status

Accepted

## Context

`Competition` already stores a name, a date, and a round. `SubmissionEntry` already stores one archer’s name, membership number, club, class, and score. `ScoreSubmission` already records a pending status and a `csv` or `xlsx` source. The secretary needs to correct a manual file before any score is official, and later checks need a place to attach without a new table.

## Decision

One uploaded results file is one pending `ScoreSubmission` and one `Competition`, using the tables already in the schema. No new table or column is added.

The club on the submission is `SubmissionEntry.club`. The review header shows one club. Saving that club writes it onto every entry in the submission. Until that save, each entry keeps the club from its own row.

While the submission is pending, the reviewer may replace the competition name, date, and round, the submission club, and each entry’s archer name and membership number. Those edits do not insert a person, do not change an official name, do not write a score, and do not change the submission status.

A line suggestion is the result of a pure check over the current line and the current membership book. Suggestions are not stored. The review page runs an ordered list of checks. The list contains the unknown-archer check and the name/membership check. Another check is another function in that list.

`src/lib/review` holds those checks. `src/lib/submissions.ts` reads and writes the pending submission. The results parsers live in `src/lib/import`.

## Consequences

Public records stay unchanged until a later approval writes scores. An approved or rejected submission is not edited by this review. A check that needs a new column has to be a new decision; a check that can be decided from the line and the book does not. File order is the order of the entry ids created while parsing, not a stored position.
