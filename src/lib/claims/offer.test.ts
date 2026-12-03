import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  accountView,
  chosenApproved,
  claimOffer,
  pendingClaim,
  pendingForNumber,
  secondInForceError,
  type ClaimSnapshot,
} from "./offer.ts";

const today = "2026-12-02";

function claim(
  membershipNumber: string,
  status: ClaimSnapshot["status"],
  validUntil: string,
): ClaimSnapshot {
  return { membershipNumber, status, validUntil };
}

describe("claim offer", () => {
  it("sends a signed-out visitor through sign-in", () => {
    assert.equal(claimOffer(false, "23439", today, []), "sign-in");
  });

  it("hides both actions while any claim is in force", () => {
    assert.equal(claimOffer(true, "23439", today, [claim("23439", "approved", today)]), "none");
    assert.equal(claimOffer(true, "100", today, [claim("23439", "approved", today)]), "none");
  });

  it("offers renewal only for the expired membership on screen", () => {
    const expired = [claim("23439", "approved", "2026-12-01")];
    assert.equal(claimOffer(true, "23439", today, expired), "renew");
    assert.equal(claimOffer(true, "100", today, expired), "this-is-me");
  });

  it("keeps This is Me for a pending or rejected claim", () => {
    assert.equal(claimOffer(true, "23439", today, [claim("23439", "pending", "2027-01-01")]), "this-is-me");
    assert.equal(claimOffer(true, "23439", today, [claim("23439", "rejected", "2027-01-01")]), "this-is-me");
  });

  it("finds the one pending claim and matches it to a membership number", () => {
    const pending = claim("23439", "pending", "2027-01-01");
    const claims = [claim("100", "rejected", "2026-01-01"), pending];
    assert.equal(pendingClaim(claims), pending);
    assert.equal(pendingClaim([claim("23439", "approved", today)]), null);
    assert.equal(pendingForNumber(claims, "23439"), true);
    assert.equal(pendingForNumber(claims, "100"), false);
  });
});

describe("account view", () => {
  it("keeps the scorecard only while the approved claim is in force", () => {
    const current = claim("23439", "approved", today);
    const expired = claim("23439", "approved", "2026-12-01");
    assert.equal(accountView(current, today), "scorecard");
    assert.equal(accountView(expired, today), "renewal");
    assert.equal(accountView(null, today), "empty");
  });

  it("refuses a second in-force claim for the membership or the account", () => {
    const candidate = { userId: "archer", membershipNumber: "23439" };
    assert.equal(secondInForceError(candidate, null), null);
    assert.equal(
      secondInForceError(candidate, { userId: "other", membershipNumber: "23439" }),
      "Another claim for this membership is still in force.",
    );
    assert.equal(
      secondInForceError(candidate, { userId: "archer", membershipNumber: "100" }),
      "This account already has a claim in force.",
    );
  });

  it("prefers an in-force claim over an older expired one", () => {
    const chosen = chosenApproved(
      [claim("100", "approved", "2020-01-01"), claim("23439", "approved", today)],
      today,
    );
    assert.equal(chosen?.membershipNumber, "23439");
    assert.equal(accountView(chosen, today), "scorecard");
  });
});
