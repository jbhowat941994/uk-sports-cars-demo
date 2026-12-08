// Quote builder: workshop quotes (labour, parts, VAT) and sale quotes (car, part-exchange, delivery, deposit).
import { html, useState, useEffect, useRoute, navigate, gbp, carName, fmtDate, todayISO, uid, toast } from '../lib.js';
import { useStore, update, getState } from '../store.js';
import { OTop } from './shell.js';
import { Field, Switch } from '../public/ui.js';
import { QuoteDoc, quoteTotals, LINE_TYPES, lineAmount } from './quotedoc.js';
import { NewJob } from './workshop.js';

const Q_STATUS = { draft: ['Draft', 'grey'], sent: ['Sent', 'blue'], accepted: ['Accepted', 'green'], declined: ['Declined', 'red'] };
const PRESETS = [
  ['Annual service', [{ desc: 'Annual service: oil, filters, plugs, checks', type: 'labour', qty: 3 }, { desc: 'Service parts', type: 'parts', qty: 1, price: 85 }]],
  ['MOT', [{ desc: 'MOT test', type: 'sublet', qty: 1, price: 54.85 }]],
  ['Cam belt & water pump', [{ desc: 'Replace cam belt, tensioner and water pump', type: 'labour', qty: 5 }, { desc: 'Cam belt kit and water pump', type: 'parts', qty: 1, price: 185 }]],
  ['Respray, one panel', [{ desc: 'Prepare and paint one panel', type: 'labour', qty: 6 }, { desc: 'Paint and materials', type: 'materials', qty: 1, price: 120 }]],
  ['Diagnosis', [{ desc: 'Diagnose fault and report', type: 'labour', qty: 1 }]],
  ['Pre-purchase inspection', [{ desc: 'Pre-purchase inspection with written report', type: 'labour', qty: 2 }]],
];

const forLabel = (q, s) => {
  if (q.kind === 'sale') {
    const c = s.cars.find((x) => x.id === q.carId);
    return c ? `${c.year || ''} ${carName(c)}` : 'Car not chosen';
  }
  return q.vehicle || '—';
};

export function QuoteList() {
  const s = useStore();
  const [tab, setTab] = useState('all');
  const rows = s.quotes.filter((q) => tab === 'all' || q.status === tab).sort((a, b) => b.no.localeCompare(a.no));
  const val = (st) => s.quotes.filter((q) => q.status === st).reduce((a, q) => a + quoteTotals(q, s.settings).total, 0);
  return html`
    <${OTop} title="Quotes" sub=${`${gbp(val('sent'))} out with customers · ${gbp(val('accepted'))} accepted`}>
      <a class="btn btn-sm btn-green" href="/office/quotes/new/?kind=workshop">+ Workshop quote</a>
      <a class="btn btn-sm btn-gold" href="/office/quotes/new/?kind=sale">+ Sale quote</a>
    <//>
    <div class="tabs" role="tablist">${[['all', 'All'], ...Object.entries(Q_STATUS).map(([k, [l]]) => [k, l])].map(([k, l]) => html`<button role="tab" aria-selected=${tab === k} onClick=${() => setTab(k)}>${l}<span class="c">${k === 'all' ? s.quotes.length : s.quotes.filter((q) => q.status === k).length}</span></button>`)}</div>
    <div class="tbl-wrap">
      <table class="t">
        <thead><tr><th>Quote</th><th>Customer</th><th>For</th><th>Type</th><th>Date</th><th class="num">Total</th><th>Status</th></tr></thead>
        <tbody>${rows.map((q) => html`<tr class="click" onClick=${() => navigate('/office/quotes/' + q.id + '/')}>
          <td><b>${q.no}</b></td>
          <td>${(s.customers.find((c) => c.id === q.customerId) || {}).name || '—'}</td>
          <td>${forLabel(q, s)}</td>
          <td>${q.kind === 'sale' ? 'Car sale' : 'Workshop'}</td>
          <td>${fmtDate(q.date)}</td>
          <td class="num">${quoteTotals(q, s.settings).totalText}</td>
          <td><span class=${'pill ' + Q_STATUS[q.status][1]}>${Q_STATUS[q.status][0]}</span>${q.acceptedOnline ? html` <span class="pill green">online</span>` : null}</td>
        </tr>`)}</tbody>
      </table>
    </div>
    <p class="hint" style="margin-top:10px">Customers and figures are made up for the demo. Labour rate and VAT are set in Settings.</p>`;
}

