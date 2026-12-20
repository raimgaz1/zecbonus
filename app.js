import qrcode from './vendor/qrcode.mjs';
import { checkAddress, parseURI, formatAmount } from './src/zcash.js';
import { makeInvoice, confirmPayment, newCode, whatsappText } from './src/loyalty.js';

// Example testnet Sapling address from the ZIP-321 specification. Replace with your own testnet address.
const EXAMPLE_ADDR = 'ztestsapling10yy2ex5dcqkclhc7z7yrnjq2z6feyjad56ptwlfgmy77dmaqqrl9gyhprdx59qgmsnyfska2kez';
const $ = id => document.getElementById(id);
const KEY = 'zecbonus-ledger-v1';
let ledger = JSON.parse(localStorage.getItem(KEY) || '{"clients":{},"invoices":[]}');
let current = null;
const save = () => localStorage.setItem(KEY, JSON.stringify(ledger, (k, v) => typeof v === 'bigint' ? v.toString() : v));

$('shopAddr').value = localStorage.getItem('zecbonus-addr') || EXAMPLE_ADDR;
$('client').value = newCode();

function showAddr() {
  const c = checkAddress($('shopAddr').value), el = $('addrInfo');
  if (c.valid) { el.className = 'hint ' + (c.shielded ? 'good' : 'bad');
    el.textContent = `✓ ${c.kind}, ${c.network}` + (c.shielded ? ', защищённый адрес' : ' — прозрачный адрес не скрывает данные, memo недоступно');
    $('net').textContent = c.network; localStorage.setItem('zecbonus-addr', $('shopAddr').value.trim()); }
  else { el.className = 'hint bad'; el.textContent = '✗ ' + c.reason; }
}
$('shopAddr').addEventListener('input', showAddr); showAddr();
$('genCode').onclick = () => { $('client').value = newCode(); };

function renderQR(text) {
  const q = qrcode(0, 'M'); q.addData(text, 'Byte'); q.make();
  $('qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
}

$('create').onclick = () => {
  $('err').textContent = '';
  try {
    current = makeInvoice({ shopAddress: $('shopAddr').value.trim(), shopName: $('shopName').value, clientCode: $('client').value.trim().toUpperCase(),
      service: $('service').value, priceKzt: +$('price').value, rateKztPerZec: +$('rate').value, mileageKm: +$('mileage').value });
  } catch (e) { $('err').textContent = e.message; return; }
  renderQR(current.uri);
  $('zec').textContent = current.amountZec; $('kzt').textContent = `${current.priceKzt.toLocaleString('ru')} ₸ по курсу ${(+$('rate').value).toLocaleString('ru')} ₸/ZEC`;
  $('invId').textContent = current.invoiceId; $('memo').textContent = current.memo; $('uri').value = current.uri;
  $('status').textContent = '⏳ Ожидает оплаты'; $('status').style.color = 'var(--acc)';
  $('result').classList.add('hidden'); $('paid').disabled = false; $('invoice').classList.remove('hidden');
  $('invoice').scrollIntoView({ behavior: 'smooth' });
};
$('copy').onclick = () => navigator.clipboard?.writeText(current.uri);
$('paid').onclick = () => {
  try {
    const r = confirmPayment(ledger, current); ledger.invoices.push(current); save();
    $('status').textContent = '✓ Оплачен'; $('status').style.color = 'var(--ok)'; $('paid').disabled = true;
    $('result').innerHTML = `Начислено <b>${r.added}</b> бонусов. Баланс клиента ${current.clientCode}: <b>${r.client.bonus}</b>.<br>` +
      `Сообщение клиенту в WhatsApp:<br><i>${whatsappText($('shopName').value, current, r.client)}</i>`;
    $('result').classList.remove('hidden'); renderClients();
  } catch (e) { $('err').textContent = e.message; }
};

function renderClients() {
  $('tbody').innerHTML = Object.entries(ledger.clients).map(([k, c]) =>
    `<tr><td>${k}</td><td>${c.bonus}</td><td>${c.visits}</td><td>${c.next ? `${c.next.date} или ${c.next.km.toLocaleString('ru')} км` : '—'}</td></tr>`).join('')
    || '<tr><td colspan="4" class="muted">Пока нет оплат</td></tr>';
}
renderClients();
$('reset').onclick = () => { ledger = { clients: {}, invoices: [] }; save(); renderClients(); };

$('check').onclick = () => {
  try {
    const ps = parseURI($('checkIn').value.trim());
    $('checkOut').textContent = ps.map((p, i) => `Платёж ${i + 1}${p.index ? ' (индекс .' + p.index + ')' : ''}\n  адрес: ${p.address}\n  тип: ${p.addressInfo.kind}, ${p.addressInfo.network}` +
      (p.amount != null ? `\n  сумма: ${formatAmount(p.amount)} ZEC` : '') + (p.memo != null ? `\n  memo: ${p.memo}` : '') +
      (p.label ? `\n  label: ${p.label}` : '') + (p.message ? `\n  message: ${p.message}` : '')).join('\n\n');
  } catch (e) { $('checkOut').textContent = '✗ Ссылка не по ZIP-321: ' + e.message; }
};
