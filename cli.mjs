#!/usr/bin/env node
// ZecBonus CLI: create a ZIP-321 invoice for a car service, or check a zcash: URI.
//   node cli.mjs invoice <shop-address> <price-kzt> <rate-kzt-per-zec> [service] [client-code]
//   node cli.mjs check "<zcash: uri>"
import qrcode from './vendor/qrcode.mjs';
import { parseURI, formatAmount } from './src/zcash.js';
import { makeInvoice, newCode } from './src/loyalty.js';

function qrTerminal(text) {
  const q = qrcode(0, 'L'); q.addData(text, 'Byte'); q.make(); const n = q.getModuleCount(); let out = '';
  const dark = (r, c) => r >= 0 && c >= 0 && r < n && c < n && q.isDark(r, c);
  for (let r = -1; r < n + 1; r += 2) { let line = '';
    for (let c = -1; c < n + 1; c++) { const a = dark(r, c), b = dark(r + 1, c); line += a && b ? ' ' : a ? '▄' : b ? '▀' : '█'; }
    out += line + '\n'; }
  return out;
}

const [cmd, ...args] = process.argv.slice(2);
try {
  if (cmd === 'invoice') {
    const [addr, price, rate, service = 'Замена масла', code = newCode()] = args;
    const inv = makeInvoice({ shopAddress: addr, shopName: 'СТО Демо', clientCode: code, service, priceKzt: +price, rateKztPerZec: +rate, mileageKm: 0 });
    console.log(`Счёт ${inv.invoiceId}: ${inv.priceKzt} ₸ = ${inv.amountZec} ZEC, клиент ${inv.clientCode}`);
    console.log(`memo: ${inv.memo}\n\n${inv.uri}\n`); console.log(qrTerminal(inv.uri));
  } else if (cmd === 'check') {
    for (const p of parseURI(args[0])) console.log(`✓ ${p.addressInfo.kind} (${p.addressInfo.network}) ${p.amount != null ? formatAmount(p.amount) + ' ZEC' : ''}${p.memo ? ' memo: ' + p.memo : ''}`);
  } else { console.log('usage: node cli.mjs invoice <addr> <price-kzt> <rate> [service] [code] | node cli.mjs check "<uri>"'); }
} catch (e) { console.error('✗ ' + e.message); process.exit(1); }
