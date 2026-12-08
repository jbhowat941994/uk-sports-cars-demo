// The branded quote document, shared by the quote builder and the customer's quote page.
import { html, gbp, fmtDate, carName, BUSINESS } from '../lib.js';
import { getState } from '../store.js';

export const LINE_TYPES = { labour: 'Labour', parts: 'Parts', sublet: 'Sublet', materials: 'Materials' };

export function lineAmount(l, settings) {
  const unit = l.type === 'labour' ? (l.price ?? settings.labourRate) : Number(l.price) || 0;
  return (Number(l.qty) || 0) * unit;
}

export function quoteTotals(q, settings = getState().settings) {
  if (q.kind === 'sale') {
    const car = getState().cars.find((c) => c.id === q.carId);
    const price = (q.priceOverride ?? car?.price) || 0;
    const extras = (q.extras || []).reduce((a, x) => a + (Number(x.price) || 0), 0);
    const delivery = Number(q.delivery?.cost) || 0;
    const px = Number(q.partex?.allowance) || 0;
    const total = price + extras + delivery - px;
    return { price, extras, delivery, px, total, deposit: Number(q.deposit) || 0, balance: total - (Number(q.deposit) || 0), totalText: gbp(total) };
  }
  const by = { labour: 0, parts: 0, sublet: 0, materials: 0 };
  (q.lines || []).forEach((l) => (by[l.type] = (by[l.type] || 0) + lineAmount(l, settings)));
  const sub = Object.values(by).reduce((a, b) => a + b, 0);
  const vat = q.vat ? sub * (settings.vatRate / 100) : 0;
  const hours = (q.lines || []).filter((l) => l.type === 'labour').reduce((a, l) => a + (Number(l.qty) || 0), 0);
  return { by, sub, vat, total: sub + vat, hours, totalText: gbp(sub + vat, 2) };
}

export function QuoteDoc({ q }) {
  const s = getState();
  const cust = s.customers.find((c) => c.id === q.customerId) || { name: q.customerName || 'Customer', town: '', email: '' };
  const t = quoteTotals(q, s.settings);
  const car = q.kind === 'sale' ? s.cars.find((c) => c.id === q.carId) : null;
  return html`<div class="qdoc">
    <div class="qh">
      <div>
        <div class="wm">UK<i>●</i>SPORTS<i>●</i>CARS</div>
        <small>${BUSINESS.address.join(', ')}<br />${BUSINESS.phone} · ${BUSINESS.email}</small>
      </div>
      <div class="qno">
        <b>${q.kind === 'sale' ? 'Sale quote' : 'Workshop quote'}</b>
        ${q.no}<br />${fmtDate(q.date, { day: 'numeric', month: 'long', year: 'numeric' })}
      </div>
    </div>
    <div class="to">
      <div><b>For</b>${cust.name}${cust.town ? html`<br />${cust.town}` : null}${cust.email ? html`<br />${cust.email}` : null}</div>
      <div><b>Vehicle</b>${q.kind === 'sale' ? (car ? `${car.year || ''} ${carName(car)}` : 'Choose a car') : q.vehicle || '—'}${q.reg ? html`<br />${q.reg.toUpperCase()}` : null}${car ? html`<br />Stock no. ${car.stockNo}` : null}</div>
    </div>
    ${q.kind === 'sale'
      ? html`<table>
          <thead><tr><th>Item</th><th class="num">Amount</th></tr></thead>
          <tbody>
            <tr><td>${car ? car.title : 'Vehicle'}</td><td class="num">${gbp(t.price)}</td></tr>
            ${(q.extras || []).filter((x) => x.desc).map((x) => html`<tr><td>${x.desc}</td><td class="num">${Number(x.price) ? gbp(x.price) : 'Included'}</td></tr>`)}
            <tr><td>${q.delivery?.mode === 'collect' ? 'Collection from Wingham' : q.delivery?.mode === 'uk' ? 'Delivery in the UK' + (q.delivery.dest ? ' to ' + q.delivery.dest : '') : 'Enclosed shipping to ' + (q.delivery?.dest || 'destination')}</td><td class="num">${t.delivery ? gbp(t.delivery) : 'Included'}</td></tr>
            ${q.partex && q.partex.car ? html`<tr><td>Part-exchange allowance: ${q.partex.car}</td><td class="num">−${gbp(t.px)}</td></tr>` : null}
          </tbody>
        </table>
        <div class="tot">
          <div class="grand"><span>Total to pay</span><span>${gbp(t.total)}</span></div>
          <div><span>Deposit to reserve</span><span>${gbp(t.deposit)}</span></div>
          <div><span>Balance on collection or delivery</span><span>${gbp(t.balance)}</span></div>
        </div>`
      : html`<table>
          <thead><tr><th>Work</th><th>Type</th><th class="num">Qty / hrs</th><th class="num">Amount</th></tr></thead>
          <tbody>${(q.lines || []).filter((l) => l.desc).map((l) => html`<tr><td>${l.desc}</td><td>${LINE_TYPES[l.type]}</td><td class="num">${l.qty}</td><td class="num">${gbp(lineAmount(l, s.settings), 2)}</td></tr>`)}</tbody>
        </table>
        <div class="tot">
          <div><span>Subtotal</span><span>${gbp(t.sub, 2)}</span></div>
          ${q.vat ? html`<div><span>VAT at ${s.settings.vatRate}%</span><span>${gbp(t.vat, 2)}</span></div>` : null}
          <div class="grand"><span>Total</span><span>${gbp(t.total, 2)}</span></div>
        </div>`}
    ${q.notes ? html`<p style="margin-top:16px">${q.notes}</p>` : null}
    <div class="terms">${q.kind === 'sale'
      ? 'Quote valid for 14 days and subject to the car remaining unsold. The deposit reserves the car for you while we complete its preparation.'
      : `Labour at ${gbp(s.settings.labourRate)} an hour. Quote valid for 30 days. We’ll always ask before doing any work that isn’t on this quote.`}</div>
  </div>`;
}
