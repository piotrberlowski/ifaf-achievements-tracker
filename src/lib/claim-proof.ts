import { del, get, put } from "@vercel/blob";

export async function storeProof(key: string, bytes: Uint8Array, mediaType: string): Promise<string> {
  const blob = await put(`membership-claims/${key}`, Buffer.from(bytes), {
    access: "private",
    addRandomSuffix: true,
    contentType: mediaType,
  });
  return blob.pathname;
}

export async function readProof(
  pathname: string,
): Promise<{ stream: ReadableStream<Uint8Array>; mediaType: string } | null> {
  try {
    const result = await get(pathname, { access: "private" });
    if (!result || result.statusCode !== 200) return null;
    return { stream: result.stream, mediaType: result.blob.contentType };
  } catch (error) {
    console.error("The proof image could not be read.", error);
    return null;
  }
}

export async function removeProof(pathname: string): Promise<void> {
  await del(pathname);
}
