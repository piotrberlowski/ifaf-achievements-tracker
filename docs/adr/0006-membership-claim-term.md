# ADR-0006: Membership claim term

## Status

Accepted

## Context

An approved membership claim was enough to open the private scorecard. A claim now remains in force only through a last day, and the proof of membership is a file that other accounts must not read.

## Decision

The last day is an inclusive Europe/Dublin calendar date. The latest last day an archer may set is the Dublin date of submission plus one year and one day, by calendar addition. A reviewer with `claims.approve` may set any real calendar date, including a date after that cap and a date before today. A last day before today leaves the claim out of force. `system.admin` does not include `claims.approve`.

The proof is a private Vercel Blob object. `src/lib/claim-proof.ts` is the only module that imports the Blob SDK. The database stores the object path, not a public URL. The approved claim `claim-piotr-23439` keeps a null path and `validUntil` of 2027-12-02. A null path does not remove that approval.

Proof of Renewal is the label only when the signed-in account’s approved claim for the membership number on screen is past its last day. Search stays a partial match of at least two characters. An account has one pending claim; submitting again replaces that row and its proof. A second in-force claim for the same membership number is refused.

The public records stay on the shared hour-long cache. The claim control is chosen for the current session and is not part of that cache.

A refusal stores the reviewer's reason. My account shows that reason when the latest claim is refused. The claim form shows the latest refusal for that membership number. My account shows a pending claim, including while an earlier approval is past its last day. The public page and the claim form say so when the pending claim is for the membership number on screen. The review queue opens on pending claims, twenty at a time, and can be filtered by status and by name, email, or membership number.

## Consequences

My account shows the classification scorecard only while an approved claim is still in force. After the last day the account page still opens and shows the public records and progression. This narrows the scorecard rule in ADR-0003. Replacing a pending claim deletes the previous proof after the new row is stored. A failed delete leaves an unreferenced object.
