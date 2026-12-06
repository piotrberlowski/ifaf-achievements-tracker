import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applyPinConfirmations,
  bandFor,
  buildTracks,
  classifyScore,
  classifyScores,
  clearsCutoff,
  nextRequirement,
  recordInForce,
  type ArcherScore,
  type HistoricalScore,
  type ProgressStation,
} from "./classify.ts";

function history(overrides: Partial<HistoricalScore> = {}): HistoricalScore {
  return {
    id: "record-200",
    roundCode: "UAR",
    bowStyleCode: "BH-R",
    ageDivisionCode: "A",
    gender: "male",
    score: 200,
    shotOn: "2020-01-01",
    ...overrides,
  };
}

function shot(overrides: Partial<ArcherScore> & Pick<ArcherScore, "id" | "score">): ArcherScore {
  return {
    roundCode: "UAR",
    roundName: "Unmarked animal",
    awardTrackCode: "ANIMAL",
    awardTrackName: "Animal",
    displayOnly: false,
    countsForGains: true,
    bowStyleCode: "BH-R",
    bowStyleName: "Bowhunter Recurve",
    ageDivisionCode: "A",
    ageDivisionName: "Adult",
    gender: "male",
    classCode: "AMBH-R",
    competitionName: "Club shoot",
    shotOn: "2020-06-01",
    ...overrides,
  };
}

function station(trackIndex: number, level: ProgressStation["level"], scores: ArcherScore[], records: HistoricalScore[]) {
  const tracks = buildTracks(classifyScores(scores, records));
  const found = tracks[trackIndex]?.stations.find((item) => item.level === level);
  assert.ok(found, level);
  return found;
}

function filledIds(level: ProgressStation): string[] {
  return level.slots.filter((slot) => slot.filled).map((slot) => slot.scoreId ?? "");
}

describe("strict bands", () => {
  const record = history();

  it("takes the highest cutoff an integer score clears", () => {
    assert.equal(clearsCutoff(186, 206, 90), true);
    assert.equal(clearsCutoff(185, 206, 90), false);
    assert.equal(bandFor(186, 206), "star");
    assert.equal(bandFor(185, 206), "gold");
    assert.equal(bandFor(180, 200), "star");
    assert.equal(bandFor(160, 200), "gold");
    assert.equal(bandFor(140, 200), "silver");
    assert.equal(bandFor(100, 200), "bronze");
    assert.equal(bandFor(99, 200), null);
  });

  it("does not let a gold score fill silver or bronze", () => {
    const scores = [shot({ id: "gold", score: 160 })];
    const tracks = buildTracks(classifyScores(scores, [record]));
    assert.equal(tracks.length, 1);
    assert.deepEqual(filledIds(station(0, "gold", scores, [record])), ["gold"]);
    assert.deepEqual(filledIds(station(0, "silver", scores, [record])), []);
    assert.deepEqual(filledIds(station(0, "bronze", scores, [record])), []);
    assert.deepEqual(filledIds(station(0, "hotshot", scores, [record])), ["gold"]);
    assert.deepEqual(filledIds(station(0, "star", scores, [record])), []);
  });

  it("keeps one unpaired score visible", () => {
    const scores = [shot({ id: "only-bronze", score: 100, shotOn: "2024-03-02" })];
    const bronze = station(0, "bronze", scores, [record]);
    assert.equal(bronze.slots[0]?.filled, true);
    assert.equal(bronze.slots[0]?.score, 100);
    assert.equal(bronze.slots[0]?.shotOn, "2024-03-02");
    assert.equal(bronze.slots[1]?.filled, false);
    assert.equal(nextRequirement(buildTracks(classifyScores(scores, [record]))[0]!), "Next: 1 more Bronze score");
  });

  it("carries two bronze scores from different years onto one pin", () => {
    const scores = [
      shot({ id: "later", score: 110, shotOn: "2025-05-01" }),
      shot({ id: "earlier", score: 100, shotOn: "2023-05-01" }),
    ];
    assert.deepEqual(filledIds(station(0, "bronze", scores, [record])), ["earlier", "later"]);
  });

  it("does not let a later record rewrite an earlier band", () => {
    const records = [
      history({ id: "old", score: 200, shotOn: "2020-01-01" }),
      history({ id: "new", score: 400, shotOn: "2021-01-01" }),
    ];
    const classified = classifyScore(shot({ id: "kept", score: 160, shotOn: "2020-06-01" }), records);
    assert.equal(classified.band, "gold");
    assert.equal(classified.recordScore, 200);
    assert.equal(classified.recordShotOn, "2020-01-01");
  });

  it("leaves the earlier record in place when a later score only ties it", () => {
    const records = [
      history({ id: "holder", score: 200, shotOn: "2020-01-01" }),
      history({ id: "tie", score: 200, shotOn: "2020-06-01" }),
    ];
    const holder = recordInForce("2020-07-01", shot({ id: "unused", score: 1 }), records);
    assert.equal(holder?.id, "holder");
    const classified = classifyScore(shot({ id: "after-tie", score: 160, shotOn: "2020-07-01" }), records);
    assert.equal(classified.band, "gold");
    assert.equal(classified.recordScore, 200);
  });
});

