import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  allAges,
  allBows,
  groupStandingsByRound,
  initialRecordView,
  narrowSelection,
  recordIsVisible,
  withStandingDefaults,
  type StandingRecord,
} from "./view-filter.ts";

const record: StandingRecord = {
  roundCode: "SBG",
  roundName: "Standard Big Game",
  awardTrackCode: "SBG",
  bowCode: "BH-R",
  ageCode: "A",
  gender: "male",
  score: 616,
  effectiveOn: "2023-03-12T00:00:00.000Z",
  eventName: "Dunbrody Archers",
  holder: "Daly Mark",
};

describe("narrowSelection", () => {
  it("isolates one category when every category is selected", () => {
    assert.deepEqual(narrowSelection(allBows, "BH-R", allBows), ["BH-R"]);
  });

  it("adds a category to a narrower selection", () => {
    assert.deepEqual(narrowSelection(["BH-R"], "BB-R", allBows), ["BH-R", "BB-R"]);
  });

  it("removes one category and keeps the last selected category", () => {
    assert.deepEqual(narrowSelection(["BH-R", "BB-R"], "BB-R", allBows), ["BH-R"]);
    assert.deepEqual(narrowSelection(["BH-R"], "BH-R", allBows), ["BH-R"]);
  });

  it("isolates one age group from the full set", () => {
    assert.deepEqual(narrowSelection(allAges, "A", allAges), ["A"]);
  });
});

describe("recordIsVisible", () => {
  const view = {
    discipline: "SBG" as const,
    bow: "BH-R" as const,
    ages: ["A" as const],
    genders: ["male" as const],
  };

  it("keeps a Standard Big Game record on SBG", () => {
    assert.equal(recordIsVisible(record, view), true);
  });

  it("hides a Standard Big Game record from Animal and from another bow", () => {
    assert.equal(recordIsVisible(record, { ...view, discipline: "ANIMAL" }), false);
    assert.equal(recordIsVisible(record, { ...view, discipline: "FIELD" }), false);
    assert.equal(recordIsVisible(record, { ...view, bow: "LB" }), false);
  });
});

describe("withStandingDefaults", () => {
  it("opens Animal and the first bow when the query is empty", () => {
    const parsed = withStandingDefaults({
      discipline: null,
      round: null,
      bow: null,
      bows: [],
      age: null,
      ages: [],
      gender: null,
      errors: [],
    });
    assert.equal(parsed.discipline, "ANIMAL");
    assert.equal(parsed.bow, allBows[0]);
    assert.deepEqual(parsed.bows, [allBows[0]]);
  });

  it("opens Animal when the discipline is unknown and keeps SBG when it is named", () => {
    const unknown = withStandingDefaults({
      discipline: null,
      round: null,
      bow: null,
      bows: [],
      age: null,
      ages: [],
      gender: null,
      errors: [{ field: "discipline", message: 'Unknown discipline "NOPE".' }],
    });
    assert.equal(unknown.discipline, "ANIMAL");
    assert.deepEqual(unknown.errors, []);
    const sbg = withStandingDefaults({
      discipline: "SBG",
      round: null,
      bow: "BH-R",
      bows: ["BH-R"],
      age: null,
      ages: [],
      gender: null,
      errors: [],
    });
    assert.equal(sbg.discipline, "SBG");
    assert.equal(initialRecordView(sbg).discipline, "SBG");
    assert.equal(initialRecordView({ discipline: "NOPE", bow: null, ages: [], gender: null }).discipline, "ANIMAL");
  });
});

describe("groupStandingsByRound", () => {
  it("keeps consecutive rows for the same round together", () => {
    const field = { ...record, roundCode: "FIELD", roundName: "Field" };
    const groups = groupStandingsByRound([record, record, field]);
    assert.equal(groups.length, 2);
    assert.equal(groups[0]?.roundCode, "SBG");
    assert.equal(groups[0]?.records.length, 2);
    assert.equal(groups[1]?.roundCode, "FIELD");
  });
});
