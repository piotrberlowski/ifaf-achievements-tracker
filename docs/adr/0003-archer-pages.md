# ADR-0003: Archer pages

## Status

Accepted

## Context

GAINS thresholds and standing records are already filtered by discipline and bow. An archer still needs a page for the records they hold and the award track for each class they have shot. The signed-in page also needs the classification scorecard. `record_standing` stores only the current holder.

## Decision

The primary bar lists Archers for every visitor. Archers opens `/archers`, which searches by name or membership number and links to `/archers/[membershipNumber]`. The GAINS thresholds page does not host that search. The public page lists the records the membership currently holds and one progression track for each class and discipline with a GAINS score.

`/me` shows the same sections plus the classification scorecard after an approved membership claim. The scorecard uses the existing discipline and bow query. A score is classified from every non-voided score in that round and class, because a later record does not change the band earned on the day.

A migration approves membership 23439 for `piotr.berlowski@gmail.com` so the private page can be opened in UAT.

## Consequences

The private scorecard is not on the public page. The migration creates that account when the email is absent, and it runs in every database this migration is applied to, including production.