function newQuote(query) {
  const s = getState();
  const id = uid('q');
  const no = 'Q-' + s.settings.nextQuote;
  const enq = query.get('enq') && s.enquiries.find((e) => e.id === query.get('enq'));
  const carId = query.get('car') || null;
  const kind = query.get('kind') || (carId ? 'sale' : 'workshop');
  const customerId = query.get('customer') || (enq && enq.customerId) || s.customers[0].id;
  let q;
  if (kind === 'sale') {
    q = { id, no, kind, status: 'draft', date: todayISO(), customerId, carId: carId || s.cars.find((c) => c.status === 'for-sale')?.id, vat: false,
      partex: enq?.partex ? { car: [enq.partex.car, enq.partex.miles && enq.partex.miles + ' miles'].filter(Boolean).join(', '), allowance: 0 } : null,
      delivery: enq?.type === 'overseas' ? { mode: 'overseas', cost: 1450, dest: enq.country || '' } : { mode: 'collect', cost: 0, dest: '' },
      extras: [{ id: uid('x'), desc: 'Fresh service and MOT before handover', price: 0 }], deposit: s.settings.deposit, notes: '' };
  } else {
    const jobs = enq?.service?.jobs || [];
    const lines = jobs.flatMap((j) => (PRESETS.find(([n]) => n === j) || [null, [{ desc: j, type: 'labour', qty: 1 }]])[1]).map((l) => ({ id: uid('l'), price: null, ...l }));
    q = { id, no, kind: 'workshop', status: 'draft', date: todayISO(), customerId, vehicle: query.get('vehicle') || enq?.service?.car || '', reg: enq?.service?.reg || '', vat: true,
      lines: lines.length ? lines : [{ id: uid('l'), desc: '', type: 'labour', qty: 1, price: null }], notes: '' };
  }
  update((st) => {
    st.quotes.push(q);
    st.settings.nextQuote += 1;
    if (enq) st.enquiries.find((e) => e.id === enq.id).quoteId = id;
  });
  return id;
}

