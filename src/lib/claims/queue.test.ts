import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { reviewQueue } from "./queue.ts";

describe("review queue", () => {
  it("opens on the first page of pending claims", () => {
    assert.deepEqual(reviewQueue({}), { status: "pending", q: "", page: 1 });
    assert.equal(reviewQueue({ status: "nope", page: "0" }).status, "pending");
    assert.equal(reviewQueue({ status: "nope", page: "0" }).page, 1);
  });

  it("keeps a known status, the search text, and a later page", () => {
    assert.deepEqual(reviewQueue({ status: "rejected", q: " 234 ", page: "3" }), {
      status: "rejected",
      q: "234",
      page: 3,
    });
  });
});
