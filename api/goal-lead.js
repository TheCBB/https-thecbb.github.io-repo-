// POST /api/goal-lead
// Forwards a Revenue Goal Calculator lead (gate submit or book-a-call click) to a GHL inbound webhook.
// Env: GHL_GOAL_WEBHOOK_URL (optional). Without it the lead is acknowledged but not stored.
// Same shape as lead.js so the GHL workflow maps flat fields: first_name, email, stage, goal, model, ...

import { recordEvent } from "./_ab.js";

const MAX_BODY = 20_000;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "POST only" });
  }

  const body = req.body && typeof req.body === "object" ? req.body : {};
  if (JSON.stringify(body).length > MAX_BODY) {
    return res.status(413).json({ ok: false, error: "Payload too large" });
  }
  // Honeypot: real users never fill this field.
  if (body.website) return res.status(200).json({ ok: true, forwarded: false });

  const variant = ["gate-first", "gate-results"].includes(body.variant) ? body.variant : "";

  // A/B visit count: an anonymous page view carries no name or email and is never forwarded to GHL.
  if (body.stage === "view") {
    await recordEvent("view", variant);
    return res.status(200).json({ ok: true, forwarded: false });
  }

  const name = String(body.name || "").trim().slice(0, 120);
  const email = String(body.email || "").trim().slice(0, 200);
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ ok: false, error: "Name and a valid email are required" });
  }

  const url = process.env.GHL_GOAL_WEBHOOK_URL;
  if (!url) return res.status(200).json({ ok: true, forwarded: false });

  const num = (x) => (Number.isFinite(Number(x)) && x !== null && x !== "" ? Number(x) : "");
  const [first_name, ...rest] = name.split(/\s+/);
  const payload = {
    source: "revenue-goal-calculator",
    submitted_at: new Date().toISOString(),
    name,
    first_name,
    last_name: rest.join(" "),
    email,
    stage: String(body.stage || "start").slice(0, 20),          // start | book
    model: String(body.model || "").slice(0, 20),               // sales | sub | dtc
    rec_mode: String(body.rec_mode || "").slice(0, 20),         // attached | separate | none
    goal: num(body.goal),
    price: num(body.price),
    mrr: num(body.mrr),
    closes_per_year: num(body.closes_per_year),
    reach_per_day: num(body.reach_per_day),
    verdict: String(body.verdict || "").slice(0, 10),           // ok | warn | bad
    projected: num(body.projected),
    page_url: String(body.page_url || "").slice(0, 500),
    variant,                                                    // gate-first | gate-results (A/B test)
  };
  await recordEvent(payload.stage === "book" ? "book" : "signup", variant);

  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    return res.status(200).json({ ok: true, forwarded: r.ok, status: r.status });
  } catch (err) {
    console.error("goal lead forward failed", err);
    return res.status(200).json({ ok: true, forwarded: false });
  }
}
