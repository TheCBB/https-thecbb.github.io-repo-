// GET /api/ab-report  ->  views, signups, book clicks and signup rate for each gate variant.
// Aggregate counts only. No personal data is stored or returned.
import { VARIANTS, TYPES, countEvents } from "./_ab.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!process.env.BLOB_READ_WRITE_TOKEN) return res.status(200).json({ ok: false, error: "No counter store connected" });
  try {
    const out = {};
    for (const v of VARIANTS) {
      const row = {};
      for (const t of TYPES) row[t] = await countEvents(t, v);
      row.signup_rate = row.view > 0 ? Math.round((row.signup / row.view) * 1000) / 10 : null;
      out[v] = row;
    }
    return res.status(200).json({ ok: true, at: new Date().toISOString(), variants: out });
  } catch (err) {
    console.error("ab report failed", err);
    return res.status(500).json({ ok: false, error: "Report failed" });
  }
}
