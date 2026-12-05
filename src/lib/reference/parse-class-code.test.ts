import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ageDivisions,
  awardTracks,
  bowStyles,
  classCodes,
  genders,
  rounds,
} from "./catalog.ts";
import { parseClassCode } from "./parse-class-code.ts";

const trackCodes = new Set<string>(awardTracks.map((track) => track.code));

describe("parseClassCode", () => {
  it("parses AFFS-R as Adult Female Freestyle Limited Recurve", () => {
    assert.deepEqual(parseClassCode("AFFS-R"), {
      code: "AFFS-R",
      ageDivisionCode: "A",
      ageDivisionName: "Adult",
      gender: "female",
      bowStyleCode: "FS-R",
      bowStyleName: "Freestyle Limited Recurve",
    });
  });

  it("parses AMFU as Adult Male Freestyle Unlimited", () => {
    assert.deepEqual(parseClassCode("AMFU"), {
      code: "AMFU",
      ageDivisionCode: "A",
      ageDivisionName: "Adult",
      gender: "male",
      bowStyleCode: "FU",
      bowStyleName: "Freestyle Unlimited",
    });
  });

  it("parses AMTR as Adult Male Traditional Recurve", () => {
    assert.deepEqual(parseClassCode("AMTR"), {
      code: "AMTR",
      ageDivisionCode: "A",
      ageDivisionName: "Adult",
      gender: "male",
      bowStyleCode: "TR",
      bowStyleName: "Traditional Recurve",
    });
  });

  it("parses SMBB-R as Senior Male Barebow Recurve", () => {
    assert.deepEqual(parseClassCode("SMBB-R"), {
      code: "SMBB-R",
      ageDivisionCode: "S",
      ageDivisionName: "Senior",
      gender: "male",
      bowStyleCode: "BB-R",
      bowStyleName: "Barebow Recurve",
    });
  });

  it("parses AMTR(IFAF) as archived Irish Traditional Recurve", () => {
    assert.deepEqual(parseClassCode("AMTR(IFAF)"), {
      code: "AMTR(IFAF)",
      ageDivisionCode: "A",
      ageDivisionName: "Adult",
      gender: "male",
      bowStyleCode: "TR_ARCHIVED",
      bowStyleName: "Irish Traditional Recurve, archived",
    });
  });
});

describe("reference catalog", () => {
  it("has 13 styles, 6 age divisions, 2 genders, and 156 written class codes", () => {
    assert.equal(bowStyles.length, 13);
    assert.equal(ageDivisions.length, 6);
    assert.equal(genders.length, 2);
    assert.equal(classCodes.length, 156);
    assert.equal(rounds.length, 12);
    assert.equal(awardTracks.length, 4);
    assert.equal(new Set(classCodes.map((row) => row.code)).size, 156);
  });

  it("lists Indoor, Animal, SBG, and Field, and points both SBG rounds at SBG", () => {
    assert.deepEqual(
      awardTracks.map((track) => [track.code, track.name]),
      [
        ["INDOOR", "Indoor"],
        ["ANIMAL", "Animal"],
        ["SBG", "SBG"],
        ["FIELD", "Field"],
      ],
    );
    for (const round of rounds) {
      assert.equal(trackCodes.has(round.awardTrackCode), true, round.code);
    }
    assert.equal(rounds.find((round) => round.code === "SBG")?.awardTrackCode, "SBG");
    assert.equal(rounds.find((round) => round.code === "SBG_ARCHIVED")?.awardTrackCode, "SBG");
    assert.equal(rounds.find((round) => round.code === "UAR")?.awardTrackCode, "ANIMAL");
    assert.equal(rounds.find((round) => round.code === "3D_STD")?.awardTrackCode, "ANIMAL");
    assert.equal(rounds.find((round) => round.code === "3D_HUNT")?.awardTrackCode, "ANIMAL");
  });

  it("marks only SBG_ARCHIVED as display-only", () => {
    const displayOnly = rounds.filter((round) => round.displayOnly).map((round) => round.code);
    assert.deepEqual(displayOnly, ["SBG_ARCHIVED"]);
  });

  it("parses every written class code back to its age, gender, and style", () => {
    for (const classCode of classCodes) {
      const parsed = parseClassCode(classCode.code);
      assert.ok(parsed, classCode.code);
      assert.equal(parsed.ageDivisionCode, classCode.ageDivisionCode);
      assert.equal(parsed.gender, classCode.gender);
      assert.equal(parsed.bowStyleCode, classCode.bowStyleCode);
    }
  });

  it("keeps the longer Young Adult prefix ahead of Adult", () => {
    const parsed = parseClassCode("YAMFU");
    assert.equal(parsed?.ageDivisionCode, "YA");
    assert.equal(parsed?.gender, "male");
    assert.equal(parsed?.bowStyleCode, "FU");
  });
});
