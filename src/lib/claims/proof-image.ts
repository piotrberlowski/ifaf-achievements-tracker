export const PROOF_LIMIT = 5 * 1024 * 1024;

export function proofImageError(bytes: Uint8Array, mediaType: string): string | null {
  if (bytes.byteLength === 0) return "Choose a photo or a screenshot of your membership card.";
  if (bytes.byteLength > PROOF_LIMIT) return "Use an image of at most 5 MiB.";
  if (!knownImage(bytes, mediaType)) return "Use a JPEG, PNG, or WebP image.";
  return null;
}

export function storedMediaType(mediaType: string): string | null {
  if (mediaType === "image/jpeg" || mediaType === "image/jpg") return "image/jpeg";
  if (mediaType === "image/png") return "image/png";
  if (mediaType === "image/webp") return "image/webp";
  return null;
}

function knownImage(bytes: Uint8Array, mediaType: string): boolean {
  if (mediaType === "image/jpeg" || mediaType === "image/jpg") return isJpeg(bytes);
  if (mediaType === "image/png") return isPng(bytes);
  if (mediaType === "image/webp") return isWebp(bytes);
  return false;
}

function isJpeg(bytes: Uint8Array): boolean {
  return matchesBytes(bytes, [0xff, 0xd8, 0xff]);
}

function isPng(bytes: Uint8Array): boolean {
  return matchesBytes(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
}

function isWebp(bytes: Uint8Array): boolean {
  const riff = matchesBytes(bytes.slice(0, 4), [0x52, 0x49, 0x46, 0x46]);
  return riff && matchesBytes(bytes.slice(8), [0x57, 0x45, 0x42, 0x50]);
}

function matchesBytes(bytes: Uint8Array, signature: readonly number[]): boolean {
  if (bytes.length < signature.length) return false;
  return signature.every((byte, index) => bytes[index] === byte);
}
