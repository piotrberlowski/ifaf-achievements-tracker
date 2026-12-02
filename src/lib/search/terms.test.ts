import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { searchTerms } from "./terms.ts";

describe("searchTerms", () => {
  it("splits a name on whitespace and keeps every word", () => {
    assert.deepEqual(searchTerms("Piotr Berlowski"), ["Piotr", "Berlowski"]);
    assert.deepEqual(searchTerms("  Berlowski   Piotr  "), ["Berlowski", "Piotr"]);
  });

  it("keeps a membership number as one term", () => {
    assert.deepEqual(searchTerms("23439"), ["23439"]);
    assert.deepEqual(searchTerms("Piotr 23439"), ["Piotr", "23439"]);
  });

  it("rejects a query shorter than two characters", () => {
    assert.deepEqual(searchTerms("a"), []);
    assert.deepEqual(searchTerms("  "), []);
  });
});
