# ADR-0008: SBG award track

## Status

Accepted

## Context

A score takes its award track from its round. The live Standard Big Game round and the display-only old SBG format are both on Animal, with UAR, 3-D Standard, and 3-D Hunting. The GAINS workbook already keeps SBG on its own sheet, "Gains SBG Round". Pins are stored on an award track. Score rows have no award-track column.

## Decision

The award tracks are Indoor (`INDOOR`), Animal (`ANIMAL`), SBG (`SBG`), and Field (`FIELD`), in that order. The SBG track's name is `SBG`. The Standard Big Game round keeps its code `SBG` and its name `Standard Big Game`.

The live round `SBG` and the display-only round `SBG_ARCHIVED` both belong to the SBG track. `SBG_ARCHIVED` stays display-only. UAR, 3-D Standard, and 3-D Hunting stay on Animal.

A score follows its round. The reference seed points both SBG rounds at the SBG track. A data migration inserts the SBG track and points those two rounds at it. The migration leaves every `gains_award` row and every `score` row on its current values. `prisma/schema.prisma` gains no model and no column.

Pins from "Gains SBG Round" are SBG pins. Pins from "Gains BowHunter Rounds" stay Animal pins. The workbook import is the write that places those stored pins. An Animal pin already in the database stays on Animal until that import runs again.

The home page names four disciplines: Animal, SBG, Field, and Indoor. UAR and 3-D Standard contribute to Animal. An SBG score contributes to SBG. Field and Hunter contribute to Field.

Records and GAINS list the disciplines as Animal, SBG, Field, then Indoor. A missing discipline still opens Animal. The SBG tab is named SBG, and the round under it remains Standard Big Game.

## Consequences

An SBG score and a UAR score in the same class are two tracks and can earn two pins. Animal progress no longer includes a Standard Big Game score. A display-only old-format score stays off the SBG stations.

Standing records follow the round, so Standard Big Game records appear under SBG once the round points at that track. Issued pins already stored on Animal stay there until the GAINS workbook is imported again. After that import, the SBG sheet's pins are on SBG and the BowHunter sheet's pins are on Animal.

This is user-facing behaviour. The version bump is minor, and it is a later step.