describe("star and hotshot", () => {
  const record = history();

  it("counts a 90% score as gold until hotshot is complete", () => {
    const scores = [
      shot({ id: "star-a", score: 180, shotOn: "2020-02-01" }),
      shot({ id: "star-b", score: 190, shotOn: "2020-03-01" }),
    ];
    const classified = classifyScores(scores, [record]);
    assert.deepEqual(
      classified.map((score) => score.band),
      ["star", "star"],
    );
    assert.deepEqual(filledIds(station(0, "gold", scores, [record])), ["star-a", "star-b"]);
    assert.deepEqual(filledIds(station(0, "hotshot", scores, [record])), ["star-a", "star-b"]);
    assert.deepEqual(filledIds(station(0, "star", scores, [record])), []);
    assert.equal(
      nextRequirement(buildTracks(classifyScores(scores, [record]))[0]!),
      "Next: 6 more Hotshot scores",
    );
  });

  it("opens star only after eight gold-classifying scores", () => {
    const golds = Array.from({ length: 8 }, (_, index) =>
      shot({
        id: `gold-${index + 1}`,
        score: 160,
        shotOn: `2020-${String(index + 1).padStart(2, "0")}-01`,
      }),
    );
    const stars = [
      shot({ id: "star-1", score: 180, shotOn: "2020-11-01" }),
      shot({ id: "star-2", score: 190, shotOn: "2020-12-01" }),
    ];
    const scores = [...golds, ...stars];
    assert.deepEqual(
      filledIds(station(0, "hotshot", scores, [record])),
      golds.map((score) => score.id),
    );
    assert.deepEqual(filledIds(station(0, "star", scores, [record])), ["star-1", "star-2"]);
    assert.deepEqual(filledIds(station(0, "gold", scores, [record])), ["gold-1", "gold-2"]);
  });

  it("spends the eighth 90% score on hotshot and the next two on star", () => {
    const scores = Array.from({ length: 10 }, (_, index) =>
      shot({
        id: `ninety-${index + 1}`,
        score: 180,
        shotOn: `2021-${String(index + 1).padStart(2, "0")}-01`,
      }),
    );
    assert.deepEqual(
      filledIds(station(0, "hotshot", scores, [record])),
      scores.slice(0, 8).map((score) => score.id),
    );
    assert.deepEqual(filledIds(station(0, "star", scores, [record])), ["ninety-9", "ninety-10"]);
    assert.equal(
      nextRequirement(buildTracks(classifyScores(scores, [record]))[0]!),
      "Star complete",
    );
  });

  it("reports star complete only when every station is full", () => {
    const scores = [
      ...[100, 110].map((score, index) =>
        shot({ id: `bronze-${index}`, score, shotOn: `2019-0${index + 1}-01` }),
      ),
      ...[140, 150].map((score, index) =>
        shot({ id: `silver-${index}`, score, shotOn: `2019-0${index + 3}-01` }),
      ),
      ...Array.from({ length: 8 }, (_, index) =>
        shot({
          id: `gold-${index}`,
          score: 160,
          shotOn: `2020-${String(index + 1).padStart(2, "0")}-01`,
        }),
      ),
      shot({ id: "star-1", score: 180, shotOn: "2020-11-01" }),
      shot({ id: "star-2", score: 190, shotOn: "2020-12-01" }),
    ];
    const benchmark = history({ shotOn: "2018-01-01" });
    assert.equal(
      nextRequirement(buildTracks(classifyScores(scores, [benchmark]))[0]!),
      "Star complete",
    );
  });

  it("does not put the score that completes hotshot into star", () => {
    const scores = [
      ...Array.from({ length: 7 }, (_, index) =>
        shot({
          id: `gold-${index + 1}`,
          score: 160,
          shotOn: `2022-${String(index + 1).padStart(2, "0")}-01`,
        }),
      ),
      shot({ id: "eighth", score: 180, shotOn: "2022-08-01" }),
      shot({ id: "ninth", score: 185, shotOn: "2022-09-01" }),
    ];
    assert.equal(filledIds(station(0, "hotshot", scores, [record])).at(-1), "eighth");
    assert.deepEqual(filledIds(station(0, "star", scores, [record])), ["ninth"]);
  });
});

