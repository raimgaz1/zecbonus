# ZecBonus — private Zcash payments + loyalty bonuses for car service stations

**Category:** Payments, Finance & Commerce

## Team
- **Raim Gaziev** (solo) — idea, product, testing, demo. The idea comes from his own project: a WhatsApp loyalty program for car service stations (СТО) in Almaty.

## Project Description
Small car service stations in Kazakhstan want repeat customers, but loyalty apps ask clients for a phone number, an app install and personal data.
ZecBonus lets a car service accept **shielded Zcash payments** and run a **loyalty program without collecting personal data**:

1. The cashier enters the service and price in tenge. ZecBonus converts it to ZEC at the shop's rate.
2. It creates a **ZIP-321 payment request** (`zcash:` URI + QR) to the shop's shielded address. The encrypted memo carries the invoice number and the client's random loyalty code.
3. The client scans the QR in any ZIP-321 wallet (Zashi, Zingo, YWallet) and pays.
4. When the payment shows up in the shop's wallet (with the memo), the cashier confirms it. The client gets 5 % back as bonuses and the next oil-change date (6 months or +8 000 km), plus ready-to-send WhatsApp text.
5. A built-in **zcash: URI checker** parses and validates any ZIP-321 link (useful for developers and for the cashier to double-check a link).

## Zcash Integration
- **ZIP-321 payment requests**: building and parsing single and multi-payment URIs (`address`, `amount`, `memo`, `label`, `message`, `paramindex`), exact amount rules (zatoshi as BigInt, max 8 decimals, ≤ 21 000 000 ZEC), base64url memos without padding, ≤ 512 bytes, memo forbidden for transparent addresses, rejection of `req-*`, duplicate params, leading-zero indices and `//`. Tested against the official ZIP-321 test vectors (`test/zip321.test.mjs`).
- **Address validation without network**: Unified (`u1` / `utest1`, bech32m checksum), Sapling (`zs` / `ztestsapling`, bech32 checksum), transparent (`t1`, `t3`, `tm`, `t2`, base58check with SHA-256). The app warns when the shop uses a transparent address.
- **Encrypted memo** links a payment to an invoice and a loyalty code, so no separate database of phone numbers is needed.

**What stays private and who can see it**
- Amount, sender, receiver and memo are inside a shielded transaction: only the client and the car service (holder of the shop's keys) can read them. Observers of the blockchain see none of it.
- The client is identified only by a random 6-character code, not by name or phone.
- The app runs fully in the browser. It sends nothing to any server and never asks for spending keys, viewing keys or seed phrases. The bonus ledger is kept in the browser's localStorage on the cashier's device.

## Installation
Requirements: Node.js 18+ (only for tests and the CLI) and any modern browser. No dependencies to install; the QR library is vendored in `vendor/`.
```bash
git clone <this repo> && cd zecbonus
```

## Running the Project
- **Web app:** serve the folder with any static server, for example `npx http-server -p 8080 .`, and open http://localhost:8080 (ES modules need http, not file://).
- **CLI:**
```bash
node cli.mjs invoice ztestsapling10yy2ex5dcqkclhc7z7yrnjq2z6feyjad56ptwlfgmy77dmaqqrl9gyhprdx59qgmsnyfska2kez 25000 250000 "Замена масла"
node cli.mjs check "zcash:...?amount=0.1&memo=..."
```
Use **testnet** (TAZ from the testnet faucet) for real trials. The default address in the app is the example testnet address from the ZIP-321 specification; replace it with your own testnet address from your wallet.

## Testing
```bash
npm test      # node --test test/*.mjs
```
Covers: ZIP-321 test vectors 1 and 2 (single Sapling payment; two payments with a unicode memo), the spec's invalid URIs, amount rules, memo limits, address checksums, and the invoice → payment → bonus flow.

## Project Limitations
- Payment confirmation is manual: the cashier sees the payment and memo in the shop's wallet and presses "payment received". Automatic detection would need a viewing key and a lightwalletd connection; we left it out on purpose so the demo never handles keys.
- The ZEC/KZT rate is entered by the shop by hand (no price oracle).
- Unified addresses are checked by HRP and bech32m checksum only; receivers inside the UA are not decoded (F4Jumble is not implemented).
- The bonus ledger is local to one browser; there is no multi-device sync yet.
- Only `zcash:` URIs with ZEC payments are supported; `req-asset` (ZSA) is rejected.

## What was built when, and use of AI
- **Before the event:** only the idea and the business context (Raim's WhatsApp loyalty program for car services). No code from it is reused.
- **During Build Weekend:** all code in this repository.
- **AI tools:** the code, tests and this README were written with major help from Claude (Anthropic), working from Raim's idea and product requirements. Raim reviewed, ran and tested the project and can explain how it works (see `docs/how-it-works-ru.md`).
- **Third-party code:** `vendor/qrcode.mjs` — qrcode-generator 2.0.4 by Kazuhiko Arase, MIT license.

## License
MIT
