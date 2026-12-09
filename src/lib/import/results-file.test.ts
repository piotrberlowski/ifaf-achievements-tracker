import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MAX_RESULTS_BYTES, parseResultsFile, resultsFileProblem } from "./results-file.ts";

describe("results file", () => {
  it("refuses a missing file, another type, and a file over 5 MiB", () => {
    assert.match(resultsFileProblem("results.csv", 0) ?? "", /Choose/);
    assert.match(resultsFileProblem("results.pdf", 10) ?? "", /xlsx/);
    assert.match(resultsFileProblem("results.csv", MAX_RESULTS_BYTES + 1) ?? "", /5 MiB/);
    assert.equal(resultsFileProblem("results.xlsx", 20), null);
  });

  it("parses a csv without storing it", async () => {
    const csv = "name,date,round,club,membershipNumber,archerName,classCode,score\nValley,2026-10-30,UAR,Dunbrody,18163,Mick Seery,AMBB-C,500\n";
    const parsed = await parseResultsFile("shoot.csv", Buffer.from(csv));
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.source, "csv");
    assert.equal(parsed.draft.lines.length, 1);
  });
});
