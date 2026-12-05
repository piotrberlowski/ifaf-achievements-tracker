import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { gainsCutoffs } from "./cutoffs.ts";
import {
  progressTargets,
  stationTargetScore,
  targetsForClass,
  type ClassStanding,
} from "./targets.ts";

const animal = {
  awardTrackCode: "ANIMAL",
  bowStyleCode: "FU",
  ageDivisionCode: "A",
  gender: "male" as const,
};

function standing(overrides: Partial<ClassStanding> = {}): ClassStanding {
  return {
    roundCode: "UAR",
    score: 560,
    awardTrackCode: "ANIMAL",
    bowCode: "FU",
    ageCode: "A",
    gender: "male",
    ...overrides,
  };
}

describe("progressTargets", () => {
  it("names every current round on an indoor track", () => {
    const targets = progressTargets("INDOOR", [
      { roundCode: "FLINT", score: 300 },
      { roundCode: "INDOOR", score: 500 },
    ]);
    assert.deepEqual(
      targets.map((target) => target.roundName),
      ["Flint", "IFAA Indoor"],
    );
    assert.deepEqual(targets[0], { roundCode: "FLINT", roundName: "Flint", ...gainsCutoffs(300) });
    assert.deepEqual(targets[1], {
      roundCode: "INDOOR",
      roundName: "IFAA Indoor",
      ...gainsCutoffs(500),
    });
  });

  it("names a round with no standing record and does not invent a score", () => {
    const targets = progressTargets("INDOOR", [{ roundCode: "FLINT", score: 300 }]);
    const missing = targets.find((target) => target.roundCode === "INDOOR");
    assert.equal(missing?.roundName, "IFAA Indoor");
    assert.equal(missing?.bronze, null);
    assert.equal(missing?.silver, null);
    assert.equal(missing?.gold, null);
    assert.equal(missing?.star, null);
  });

  it("keeps Standard Big Game on SBG and leaves the archived round off both lists", () => {
    const animal = progressTargets("ANIMAL", []);
    const sbg = progressTargets("SBG", []);
    assert.deepEqual(
      animal.map((target) => target.roundCode),
      ["UAR", "3D_STD", "3D_HUNT"],
    );
    assert.deepEqual(
      sbg.map((target) => target.roundCode),
      ["SBG"],
    );
    assert.equal(
      [...animal, ...sbg].some((target) => target.roundCode === "SBG_ARCHIVED"),
      false,
    );
  });
});

describe("stationTargetScore", () => {
  it("uses the Gold cutoff for Hotshot and the band cutoff otherwise", () => {
    const target = progressTargets("ANIMAL", [{ roundCode: "UAR", score: 560 }]).find(
      (item) => item.roundCode === "UAR",
    );
    assert.ok(target);
    assert.equal(stationTargetScore("bronze", target), 280);
    assert.equal(stationTargetScore("silver", target), 392);
    assert.equal(stationTargetScore("gold", target), 448);
    assert.equal(stationTargetScore("hotshot", target), 448);
    assert.equal(stationTargetScore("star", target), 504);
  });

  it("returns no number when that round has no standing record", () => {
    const [target] = progressTargets("ANIMAL", []);
    assert.ok(target);
    assert.equal(stationTargetScore("gold", target), null);
    assert.equal(stationTargetScore("hotshot", target), null);
  });
});

describe("targetsForClass", () => {
  it("uses a standing record held for the class, including one held by someone else", () => {
    const targets = targetsForClass(animal, [standing()]);
    const unmarked = targets.find((target) => target.roundCode === "UAR");
    assert.equal(unmarked?.gold, 448);
    assert.equal(
      targets.some((target) => target.roundCode === "SBG"),
      false,
    );
  });

  it("ignores a standing record from another class or award track", () => {
    const targets = targetsForClass(animal, [
      standing({ gender: "female" }),
      standing({ bowCode: "TR" }),
      standing({ ageCode: "V" }),
      standing({ awardTrackCode: "FIELD", roundCode: "FIELD" }),
    ]);
    assert.equal(
      targets.every((target) => target.gold === null),
      true,
    );
  });
});