function WorkshopEditor({ q, set }) {
  const s = useStore();
  const rate = s.settings.labourRate;
  const setLine = (i, k, v) => set((x) => (x.lines[i][k] = v));
  const t = quoteTotals(q, s.settings);
  return html`<div class="o-grid">
    <div class="o-card o-form">
      <div class="three">
        <${Field} label="Customer"><select class="select" value=${q.customerId} onChange=${(e) => set((x) => (x.customerId = e.target.value))}>${s.customers.map((c) => html`<option value=${c.id}>${c.name}</option>`)}</select><//>
        <${Field} label="Vehicle"><input class="input" value=${q.vehicle} onInput=${(e) => set((x) => (x.vehicle = e.target.value))} placeholder="e.g. 1972 Lotus Elan Sprint" /><//>
        <${Field} label="Registration"><input class="input" style="text-transform:uppercase" value=${q.reg || ''} onInput=${(e) => set((x) => (x.reg = e.target.value))} /><//>
      </div>
    </div>
    <div class="o-card o-form">
      <h2>Work and parts <span class="hint" style="font-family:var(--body);text-transform:none;letter-spacing:0;font-weight:400">Labour at ${gbp(rate)}/hr</span></h2>
      <div class="presets">${PRESETS.map(([name, lines]) => html`<button class="chip" onClick=${() => set((x) => { x.lines = [...x.lines.filter((l) => l.desc), ...lines.map((l) => ({ id: uid('l'), price: null, ...l }))]; })}>+ ${name}</button>`)}</div>
      <div class="qline head"><span>Description</span><span>Type</span><span>Qty / hrs</span><span>Unit £</span><span></span></div>
      ${q.lines.map((l, i) => html`<div class="qline">
        <input class="input" aria-label="Description" value=${l.desc} onInput=${(e) => setLine(i, 'desc', e.target.value)} placeholder="Describe the work or part" />
        <select class="select" aria-label="Type" value=${l.type} onChange=${(e) => setLine(i, 'type', e.target.value)}>${Object.entries(LINE_TYPES).map(([k, v]) => html`<option value=${k}>${v}</option>`)}</select>
        <input class="input" aria-label="Quantity or hours" type="number" step="0.5" min="0" value=${l.qty} onInput=${(e) => setLine(i, 'qty', e.target.value)} />
        <input class="input" aria-label="Unit price" inputmode="decimal" value=${l.price ?? ''} placeholder=${l.type === 'labour' ? String(rate) : '0'} onInput=${(e) => setLine(i, 'price', e.target.value === '' ? null : Number(e.target.value))} />
        <button class="x" aria-label="Remove line" onClick=${() => set((x) => x.lines.splice(i, 1))}>×</button>
      </div>`)}
      <div><button class="btn btn-sm btn-line" onClick=${() => set((x) => x.lines.push({ id: uid('l'), desc: '', type: 'parts', qty: 1, price: 0 }))}>+ Add a line</button></div>
      <div class="toggle"><span><b>Add VAT</b> at ${s.settings.vatRate}%</span><${Switch} label="Add VAT" checked=${q.vat} onChange=${(v) => set((x) => (x.vat = v))} /></div>
      <div style="display:flex;gap:20px;flex-wrap:wrap" class="hint">
        <span>Labour ${gbp(t.by.labour, 2)} (${t.hours} hrs)</span><span>Parts ${gbp(t.by.parts, 2)}</span><span>Sublet ${gbp(t.by.sublet, 2)}</span><span>Materials ${gbp(t.by.materials, 2)}</span>
      </div>
      <${Field} label="Notes for the customer"><textarea class="textarea" style="min-height:70px" value=${q.notes} onInput=${(e) => set((x) => (x.notes = e.target.value))}></textarea><//>
    </div>
  </div>`;
}

