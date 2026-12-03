import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { rejectionReason, rejectionReasonError } from "./reason.ts";

describe("rejection reason", () => {
  it("requires a reason within 500 characters", () => {
    assert.equal(rejectionReasonError("  "), "Enter the reason for refusing this claim.");
    assert.equal(rejectionReasonError("x".repeat(501)), "Use 500 characters or fewer.");
    assert.equal(rejectionReasonError("  The number does not match the card.  "), null);
  });

  it("stores the trimmed reason", () => {
    assert.equal(rejectionReason("  Wrong number. "), "Wrong number.");
  });
});
