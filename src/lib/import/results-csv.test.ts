import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseResultsCsv } from "./results-csv.ts";
import { utcDate } from "./dates.ts";

const header = "name,date,round,club,membershipNumber,archerName,classCode,score";
const missingHeader = "The CSV header must include name, date, round, club, membershipNumber, archerName, classCode, and score.";

describe("parseResultsCsv", () => {
  it("reads one tournament and keeps each line club", async () => {
    const pending = parseResultsCsv(
      `${header}\nValley,2026-10-30,UAR,Dunbrody,IRE_18163,Mick Seery,AMBB-C,500\nValley,2026-10-30,UAR,Laois,14057,Helen Kavanagh,AFBB-C,424\n`,
    );
    assert.equal(pending instanceof Promise, true);
    const parsed = await pending;
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.draft.name, "Valley");
    assert.deepEqual(parsed.draft.startsOn, utcDate(2026, 10, 30));
    assert.equal(parsed.draft.roundCode, "UAR");
    assert.equal(parsed.draft.lines[0]?.membershipNumber, "18163");
    assert.equal(parsed.draft.lines[0]?.club, "Dunbrody");
    assert.equal(parsed.draft.lines[0]?.bowStyleCode, "BB-C");
    assert.equal(parsed.draft.lines[1]?.club, "Laois");
  });

  it("reads a header whose names differ only by case", async () => {
    const parsed = await parseResultsCsv(
      `Name,DATE,Round,Club,MembershipNumber,ArcherName,ClassCode,Score\nValley,2026-10-30,UAR,Dunbrody,IRE_18163,Mick Seery,AMBB-C,500\n`,
    );
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.draft.name, "Valley");
    assert.deepEqual(parsed.draft.startsOn, utcDate(2026, 10, 30));
    assert.equal(parsed.draft.roundCode, "UAR");
    assert.equal(parsed.draft.lines[0]?.membershipNumber, "18163");
  });

  it("keeps a comma and a newline inside quoted fields", async () => {
    const parsed = await parseResultsCsv(
      `${header}\n"Valley, Open",2026-10-30,UAR,"Dunbrody\nArchers",18163,"Mick, Seery",AMBB-C,500\n`,
    );
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.draft.name, "Valley, Open");
    assert.equal(parsed.draft.lines.length, 1);
    assert.equal(parsed.draft.lines[0]?.club, "Dunbrody\nArchers");
    assert.equal(parsed.draft.lines[0]?.archerName, "Mick, Seery");
    assert.equal(parsed.draft.lines[0]?.membershipNumber, "18163");
  });

  it("keeps one quote character from a doubled quote", async () => {
    const parsed = await parseResultsCsv(
      `${header}\nValley,2026-10-30,UAR,Dunbrody,18163,"Seery ""Mick""",AMBB-C,500\n`,
    );
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.draft.lines.length, 1);
    assert.equal(parsed.draft.lines[0]?.archerName, 'Seery "Mick"');
    assert.equal(parsed.draft.lines[0]?.membershipNumber, "18163");
  });

  it("refuses a missing header, a drifted column, and a file with no rows", async () => {
    const missing = await parseResultsCsv("name,date\n");
    assert.equal(missing.ok, false);
    if (!missing.ok) assert.equal(missing.message, missingHeader);
    const drifted = await parseResultsCsv(
      `${header}\nValley,2026-10-30,UAR,Dunbrody,1,A,AMBB-C,10\nOther,2026-10-30,UAR,Dunbrody,2,B,AMBB-C,11\n`,
    );
    assert.equal(drifted.ok, false);
    if (!drifted.ok) assert.equal(drifted.message, "Every row must use the same name.");
    const empty = await parseResultsCsv("");
    assert.equal(empty.ok, false);
    if (!empty.ok) assert.equal(empty.message, "This file has no result rows.");
  });

  it("names a drifted date or round", async () => {
    const date = await parseResultsCsv(
      `${header}\nValley,2026-10-30,UAR,Dunbrody,1,A,AMBB-C,10\nValley,2026-11-01,UAR,Dunbrody,2,B,AMBB-C,11\n`,
    );
    assert.equal(date.ok, false);
    if (!date.ok) assert.equal(date.message, "Every row must use the same date.");
    const round = await parseResultsCsv(
      `${header}\nValley,2026-10-30,UAR,Dunbrody,1,A,AMBB-C,10\nValley,2026-10-30,MAR,Dunbrody,2,B,AMBB-C,11\n`,
    );
    assert.equal(round.ok, false);
    if (!round.ok) assert.equal(round.message, "Every row must use the same round.");
  });

  it("refuses a CSV the reader cannot read", async () => {
    const parsed = await parseResultsCsv(`${header}\n"Valley`);
    assert.equal(parsed.ok, false);
    if (!parsed.ok) assert.equal(parsed.message, "This CSV could not be read.");
  });
});