function SaleEditor({ q, set }) {
  const s = useStore();
  const cars = s.cars.filter((c) => c.status !== 'sold' || c.id === q.carId);
  const car = s.cars.find((c) => c.id === q.carId);
  const DEFAULT_COST = { collect: 0, uk: 350, overseas: 1450 };
  return html`<div class="o-grid">
    <div class="o-card o-form">
      <div class="two">
        <${Field} label="Customer"><select class="select" value=${q.customerId} onChange=${(e) => set((x) => (x.customerId = e.target.value))}>${s.customers.map((c) => html`<option value=${c.id}>${c.name}</option>`)}</select><//>
        <${Field} label="Car"><select class="select" value=${q.carId} onChange=${(e) => set((x) => { x.carId = e.target.value; x.priceOverride = null; })}>${cars.map((c) => html`<option value=${c.id}>${c.year || ''} ${carName(c)} · ${c.price ? gbp(c.price) : c.priceLabel}</option>`)}</select><//>
      </div>
      ${car ? html`<div class="mini-car" style="margin:0"><img src=${car.images[0]} alt="" /><div><b>${car.title}</b><br /><span class="hint">${car.stockNo}</span></div></div>` : null}
      <${Field} label="Agreed price" hint=${car?.price ? 'Asking ' + gbp(car.price) : ''}><input class="input" inputmode="numeric" value=${q.priceOverride ?? car?.price ?? ''} onInput=${(e) => set((x) => (x.priceOverride = e.target.value === '' ? null : Number(String(e.target.value).replace(/[£,]/g, ''))))} /><//>
    </div>
    <div class="o-card o-form">
      <h2>Part-exchange</h2>
      ${q.partex
        ? html`<div class="qline" style="grid-template-columns:1fr 140px 30px">
            <input class="input" aria-label="Part-exchange car" value=${q.partex.car} onInput=${(e) => set((x) => (x.partex.car = e.target.value))} placeholder="Car and mileage" />
            <input class="input" aria-label="Allowance" inputmode="numeric" value=${q.partex.allowance} onInput=${(e) => set((x) => (x.partex.allowance = Number(String(e.target.value).replace(/[£,]/g, '')) || 0))} placeholder="Allowance £" />
            <button class="x" aria-label="Remove part-exchange" onClick=${() => set((x) => (x.partex = null))}>×</button>
          </div>`
        : html`<div><button class="btn btn-sm btn-line" onClick=${() => set((x) => (x.partex = { car: '', allowance: 0 }))}>+ Add a part-exchange</button></div>`}
      <h2 style="margin-top:6px">Delivery</h2>
      <div class="chips">${[['collect', 'Collection'], ['uk', 'UK delivery'], ['overseas', 'Overseas shipping']].map(([k, l]) => html`<button class="chip" aria-pressed=${q.delivery.mode === k} onClick=${() => set((x) => { x.delivery.mode = k; x.delivery.cost = DEFAULT_COST[k]; })}>${l}</button>`)}</div>
      ${q.delivery.mode !== 'collect' ? html`<div class="two">
        <${Field} label="To"><input class="input" value=${q.delivery.dest} onInput=${(e) => set((x) => (x.delivery.dest = e.target.value))} placeholder=${q.delivery.mode === 'uk' ? 'Town' : 'City, country'} /><//>
        <${Field} label="Cost"><input class="input" inputmode="numeric" value=${q.delivery.cost} onInput=${(e) => set((x) => (x.delivery.cost = Number(e.target.value) || 0))} /><//>
      </div>` : null}
      <h2 style="margin-top:6px">Extras</h2>
      ${(q.extras || []).map((x2, i) => html`<div class="qline" style="grid-template-columns:1fr 120px 30px">
        <input class="input" aria-label="Extra" value=${x2.desc} onInput=${(e) => set((x) => (x.extras[i].desc = e.target.value))} />
        <input class="input" aria-label="Price" inputmode="numeric" value=${x2.price} onInput=${(e) => set((x) => (x.extras[i].price = Number(e.target.value) || 0))} placeholder="0 = included" />
        <button class="x" aria-label="Remove extra" onClick=${() => set((x) => x.extras.splice(i, 1))}>×</button>
      </div>`)}
      <div><button class="btn btn-sm btn-line" onClick=${() => set((x) => (x.extras = [...(x.extras || []), { id: uid('x'), desc: '', price: 0 }]))}>+ Add an extra</button></div>
      <div class="two">
        <${Field} label="Deposit to reserve"><input class="input" inputmode="numeric" value=${q.deposit} onInput=${(e) => set((x) => (x.deposit = Number(e.target.value) || 0))} /><//>
      </div>
      <${Field} label="Notes for the customer"><textarea class="textarea" style="min-height:70px" value=${q.notes} onInput=${(e) => set((x) => (x.notes = e.target.value))}></textarea><//>
    </div>
  </div>`;
}

