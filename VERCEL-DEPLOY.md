# SponsorFix Vercel demo deployment

This deploys the existing read-only Pharos Atlantic demo. It is not a wallet, and it does not sign or broadcast. The web endpoint has a small in-memory request throttle for demo use; do not treat it as production-grade abuse protection.

## Files added for the Vercel version

- `index.html` — static SponsorFix UI, same-origin request to `/api/diagnose`.
- `api/diagnose.mjs` — Vercel Node Function with input checks and a demo request limit.
- `vercel.json` — function duration, inclusion of `config.atlantic.json`, and security headers.
- `tracks/02-preflight-guard/sponsorfix.mjs` — now exports the shared `diagnose()` function; the CLI remains usable as before.

## Deploy

1. Push these files to the public fork.
2. Sign in to Vercel and import `rammy-creator/pharos-sponsored-tx-challenge-starter-kit`.
3. Use the repository root as the project root and the default/Other framework setting. No frontend build command is needed; Vercel serves `index.html` and the `/api` Function.
4. Deploy a preview first. Vercel can use the public Atlantic RPC default in `config.atlantic.json`. If using a credentialed RPC URL, add only `PHAROS_RPC_URL` in Vercel's Environment Variables. Never add private-key variables or commit `.env`.
5. Open the preview URL and run all three example cases. Confirm the response says “No transaction was sent” and the API report has `broadcasted: false`.
6. Only promote to Production after preview checks pass.

## Verification

- CLI syntax check passed; the existing six tests passed.
- Static homepage returned HTTP 200.
- API handler was tested read-only for A/run(0), C/run(1), and B/run(1); all returned HTTP 200 and `broadcasted: false` with the expected classifications.
- The deployed public URL, https://sponsorfix.vercel.app/, was smoke-tested. A/run(0) returned sponsor approval with an app revert; C/run(1) returned `INSUFFICIENT_BUDGET` while the app simulation succeeded; B/run(1) returned approval and a successful simulation. All responses said `broadcasted: false`.

The API request throttle is an in-memory demo safeguard, not production-grade global abuse protection. Keep this deployment scoped to a testnet demo.
