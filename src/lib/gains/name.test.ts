import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { currentArcherName } from "./name.ts";

describe("currentArcherName", () => {
  it("uses the latest approved name", () => {
    assert.equal(
      currentArcherName([
        {
          fullName: "Old Approved",
          approvedAt: new Date("2020-01-01T00:00:00Z"),
          createdAt: new Date("2020-01-01T00:00:00Z"),
        },
        {
          fullName: "Newest unapproved",
          approvedAt: null,
          createdAt: new Date("2024-01-01T00:00:00Z"),
        },
        {
          fullName: "Current official",
          approvedAt: new Date("2022-01-01T00:00:00Z"),
          createdAt: new Date("2022-01-01T00:00:00Z"),
        },
      ]),
      "Current official",
    );
  });

  it("uses the latest name when none is approved", () => {
    assert.equal(
      currentArcherName([
        {
          fullName: "Earlier",
          approvedAt: null,
          createdAt: new Date("2020-01-01T00:00:00Z"),
        },
        {
          fullName: "Latest",
          approvedAt: null,
          createdAt: new Date("2024-06-01T00:00:00Z"),
        },
      ]),
      "Latest",
    );
  });

  it("names an archer with no name rows", () => {
    assert.equal(currentArcherName([]), "Unnamed archer");
  });
});
