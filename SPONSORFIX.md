# SponsorFix

**Pharos “Build Gasless on Pharos” · Track 2 — Preflight / Diagnostics**

SponsorFix is a read-only diagnostic for Pharos Atlantic sponsored calls. It checks the sponsor’s payment decision and the target app’s call simulation at the same block, then explains likely fee exposure and the recommended next step.

Available as a CLI and a local demo web interface, SponsorFix **never signs or broadcasts** and does not silently change transaction intent.

## Why it matters

Sponsor approval does not guarantee the app call will succeed. An approved call that later reverts can still reserve sponsor quota. A declined sponsored call may be included with gas paid by the sender.

SponsorFix reports these outcomes separately. Its `run(0)` → `run(1)` comparison is labeled as an intent-changing example, not an automatic fix.

## Try the CLI

From the starter-kit repository root:

```bash
node tracks/02-preflight-guard/sponsorfix.mjs --help
node tracks/02-preflight-guard/sponsorfix.mjs --from 0xYOUR_PUBLIC_ADDRESS --run 1
```

`--from` takes a **public address**, never a private key. The JSON report includes the block, sponsor decision, quota reservation, app simulation, likely payer, and advice.

## Web interface and Vercel deployment

**Live read-only demo:** https://sponsorfix.vercel.app/
**Demo video:** https://sponsorfix.vercel.app/demo/SponsorFix-demo-final.mp4 · [Captions](https://sponsorfix.vercel.app/demo/SponsorFix-demo-captions.vtt)

For the local Codespaces demo, run:

```bash
node tracks/02-preflight-guard/sponsorfix-web.mjs
```

Open forwarded port **4173**. For the public Vercel demo, import this repository at its root. Vercel serves `index.html` and the read-only `api/diagnose.mjs` function; `vercel.json` includes the Atlantic config and sets a 30-second function limit.

The web UI has no wallet connection or transaction action. It accepts a public address and calls the same exported read-only diagnosis function as the CLI. No private key is needed. The public API has a small in-memory per-instance request throttle for demo use; it is not a global production abuse-prevention service.

Vercel can use the public RPC default from `config.atlantic.json`. If you configure a credentialed RPC endpoint, store it only as `PHAROS_RPC_URL` in Vercel Environment Variables; do not put it in Git or the browser. Never add private-key variables to Vercel.

## Verification

- SponsorFix CLI: **6 tests passed, 0 failed** in Codespaces.
- Web UI: syntax-checked and exercised against three read-only cases:
  - Sponsor approves; target simulation reverts.
  - Sponsor declines for insufficient budget; target simulation succeeds.
  - Sponsor approves; target simulation succeeds.
- All three UI checks reported `broadcasted: false`.

Run the tests:

```bash
node --check tracks/02-preflight-guard/sponsorfix.mjs
node --test tracks/02-preflight-guard/sponsorfix.test.mjs
node --check tracks/02-preflight-guard/sponsorfix-web.mjs
```

## On-chain challenge evidence

The official Challenge 01 and Challenge 02 runs completed with `allPassed: true`. Five included transactions are documented in `SUBMISSION_PROOF.md` and `evidence/boundary-summary.json`.

| Case | Observed result | Transaction |
|---|---|---|
| C payer-data spoof | Sponsor declined; C paid `0.00002912 PROS`; quota stayed at zero | [View](https://atlantic.pharosscan.xyz/tx/0x07dc76c85c03713701c5b397372d9ad6e06baf50e349eb7b40be6ddfd9f7f9fc) |
| A non-zero-value tamper | Sponsor declined; A paid `0.000027399 PROS`; quota unchanged | [View](https://atlantic.pharosscan.xyz/tx/0x4bf96755b0d41c9c14ca378eb95465d061794bc8e9d923d9f3036442bd76adf4) |
| B clean sponsored control | Success; sender paid zero; sponsor reserved `0.00053477 PROS` | [View](https://atlantic.pharosscan.xyz/tx/0xb372a9f0063cc3673e34b29ffb2d28e7bba2adf5e8c9d94e05750a4986344b57) |
| A sponsored `run(0)` revert | Sponsor paid actual `0.000034233 PROS`; quota fell by `0.0015 PROS`; A’s native balance delta was zero | [View](https://atlantic.pharosscan.xyz/tx/0x09f683c0fc1b5d4d1186d80bf9f63ddb9e77010b57ed46e6b2be2d58bc813bc1) |
| A direct ordinary `0x02` call | A paid actual `0.00002995 PROS`; sponsor quota unchanged | [View](https://atlantic.pharosscan.xyz/tx/0x35da078694f0398b2b868e383a2edce3129a8b56a92a1efcfaf43104c60da648) |

These transactions were sent by the official challenge runners. SponsorFix’s own live checks are read-only.

## Safety and limitations

- A preview describes state at a specific block; sponsor state and quota can change before inclusion.
- A simulation is not a guarantee that a later transaction will succeed.
- Changing calldata or inputs can change app behavior; the user must decide whether any change matches their intent.
- Keep `.env` local and git-ignored. Never share or commit private keys.
- SponsorFix is a focused complement to broader preflight and monitoring tools, not a claim of exclusive novelty or an official competition ranking.