import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applyLineChecks,
  nameMembershipCheck,
  unknownArcherCheck,
  type LineCheck,
  type ReviewBook,
} from "./checks.ts";

const book: ReviewBook = {
  archers: [
    { membershipNumber: "18163", officialName: "Mick Seery" },
    { membershipNumber: "22008", officialName: "Helen Kavanagh" },
  ],
  byNumber: new Map([
    ["18163", { membershipNumber: "18163", officialName: "Mick Seery" }],
    ["22008", { membershipNumber: "22008", officialName: "Helen Kavanagh" }],
  ]),
};

const sameName = (left: string, right: string) =>
  left.trim().toLowerCase().split(/\s+/).sort().join(" ") ===
  right.trim().toLowerCase().split(/\s+/).sort().join(" ");

describe("result line checks", () => {
  it("reports an unknown membership number and a blank number", () => {
    const checks = [unknownArcherCheck, nameMembershipCheck(sameName)];
    const suggestions = applyLineChecks(
      [
        { membershipNumber: "99999", archerName: "New Archer" },
        { membershipNumber: " ", archerName: "" },
      ],
      book,
      checks,
    );
    assert.equal(suggestions[0][0]?.message, "No archer has membership 99999.");
    assert.equal(suggestions[1][0]?.message, "No archer has that number.");
  });

  it("names the book name and the other membership number", () => {
    const suggestions = applyLineChecks(
      [{ membershipNumber: "18163", archerName: "Kavanagh Helen" }],
      book,
      [unknownArcherCheck, nameMembershipCheck(sameName)],
    );
    assert.equal(suggestions[0].some((item) => item.code === "unknown-archer"), false);
    assert.match(suggestions[0][0]?.message ?? "", /Membership 18163 is Mick Seery/);
    assert.match(suggestions[0][0]?.message ?? "", /This name is membership 22008/);
  });

  it("stays quiet when the name and number are the same person", () => {
    const suggestions = applyLineChecks(
      [{ membershipNumber: "18163", archerName: "Seery Mick" }],
      book,
      [unknownArcherCheck, nameMembershipCheck(sameName)],
    );
    assert.deepEqual(suggestions, [[]]);
  });

  it("includes a later check without a special case", () => {
    const later: LineCheck = () => ({ code: "later", message: "Later check." });
    const suggestions = applyLineChecks(
      [{ membershipNumber: "99999", archerName: "New Archer" }],
      book,
      [unknownArcherCheck, later],
    );
    assert.deepEqual(
      suggestions[0].map((item) => item.code),
      ["unknown-archer", "later"],
    );
  });
});
