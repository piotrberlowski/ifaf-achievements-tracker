import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PROOF_LIMIT, proofImageError } from "./proof-image.ts";

function jpeg(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  bytes[0] = 0xff;
  bytes[1] = 0xd8;
  bytes[2] = 0xff;
  return bytes;
}

describe("proof image", () => {
  it("accepts a JPEG, PNG, or WebP within 5 MiB", () => {
    const png = Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
    const webp = Uint8Array.of(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50);
    assert.equal(proofImageError(jpeg(32), "image/jpeg"), null);
    assert.equal(proofImageError(png, "image/png"), null);
    assert.equal(proofImageError(webp, "image/webp"), null);
  });

  it("refuses a missing file, another type, and a larger file", () => {
    assert.equal(proofImageError(new Uint8Array(), "image/jpeg"), "Choose a photo or a screenshot of your membership card.");
    assert.equal(proofImageError(jpeg(32), "image/heic"), "Use a JPEG, PNG, or WebP image.");
    assert.equal(proofImageError(jpeg(PROOF_LIMIT + 1), "image/jpeg"), "Use an image of at most 5 MiB.");
  });
});
