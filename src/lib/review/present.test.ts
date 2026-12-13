import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { orderForReview, roundOptions, sharedClub } from "./present.ts";

describe("review presentation", () => {
  it("shows one club only when every line agrees", () => {
    assert.equal(sharedClub(["Dunbrody", "Dunbrody"]), "Dunbrody");
    assert.equal(sharedClub(["Dunbrody", "Laois"]), "");
    assert.equal(sharedClub([null, ""]), "");
  });

  it("keeps an unknown round visible beside the catalogue", () => {
    const options = roundOptions([{ code: "UAR", name: "Unmarked animal" }], "Fun shoot");
    assert.equal(options[0]?.code, "Fun shoot");
    assert.equal(options[1]?.code, "UAR");
  });

  it("hides a duplicate when the current round is already listed", () => {
    const options = roundOptions([{ code: "UAR", name: "Unmarked animal" }], "UAR");
    assert.equal(options.length, 1);
  });

  it("lists flagged lines first and keeps file order inside each group", () => {
    const lines = [{ id: "b" }, { id: "a" }, { id: "c" }];
    const ordered = orderForReview(lines, [[], [{ message: "Check", code: "unknown-archer" }], []]);
    assert.deepEqual(
      ordered.map((row) => row.line.id),
      ["a", "b", "c"],
    );
  });
});
