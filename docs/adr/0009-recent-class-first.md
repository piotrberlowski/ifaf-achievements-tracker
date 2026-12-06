# ADR-0009: Recent class first

## Status

Accepted

## Context

A progression track is one class and one award track. The class is the age division, gender, and bow style (`classCode`). The award track is the discipline: Indoor, Animal, SBG, or Field, in that catalogue order.

`buildTracks` admits a classified score when it counts for GAINS, is not display-only, and has an award track. It then sorts those tracks by `classCode`, and within a class by catalogue award-track order. The achievement progression groups consecutive tracks that share a `classCode` into one class card. Tabs inside the card follow the catalogue, and the selected tab is the first catalogue award track present in that card. The public archer page and `/me` both render that list.

An archer who shoots more than one class sees those class cards in `classCode` order.

## Decision

A class card is the track the archer sees on top. Its recency is the latest `shotOn` among the classified scores `buildTracks` already admits for that class, across every award track in the class. `shotOn` stays the `YYYY-MM-DD` string on the classified score. Comparison is lexical, the same comparison `compareShot` uses. A null `shotOn` is not a date. A score that does not count, a display-only score, and a score with no award track do not move a class.

`buildTracks` orders classes by that latest date, newest first. A class with a dated counting score comes before a class with none. Classes that share the same latest date, and classes with no dated counting score, stay in `classCode` order. Tracks for one class stay adjacent. Inside a class, award tracks stay in catalogue order: Indoor, Animal, SBG, Field. An unknown award-track code stays after the catalogue codes.

The selected tab stays the first catalogue award track that has a progression track in that class. A newer shot on a later catalogue award track does not select that tab and does not move that tab ahead of an earlier catalogue award track.

## Consequences

The public archer page and `/me` show the class with the latest counting shot first, because both render the `buildTracks` order. Records held, pin confirmations, which scores count, and the catalogue itself stay as they are.

A sort that orders each award track by its own date, or that leaves same-class tracks non-adjacent, splits one class into more than one card. A sort that uses a pin date, a standing-record date, or only the dates left in filled slots ignores a counting shot that did not fill a slot.
