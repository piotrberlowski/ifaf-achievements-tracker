import assert from "node:assert/strict";
import { describe, it } from "node:test";
import ExcelJS from "exceljs";
import { utcDate } from "./dates.ts";
import { parseResultsSheet } from "./results-sheet.ts";

async function workbookBuffer(build: (workbook: ExcelJS.Workbook) => void): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  build(workbook);
  return Buffer.from(await workbook.xlsx.writeBuffer());
}

describe("parseResultsSheet", () => {
  it("reads the host club, the round, and each result row", async () => {
    const buffer = await workbookBuffer((workbook) => {
      const sheet = workbook.addWorksheet("Results");
      sheet.getCell("A1").value = "Host Club:";
      sheet.getCell("B1").value = "Valley Bowmen";
      sheet.getCell("A2").value = "Date:";
      sheet.getCell("B2").value = "30/10/2022";
      sheet.getCell("A3").value = "Round:";
      sheet.getCell("B3").value = "Unmarked Animal Round 28 x 1";
      sheet.getCell("A5").value = "Barebow Compound (BB-C)";
      sheet.getCell("B5").value = "Name";
      sheet.getCell("C5").value = "Membership #";
      sheet.getCell("D5").value = "Club";
      sheet.getCell("E5").value = "Score";
      sheet.getCell("A6").value = "4. Adult Male";
      sheet.getCell("B6").value = "Mick Seery";
      sheet.getCell("C6").value = "IRE_18163";
      sheet.getCell("D6").value = "Dunbrody";
      sheet.getCell("E6").value = 500;
      sheet.getCell("A7").value = "5. Adult Female";
      sheet.getCell("B7").value = "Helen Kavanagh";
      sheet.getCell("C7").value = "14057";
      sheet.getCell("D7").value = "Laois";
      sheet.getCell("E7").value = "DNF";
      sheet.getCell("B8").value = "NO COMPETITORS";
    });
    const parsed = await parseResultsSheet(buffer);
    assert.equal(parsed.ok, true);
    if (!parsed.ok) return;
    assert.equal(parsed.draft.name, "Valley Bowmen — Unmarked Animal Round 28 x 1");
    assert.deepEqual(parsed.draft.startsOn, utcDate(2022, 10, 30));
    assert.equal(parsed.draft.roundCode, "UAR");
    assert.equal(parsed.draft.lines.length, 2);
    assert.equal(parsed.draft.lines[0]?.membershipNumber, "18163");
    assert.equal(parsed.draft.lines[0]?.classCode, "AMBB-C");
    assert.equal(parsed.draft.lines[0]?.club, "Dunbrody");
    assert.equal(parsed.draft.lines[0]?.score, 500);
    assert.equal(parsed.draft.lines[1]?.score, null);
    assert.equal(parsed.draft.lines[1]?.classCode, "AFBB-C");
  });

  it("refuses a workbook with no host club", async () => {
    const buffer = await workbookBuffer((workbook) => {
      workbook.addWorksheet("Notes").getCell("A1").value = "Results";
    });
    const parsed = await parseResultsSheet(buffer);
    assert.equal(parsed.ok, false);
    if (parsed.ok) return;
    assert.match(parsed.message, /host club/);
  });
});
