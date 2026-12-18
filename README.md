# Revenue Goal Calculator

Own project. Not part of the Constraint Finder and not hosted under it (Chad, 2026-12-08: keep the two apart).

An owner enters an annual revenue goal, price, capacity, and conversion rates and sees what the goal takes each selling day: people to reach, conversations to hold, sales to close. Three models (sales-led, subscription, direct-to-consumer). Conversion rates are defaults the user overwrites. A seasonality pattern (even, holiday, summer, B2B, or 12 custom numbers) spreads sales across the months and checks capacity against the busiest month. Subscription and direct-to-consumer can optionally show ad and product costs. Purpose: the live demo for Chad's webinar on reaching your first million or your next, with one call to action, a call with Chad to walk through your numbers.

## Layout
- `public/index.html`: the whole tool. Email gate (first name + email, honeypot, consent line), calculator, book-a-call CTA to https://cbb.services/ops#book. Inputs persist in the visitor's browser only. Single file, no build step, no external assets.
- `api/goal-lead.js`: forwards gate submits (stage `start`) and book-a-call clicks (stage `book`, with the visitor's numbers) to the GHL inbound webhook in `GHL_GOAL_WEBHOOK_URL`. Without the env var it acknowledges and stores nothing. The page fails open: if the post fails the tool still works.
- `vercel.json`: `public/` is the static root, clean URLs, security headers.

## Hosting
- Vercel project `cbb-revenue-goal` (team brown-chad-s-projects), created on first deploy.
- Domain: `goal.cbb.services` (confirmed by Chad 2026-12-08). DNS for cbb.services is at Bluehost: A record `goal` → 76.76.21.21, then `vercel domains add` from the mini.
- Deploy: `./deploy-goal-mini.sh` from the parent folder (copies to the mini, runs its logged-in Vercel CLI, `vercel deploy --prod`). Only on Chad's go.

## Env vars (set on the Vercel project, never in this folder)
- `GHL_GOAL_WEBHOOK_URL`: the Inbound Webhook trigger URL of the GHL workflow "Revenue Goal Calculator Lead Processing". Set from the mini with a file redirect (piped stdin stores an empty value on that CLI).

## Lead payload (flat, what GHL maps)
source, submitted_at, name, first_name, last_name, email, stage (start | book), model (sales | sub | dtc), rec_mode (attached | separate | none), goal, price, mrr, closes_per_year, reach_per_day, verdict (ok | warn | bad), projected, page_url.

## Links
- `?email=x&name=y` on the URL skips the gate and records the lead with stage start (for partner and follow-up links).
- Go-live steps: `GOAL-GO-LIVE.md`. GHL workflow build prompt: `GOAL-GHL-WORKFLOW-PROMPT.md`.

## Costs
Static page plus one serverless function. No AI calls, no per-use cost beyond the Vercel Pro seat already paid.
