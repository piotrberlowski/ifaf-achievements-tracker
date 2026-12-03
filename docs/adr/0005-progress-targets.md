# ADR-0005: Progress targets

## Status

Accepted

## Context

A progression track belongs to one class and one award track. An award track contains several rounds, and each round has its own standing record. The score that clears a band is the existing whole-score cutoff for that standing record: 50% Bronze, 70% Silver, 80% Gold, and 90% Star. Hotshot is filled by scores that classify as Gold. A day with no record in force does not invent a band.

The track is a vertical list below the small-screen breakpoint, so the stations do not stay together on a phone.

## Decision

The selected station shows the minimum score for every current round on that award track and class. The number is the standing-record cutoff for the station's band. Hotshot uses the Gold cutoff. A round with no standing record is named and has no invented number. A filled slot still shows the score that was shot.

Start, Bronze, Silver, Gold, Hotshot, and Star stay on one horizontal row that fits the page width. The selected station's scores sit on that same page at every width.

## Consequences

The public archer page and `/me` share this track. A later change that uses one number for a whole award track, or that stacks the stations vertically on a phone, breaks this decision.
