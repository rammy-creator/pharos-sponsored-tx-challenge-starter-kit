# Submission Boundary & Fee Attribution Proof

- **Environment**: Pharos Atlantic Testnet (Chain ID `688689`)
- **Secret Scan**: Passed configured-key and assignment checks
- **Attribution Method**: Per-transaction `0x53` envelope, `receipt.gasUsed * effectiveGasPrice`, sender balance delta, and decoded Payer policy logs (independent of shared Vault balance noise).

## Confirmed On-Chain Transactions

| Step / Boundary | Type | Receipt Status | Sender | Actual Gas Fee | Fee Bearer | Explorer Link |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `01-identity-and-call-isolation/cSpoofAttempt` | `0x53` | REVERTED (0x0) | `0x1c272BDC...` | `0.00002912 PROS` | Sender (0x1c272BDC4EEd2B1f2b46Dd3bF441006aCaaEa828) | [0x07dc76c85c...](https://atlantic.pharosscan.xyz/tx/0x07dc76c85c03713701c5b397372d9ad6e06baf50e349eb7b40be6ddfd9f7f9fc) |
| `01-identity-and-call-isolation/aTamperAttempt` | `0x53` | REVERTED (0x0) | `0xeD99695C...` | `0.000027399 PROS` | Sender (0xeD99695C5c0f2c159B0165d8Ba4b34c41605d4d2) | [0x4bf96755b0...](https://atlantic.pharosscan.xyz/tx/0x4bf96755b0d41c9c14ca378eb95465d061794bc8e9d923d9f3036442bd76adf4) |
| `01-identity-and-call-isolation/bControlAttempt` | `0x53` | SUCCESS (0x1) | `0xE9f808A0...` | `0.000034266 PROS` | Payer (0xfa219F1493D5ee63cEbC266327E40F0A299D431B) via SponsorRegistry | [0xb372a9f006...](https://atlantic.pharosscan.xyz/tx/0xb372a9f0063cc3673e34b29ffb2d28e7bba2adf5e8c9d94e05750a4986344b57) |
| `02-revert-and-ledger-forensics/aRevertStep` | `0x53` | REVERTED (0x0) | `0xeD99695C...` | `0.000034233 PROS` | Payer (0xfa219F1493D5ee63cEbC266327E40F0A299D431B) via SponsorRegistry | [0x09f683c0fc...](https://atlantic.pharosscan.xyz/tx/0x09f683c0fc1b5d4d1186d80bf9f63ddb9e77010b57ed46e6b2be2d58bc813bc1) |
| `02-revert-and-ledger-forensics/aDirectWillPayStep` | `0x2` | SUCCESS (0x1) | `0xeD99695C...` | `0.00002995 PROS` | Sender (0xeD99695C5c0f2c159B0165d8Ba4b34c41605d4d2) | [0x35da078694...](https://atlantic.pharosscan.xyz/tx/0x35da078694f0398b2b868e383a2edce3129a8b56a92a1efcfaf43104c60da648) |

## Reproduction Commands

```bash
cp .env.example .env   # Reviewer populates held-back A / B / C test keys
npm ci
./lab preflight
npm run challenge:01 -- --broadcast
npm run challenge:02 -- --broadcast
```
