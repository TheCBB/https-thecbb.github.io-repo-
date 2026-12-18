// Anonymous A/B event counter in Vercel Blob (private store, env BLOB_READ_WRITE_TOKEN).
// One tiny object per event under ab/<type>/<variant>/. No name, email or IP is stored.
import { put, list } from "@vercel/blob";

export const VARIANTS = ["gate-first", "gate-results"];
export const TYPES = ["view", "signup", "book"];

export async function recordEvent(type, variant) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return false;
  if (!TYPES.includes(type) || !VARIANTS.includes(variant)) return false;
  try {
    await put(`ab/${type}/${variant}/${Date.now()}.txt`, "1", {
      access: "private",
      addRandomSuffix: true,
      contentType: "text/plain",
    });
    return true;
  } catch (err) {
    console.error("ab record failed", err);
    return false;
  }
}

export async function countEvents(type, variant) {
  let n = 0;
  let cursor;
  do {
    const r = await list({ prefix: `ab/${type}/${variant}/`, limit: 1000, cursor });
    n += r.blobs.length;
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return n;
}
