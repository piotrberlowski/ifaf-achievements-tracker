import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseResultsCsv } from "./results-csv.ts";
import { utcDate } from "./dates.ts";

const header = "name,date,round,club,membershipNumber,archerName,classCode,score";

describe("parseResultsCsv", () => {
  it("reads one tournament and keeps each line club", () => {
    const parsed = parseResultsCsv(
      `${header}\nValley,2026-10-30,UAR,Dunbrody,IRE_18163,Mick Seery,AMBB-C,500\nValley,2026-10-30,UAR,Laois,14057,Helen Kavanagh,AFBB-C,424\n`,
    );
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

  it("refuses a missing header, a drifted column, and a file with no rows", () => {
    assert.equal(parseResultsCsv("name,date\n").ok, false);
    const drifted = parseResultsCsv(`${header}\nValley,2026-10-30,UAR,Dunbrody,1,A,AMBB-C,10\nOther,2026-10-30,UAR,Dunbrody,2,B,AMBB-C,11\n`);
    assert.equal(drifted.ok, false);
    if (drifted.ok) return;
    assert.match(drifted.message, /name/);
    assert.equal(parseResultsCsv("").ok, false);
  });
});
