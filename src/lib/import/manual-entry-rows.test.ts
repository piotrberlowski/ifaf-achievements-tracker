import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { manualEntryBatches } from "./manual-entry-rows.ts";
import type { ReferenceMaps } from "./reference.ts";
import type { ResultLineDraft } from "./results-draft.ts";

const maps: ReferenceMaps = {
  bowStyleId: new Map([["recurve", "bow-recurve"]]),
  ageDivisionId: new Map([["adult", "age-adult"]]),
  awardTrackId: new Map(),
  round: new Map(),
};

function draftLine(index: number): ResultLineDraft {
  return {
    membershipNumber: String(index),
    archerName: `Archer ${index}`,
    club: `Club ${index}`,
    classCode: "AMBB-C",
    bowStyleCode: "recurve",
    ageDivisionCode: "adult",
    gender: "male",
    score: 300 + index,
  };
}

describe("manual entry batches", () => {
  it("splits 401 lines into 400 and 1 in file order", () => {
    const lines = Array.from({ length: 401 }, (_, index) => draftLine(index));
    const batches = manualEntryBatches("sub", lines, maps, 400);
    const rows = batches.flat();

    assert.deepEqual(
      batches.map((batch) => batch.length),
      [400, 1],
    );
    assert.deepEqual(
      rows.map((row) => row.id),
      lines.map((_, index) => `sub-${String(index).padStart(4, "0")}`),
    );
    assert.equal(rows[0]?.id, "sub-0000");
    assert.equal(rows[400]?.id, "sub-0400");
    assert.equal(rows[0]?.club, "Club 0");
    assert.equal(rows[0]?.score, 300);
    assert.equal(rows[400]?.club, "Club 400");
    assert.equal(rows[400]?.score, 700);
    assert.equal(rows[0]?.bowStyleId, "bow-recurve");
    assert.equal(rows[0]?.ageDivisionId, "age-adult");
    assert.equal(rows[0]?.gender, "male");
  });

  it("returns no batch when the file has no lines", () => {
    assert.deepEqual(manualEntryBatches("sub", [], maps, 400), []);
  });
});
