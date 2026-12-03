import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  archerLastDayError,
  dublinToday,
  inForce,
  latestLastDay,
  reviewerLastDayError,
} from "./term.ts";

describe("dublin claim term", () => {
  it("uses the Dublin calendar when UTC is still the previous day", () => {
    assert.equal(dublinToday(new Date("2026-07-01T23:30:00.000Z")), "2026-07-02");
    assert.equal(dublinToday(new Date("2026-12-02T23:30:00.000Z")), "2026-12-02");
  });

  it("caps an archer at one year and one day", () => {
    assert.equal(latestLastDay("2026-12-02"), "2027-12-03");
    assert.equal(archerLastDayError("2026-12-02", "2027-12-03"), null);
    assert.equal(archerLastDayError("2026-12-02", "2026-12-02"), null);
    assert.equal(archerLastDayError("2026-12-02", "2027-12-04"), "The latest renewal date is 2027-12-03.");
    assert.equal(archerLastDayError("2026-12-02", "2026-12-01"), "Choose today or a later day.");
  });

  it("treats the last day as inclusive", () => {
    assert.equal(inForce("2026-12-02", "2026-12-02"), true);
    assert.equal(inForce("2026-12-01", "2026-12-02"), false);
  });

  it("lets a reviewer choose a day outside the archer cap", () => {
    assert.equal(reviewerLastDayError("2026-12-01"), null);
    assert.equal(reviewerLastDayError("2028-01-01"), null);
    assert.equal(reviewerLastDayError("2026-02-31"), "Choose a real last day.");
  });
});