describe("missing records and unshot classes", () => {
  it("gives a score no band when no record is in force that day", () => {
    const before = shot({ id: "before", score: 180, shotOn: "2019-01-01" });
    const classified = classifyScore(before, [history()]);
    assert.equal(classified.band, null);
    assert.equal(classified.recordScore, null);
    assert.equal(classified.cutoffs, null);
    assert.match(classified.explanation ?? "", /No record/);

    const undatedRecord = classifyScore(shot({ id: "dated", score: 180 }), [
      history({ shotOn: null }),
    ]);
    assert.equal(undatedRecord.band, null);
    assert.match(undatedRecord.explanation ?? "", /No record/);

    const undatedScore = classifyScore(shot({ id: "undated", score: 180, shotOn: null }), [history()]);
    assert.equal(undatedScore.band, null);
    assert.match(undatedScore.explanation ?? "", /no date/);
  });

  it("shows the track with empty slots and does not invent a threshold", () => {
    const scores = [shot({ id: "unbanded", score: 180, shotOn: "2019-01-01" })];
    const tracks = buildTracks(classifyScores(scores, []));
    assert.equal(tracks.length, 1);
    assert.equal(tracks[0]?.classCode, "AMBH-R");
    for (const level of ["bronze", "silver", "gold", "hotshot", "star"] as const) {
      assert.deepEqual(filledIds(station(0, level, scores, [])), []);
    }
  });

  it("leaves a class that was never shot off the tracks", () => {
    const tracks = buildTracks(
      classifyScores([shot({ id: "shot", score: 160 })], [history()]),
    );
    assert.deepEqual(
      tracks.map((track) => track.classCode),
      ["AMBH-R"],
    );
    assert.equal(
      tracks.some((track) => track.classCode === "VMTR"),
      false,
    );
  });

  it("does not create a track from a record-only score", () => {
    const tracks = buildTracks(
      classifyScores([shot({ id: "external", score: 200, countsForGains: false })], [history()]),
    );
    assert.deepEqual(tracks, []);
  });

  it("does not create a track for a display-only round", () => {
    const tracks = buildTracks(
      classifyScores(
        [
          shot({
            id: "archived",
            roundCode: "SBG_ARCHIVED",
            roundName: "SBG old format, display only",
            displayOnly: true,
            score: 300,
          }),
        ],
        [history({ roundCode: "SBG_ARCHIVED", score: 300 })],
      ),
    );
    assert.deepEqual(tracks, []);
  });

  it("keeps an SBG score and a UAR score as SBG and Animal in one class", () => {
    const scores = [
      shot({ id: "uar", score: 160 }),
      shot({
        id: "sbg",
        score: 160,
        roundCode: "SBG",
        roundName: "Standard Big Game",
        awardTrackCode: "SBG",
        awardTrackName: "SBG",
      }),
    ];
    const tracks = buildTracks(
      classifyScores(scores, [history(), history({ id: "sbg-record", roundCode: "SBG" })]),
    );
    assert.deepEqual(
      tracks.map((track) => `${track.awardTrackName}:${track.awardTrackCode}`),
      ["Animal:ANIMAL", "SBG:SBG"],
    );
    const animal = tracks.find((track) => track.awardTrackCode === "ANIMAL");
    const sbg = tracks.find((track) => track.awardTrackCode === "SBG");
    assert.deepEqual(
      animal?.targets.map((target) => target.roundCode),
      ["UAR", "3D_STD", "3D_HUNT"],
    );
    assert.deepEqual(
      sbg?.targets.map((target) => target.roundCode),
      ["SBG"],
    );
  });

  it("splits one class across award tracks and keeps a class change separate", () => {
    const scores = [
      shot({ id: "animal", score: 160 }),
      shot({
        id: "field",
        score: 160,
        roundCode: "FIELD",
        roundName: "Field",
        awardTrackCode: "FIELD",
        awardTrackName: "Field",
      }),
      shot({
        id: "veteran",
        score: 160,
        ageDivisionCode: "V",
        ageDivisionName: "Veteran",
        bowStyleCode: "TR",
        bowStyleName: "Traditional Recurve",
        classCode: "VMTR",
      }),
    ];
    const records = [
      history(),
      history({ id: "field-record", roundCode: "FIELD" }),
      history({
        id: "veteran-record",
        ageDivisionCode: "V",
        bowStyleCode: "TR",
      }),
    ];
    const tracks = buildTracks(classifyScores(scores, records));
    assert.deepEqual(
      tracks.map((track) => `${track.classCode}:${track.awardTrackCode}`),
      ["AMBH-R:ANIMAL", "AMBH-R:FIELD", "VMTR:ANIMAL"],
    );
  });

  it("puts the class with the latest counting shot first and keeps catalogue order inside it", () => {
    const scores = [
      shot({ id: "ambh-animal", score: 160, shotOn: "2024-01-01" }),
      shot({
        id: "ambh-field",
        score: 160,
        shotOn: "2024-06-01",
        roundCode: "FIELD",
        roundName: "Field",
        awardTrackCode: "FIELD",
        awardTrackName: "Field",
      }),
      shot({
        id: "vmtr-animal",
        score: 160,
        shotOn: "2024-03-01",
        ageDivisionCode: "V",
        ageDivisionName: "Veteran",
        bowStyleCode: "TR",
        bowStyleName: "Traditional Recurve",
        classCode: "VMTR",
      }),
      shot({
        id: "vmtr-display",
        score: 160,
        shotOn: "2024-12-01",
        displayOnly: true,
        ageDivisionCode: "V",
        ageDivisionName: "Veteran",
        bowStyleCode: "TR",
        bowStyleName: "Traditional Recurve",
        classCode: "VMTR",
      }),
    ];
    const tracks = buildTracks(classifyScores(scores, []));
    assert.deepEqual(
      tracks.map((track) => `${track.classCode}:${track.awardTrackCode}`),
      ["AMBH-R:ANIMAL", "AMBH-R:FIELD", "VMTR:ANIMAL"],
    );
  });

  it("sorts an undated class after a dated class and breaks equal dates by class code", () => {
    const veteran = {
      ageDivisionCode: "V",
      ageDivisionName: "Veteran",
      bowStyleCode: "TR",
      bowStyleName: "Traditional Recurve",
      classCode: "VMTR",
    };
    const scores = [
      shot({ id: "veteran", score: 160, shotOn: "2024-06-01", ...veteran }),
      shot({
        id: "cub",
        score: 160,
        shotOn: null,
        ageDivisionCode: "C",
        ageDivisionName: "Cub",
        bowStyleCode: "BB-R",
        bowStyleName: "Barebow Recurve",
        classCode: "CMBB-R",
      }),
      shot({ id: "adult", score: 160, shotOn: "2024-06-01" }),
      shot({
        id: "senior",
        score: 160,
        shotOn: null,
        ageDivisionCode: "S",
        ageDivisionName: "Senior",
        bowStyleCode: "TR",
        bowStyleName: "Traditional Recurve",
        classCode: "SMTR",
      }),
      shot({
        id: "cub-ignored",
        score: 160,
        shotOn: "2024-12-01",
        countsForGains: false,
        ageDivisionCode: "C",
        ageDivisionName: "Cub",
        bowStyleCode: "BB-R",
        bowStyleName: "Barebow Recurve",
        classCode: "CMBB-R",
      }),
    ];
    const tracks = buildTracks(classifyScores(scores, []));
    assert.deepEqual(
      tracks.map((track) => track.classCode),
      ["AMBH-R", "VMTR", "CMBB-R", "SMTR"],
    );
  });

  it("uses the record for that round, bow style, age division, and gender", () => {
    const classified = classifyScore(shot({ id: "own-class", score: 90 }), [
      history({ id: "other-bow", bowStyleCode: "TR", score: 100 }),
      history({ id: "own", score: 200 }),
    ]);
    assert.equal(classified.recordScore, 200);
    assert.equal(classified.band, null);
  });

  it("confirms a pin without filling an empty slot", () => {
    const tracks = applyPinConfirmations(
      buildTracks(classifyScores([shot({ id: "one", score: 100 })], [history()])),
      [
        {
          classCode: "AMBH-R",
          awardTrackCode: "ANIMAL",
          level: "gold",
          status: "issued",
        },
      ],
    );
    const gold = tracks[0]?.stations.find((item) => item.level === "gold");
    assert.equal(gold?.confirmation, "issued");
    assert.deepEqual(
      gold?.slots.map((slot) => slot.filled),
      [false, false],
    );
  });
});
