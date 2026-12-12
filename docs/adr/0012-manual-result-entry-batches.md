# ADR-0012: Manual result entry batches

## Status

Accepted

## Context

`createManualSubmission` stores one pending results file as one `Competition`, one `ScoreSubmission`, and one `SubmissionEntry` per line. It does that inside one interactive transaction and creates each line with its own `submissionEntry.create`. An interactive transaction expires at the default timeout of five seconds. A full IFAF workbook has enough lines that a later create runs after the transaction is gone.

Entry ids are already assigned from the submission id and the file index. The review reads entries in ascending id order. The draft is already parsed before this function runs. The historical importer inserts `SubmissionEntry` rows with `createMany` in batches of 400. That helper is private to the historical import.

## Decision

A manual results file is still one pending `ScoreSubmission` and one `Competition`, written in one transaction. No new table or column is added. The write does not insert a `Score` or a `Person`.

The lines are inserted with `submissionEntry.createMany` in batches of 400 inside that same transaction. The transaction timeout is not raised. One create per line is not this write. Parsing stays outside the transaction.

Each entry id remains the submission id, a hyphen, and the file index padded to four digits. Those ids are assigned for the whole file before the rows are split into batches. File order remains the ascending order of those ids.

## Consequences

A full workbook commits in a handful of statements, or not at all. A later change that creates one row per line, or that raises the timeout so that loop can finish, violates this decision. A different batch size remains this decision when the write is still batched `createMany` inside the one transaction and the timeout is not raised. ADR-0011 still holds. The historical importer is not the manual write path.
