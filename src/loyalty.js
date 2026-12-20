// ZecBonus — loyalty logic for a car service (СТО).
// The client is known only by a random loyalty code; no phone or name is stored.
import { buildURI, parseAmount, formatAmount } from './zcash.js';

export const BONUS_PERCENT = 5;          // 5 % of the bill back as bonuses
export const OIL_KM = 8000;              // next oil change interval
export const OIL_MONTHS = 6;

export function newCode(rnd = Math.random) {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = '';
  for (let i = 0; i < 6; i++) s += A[Math.floor(rnd() * A.length)]; return s;
}

/** Create an invoice and its ZIP-321 payment request. rateKztPerZec = tenge per 1 ZEC, set by the shop. */
export function makeInvoice({ shopAddress, shopName, clientCode, service, priceKzt, rateKztPerZec, mileageKm, date = new Date(), id }) {
  if (!(priceKzt > 0) || !(rateKztPerZec > 0)) throw new Error('цена и курс должны быть больше нуля');
  const zec = (priceKzt / rateKztPerZec).toFixed(8);
  const amount = parseAmount(zec.replace(/\.?0+$/, '') || '0');
  const invoiceId = id || 'INV-' + date.toISOString().slice(2, 10).replace(/-/g, '') + '-' + Math.floor(Math.random() * 9000 + 1000);
  const memo = `ZecBonus|${invoiceId}|${clientCode}|${service}|${priceKzt} KZT`;
  const uri = buildURI([{ address: shopAddress, amount, memo, label: shopName, message: `${service} — бонусы ZecBonus` }]);
  return { invoiceId, clientCode, service, priceKzt, mileageKm, amount, amountZec: formatAmount(amount), memo, uri, date: date.toISOString(), status: 'ожидает оплаты' };
}

export function bonusFor(priceKzt) { return Math.round(priceKzt * BONUS_PERCENT / 100); }

export function nextOilChange(date, mileageKm) {
  const d = new Date(date); d.setMonth(d.getMonth() + OIL_MONTHS);
  return { date: d.toISOString().slice(0, 10), km: (mileageKm || 0) + OIL_KM };
}

/** Ledger: {clients: {code: {bonus, visits, next}}, invoices: []} */
export function confirmPayment(ledger, invoice) {
  if (invoice.status === 'оплачен') throw new Error('счёт уже оплачен');
  invoice.status = 'оплачен';
  const c = ledger.clients[invoice.clientCode] ||= { bonus: 0, visits: 0, next: null };
  const add = bonusFor(invoice.priceKzt);
  c.bonus += add; c.visits += 1; c.next = nextOilChange(invoice.date, invoice.mileageKm);
  return { added: add, client: c };
}

export function whatsappText(shopName, invoice, client) {
  return `${shopName}: оплата ${invoice.amountZec} ZEC получена (счёт ${invoice.invoiceId}). ` +
    `Начислено ${bonusFor(invoice.priceKzt)} бонусов, баланс ${client.bonus}. ` +
    `Следующая замена масла: ${client.next.date} или ${client.next.km} км.`;
}