export function QuoteBuilder({ id }) {
  const s = useStore();
  const { query } = useRoute();
  const [booking, setBooking] = useState(null);
  useEffect(() => {
    if (id === 'new') navigate('/office/quotes/' + newQuote(query) + '/', { replace: true });
  }, [id]);
  const q = s.quotes.find((x) => x.id === id);
  if (id === 'new') return html`<p class="hint">Starting a new quote…</p>`;
  if (!q) return html`<p>Quote not found. <a class="link" href="/office/quotes/">All quotes</a></p>`;
  const set = (fn) => update((st) => fn(st.quotes.find((x) => x.id === q.id), st));
  const cust = s.customers.find((c) => c.id === q.customerId) || {};
  const t = quoteTotals(q, s.settings);
  const accept = () => {
    set((x, st) => {
      x.status = 'accepted';
      x.acceptedAt = todayISO();
      if (x.kind === 'sale') {
        const c = st.cars.find((y) => y.id === x.carId);
        if (c && c.status === 'for-sale') { c.status = 'reserved'; c.log = [...(c.log || []), { date: todayISO(), text: `Reserved for ${cust.name} (${x.no})` }]; }
      }
    });
    toast(q.kind === 'sale' ? 'Accepted. The car is now marked Reserved on the website.' : 'Accepted. Book the work into the workshop next.');
  };
  const bookIn = () => {
    if (q.kind === 'sale') setBooking({ carId: q.carId, type: 'prep', bay: 'prep', title: 'Handover preparation', days: 1, hours: 4, quoteId: q.id });
    else setBooking({ vehicle: q.vehicle, customerId: q.customerId, type: t.hours > 16 ? 'restoration' : 'service', bay: t.hours > 16 ? 'ramp2' : 'ramp1', title: q.lines[0]?.desc?.split(':')[0] || 'Workshop job', days: Math.max(1, Math.ceil(t.hours / 7)), hours: t.hours, quoteId: q.id });
  };
  return html`
    <div class="hint no-print" style="margin-bottom:8px"><a class="link" href="/office/quotes/">← Quotes</a></div>
    <div class="no-print">
      <${OTop} title=${q.no} sub=${html`${q.kind === 'sale' ? 'Car sale' : 'Workshop'} · ${cust.name || ''} · <span class=${'pill ' + Q_STATUS[q.status][1]}>${Q_STATUS[q.status][0]}</span> · <b>${t.totalText}</b>`}>
        <button class="btn btn-sm btn-line" onClick=${() => window.print()}>Print or save PDF</button>
        <a class="btn btn-sm btn-line" href=${'/quote/' + q.id + '/'} target="_blank">Customer’s view ↗</a>
        ${q.status === 'draft' ? html`<button class="btn btn-sm btn-gold" onClick=${() => { set((x) => (x.status = 'sent')); toast(`Sent to ${cust.email || cust.name}, with a link to accept online (demo: no email is sent)`); }}>Send to customer</button>` : null}
        ${q.status === 'sent' ? html`<button class="btn btn-sm btn-green" onClick=${accept}>Mark accepted</button><button class="btn btn-sm btn-ghost" onClick=${() => set((x) => (x.status = 'declined'))}>Declined</button>` : null}
        ${q.status === 'accepted' ? html`<button class="btn btn-sm btn-gold" onClick=${bookIn}>${q.kind === 'sale' ? 'Book handover prep' : 'Book it into the workshop'}</button>` : null}
      <//>
    </div>
    ${q.status === 'accepted' && q.jobIds?.length ? html`<div class="callout no-print" style="margin-bottom:14px">Booked in: ${q.jobIds.map((jid) => { const j = s.jobs.find((y) => y.id === jid); return j ? html`<a class="link" href=${'/office/workshop/?job=' + j.id}>${j.title}, ${fmtDate(j.start, { weekday: 'short', day: 'numeric', month: 'short' })}</a> ` : null; })}</div>` : null}
    <div class="editor">
      <div class="no-print">${q.kind === 'sale' ? html`<${SaleEditor} q=${q} set=${set} />` : html`<${WorkshopEditor} q=${q} set=${set} />`}</div>
      <div class="sticky"><p class="hint no-print" style="margin:0 0 8px">What the customer sees</p><${QuoteDoc} q=${q} /></div>
    </div>
    ${booking ? html`<${NewJob} init=${booking} onClose=${(jid) => { setBooking(null); if (jid) navigate('/office/workshop/?job=' + jid); }} />` : null}`;
}
