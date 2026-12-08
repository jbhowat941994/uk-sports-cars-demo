// Enquiries inbox: everything from the website's forms in one place.
import { html, small, useState, useEffect, useRoute, navigate, carName, carUrl, fmtDate, todayISO, addDays, uid, toast, gbp, BUSINESS } from '../lib.js';
import { useStore, update, getState } from '../store.js';
import { OTop } from './shell.js';
import { Modal, Field } from '../public/ui.js';

export const ENQ_TYPES = { car: 'Car enquiry', viewing: 'Viewing', sell: 'Selling a car', service: 'Workshop booking', overseas: 'Overseas', wanted: 'Wanted list', general: 'General' };
const ENQ_STATUS = { new: ['New', 'gold'], replied: ['Replied', 'blue'], booked: ['Viewing booked', 'green'], done: ['Done', 'grey'] };
const FILTERS = [['all', 'All'], ['new', 'New'], ['car', 'Cars'], ['viewing', 'Viewings'], ['sell', 'Selling'], ['service', 'Workshop'], ['overseas', 'Overseas'], ['wanted', 'Wanted']];

function replyFor(e, car) {
  const first = (e.name || '').split(' ')[0] || 'there';
  if (e.type === 'sell') return `Dear ${first},\n\nThank you for telling us about your ${e.sell?.car || 'car'}. We’d be very interested to take a look. Could you give me a call on ${BUSINESS.phone} when convenient, or let me know a good time to ring you?\n\nKind regards,\nPaul\nUK Sports Cars`;
  if (e.type === 'service') return `Dear ${first},\n\nThank you for your booking request. I’ve put together a quote for the work, which you can accept online. We can take the car in on the date you asked for.\n\nKind regards,\nPaul\nUK Sports Cars`;
  if (e.type === 'wanted') return `Dear ${first},\n\nThank you, you’re on our wanted list. We’ll be in touch as soon as we find the right car.\n\nKind regards,\nPaul\nUK Sports Cars`;
  return `Dear ${first},\n\nThank you for your enquiry${car ? ` about the ${car.year || ''} ${carName(car)}` : ''}. ${car && car.status === 'for-sale' ? 'It is still available and you would be very welcome to view it.' : ''} ${e.partex ? `We’d be happy to look at your ${e.partex.car} in part-exchange.` : ''}\n\nKind regards,\nPaul\nUK Sports Cars\n${BUSINESS.phone}`;
}

function ViewingModal({ e, onClose }) {
  const [at, setAt] = useState(addDays(todayISO(), 2) + 'T11:00');
  const [kind, setKind] = useState(e.type === 'overseas' ? 'Video walk-round' : 'In person');
  const save = () => {
    update((s) => {
      s.viewings.push({ id: uid('v'), at, carId: e.carId, name: e.name, customerId: e.customerId, kind });
      const x = s.enquiries.find((y) => y.id === e.id);
      x.status = 'booked';
      x.viewing = at;
    });
    toast(`Viewing booked. It’s on the workshop board for ${fmtDate(at.slice(0, 10), { weekday: 'long', day: 'numeric', month: 'short' })}.`);
    onClose();
  };
  return html`<${Modal} title="Book a viewing" onClose=${onClose} footer=${html`<button class="btn btn-ghost" onClick=${onClose}>Cancel</button><button class="btn btn-gold" onClick=${save}>Book viewing</button>`}>
    <div class="o-form">
      <${Field} label="When"><input class="input" type="datetime-local" value=${at} onInput=${(ev) => setAt(ev.target.value)} /><//>
      <div class="chips">${['In person', 'Video walk-round'].map((k) => html`<button type="button" class="chip" aria-pressed=${kind === k} onClick=${() => setKind(k)}>${k}</button>`)}</div>
      <p class="hint">${e.name} gets a confirmation email with the time and directions.</p>
    </div>
  <//>`;
}

export function Enquiries() {
  const s = useStore();
  const { query } = useRoute();
  const [filter, setFilter] = useState('all');
  const [viewing, setViewing] = useState(false);
  const list = s.enquiries
    .filter((e) => filter === 'all' || (filter === 'new' ? e.status === 'new' : e.type === filter))
    .sort((a, b) => b.at.localeCompare(a.at));
  const selId = query.get('id') || list[0]?.id;
  const e = s.enquiries.find((x) => x.id === selId);
  const car = e && e.carId && s.cars.find((c) => c.id === e.carId);
  const cust = e && s.customers.find((c) => c.id === e.customerId);
  const [reply, setReply] = useState('');
  useEffect(() => { if (e) setReply(replyFor(e, car)); }, [selId]);
  const setStatus = (st, msg) => { update((d) => { const x = d.enquiries.find((y) => y.id === e.id); x.status = st; x.fresh = false; }); if (msg) toast(msg); };
  const assign = (who) => update((d) => { d.enquiries.find((y) => y.id === e.id).assigned = who; });
  const makeQuote = () => {
    if (e.quoteId && s.quotes.some((x) => x.id === e.quoteId)) return navigate('/office/quotes/' + e.quoteId + '/');
    if (e.type === 'service') navigate(`/office/quotes/new/?kind=workshop&customer=${e.customerId}&vehicle=${encodeURIComponent(e.service?.car || '')}&enq=${e.id}`);
    else navigate(`/office/quotes/new/?car=${e.carId || ''}&customer=${e.customerId}&enq=${e.id}`);
  };
  return html`
    <${OTop} title="Enquiries" sub="Every form on the website lands here, linked to the car and the customer" />
    <div class="chips" style="margin-bottom:12px">${FILTERS.map(([k, l]) => html`<button class="chip" aria-pressed=${filter === k} onClick=${() => setFilter(k)}>${l}<span class="c">${k === 'all' ? s.enquiries.length : k === 'new' ? s.enquiries.filter((x) => x.status === 'new').length : s.enquiries.filter((x) => x.type === k).length}</span></button>`)}</div>
    <div class="inbox">
      <div class="lst" role="list">
        ${list.length ? list.map((x) => {
          const c = x.carId && s.cars.find((y) => y.id === x.carId);
          return html`<button role="listitem" class=${'itm' + (x.status === 'new' ? ' unread' : '')} aria-current=${x.id === selId} onClick=${() => navigate('/office/enquiries/?id=' + x.id, { replace: true })}>
            <span class="r1"><b>${x.name}</b><span class="hint">${fmtDate(x.at.slice(0, 10), { day: 'numeric', month: 'short' })}</span></span>
            <span class="r1"><span style="font-size:14px;font-weight:500">${c ? carName(c) : ENQ_TYPES[x.type]}</span><span class=${'pill ' + ENQ_STATUS[x.status][1]}>${ENQ_STATUS[x.status][0]}</span></span>
            <span class="msg">${x.message}</span>
          </button>`;
        }) : html`<p class="hint" style="padding:16px">Nothing here.</p>`}
      </div>
      <div class="det">
        ${e ? html`
          <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-start">
            <div>
              <span class="pill">${ENQ_TYPES[e.type]}</span> <span class=${'pill ' + ENQ_STATUS[e.status][1]}>${ENQ_STATUS[e.status][0]}</span>
              <h2 style="margin-top:8px">${e.name}</h2>
              <div class="hint">${e.email ? html`<a class="link" href=${'mailto:' + e.email}>${e.email}</a>` : ''}${e.phone ? ' · ' + e.phone : ''}${cust?.town ? ' · ' + cust.town : ''} · ${fmtDate(e.at.slice(0, 10), { weekday: 'short', day: 'numeric', month: 'short' })} at ${e.at.slice(11, 16)}</div>
            </div>
            <label class="field" style="width:150px"><span>Looked after by</span><select class="select" value=${e.assigned || ''} onChange=${(ev) => assign(ev.target.value)}><option value="">Nobody yet</option><option>Paul</option><option>Sam</option></select></label>
          </div>
          ${car ? html`<a class="mini-car" href=${'/office/stock/' + car.id + '/'}><img src=${small(car.images[0])} alt="" /><div><b>${car.year || ''} ${carName(car)}</b><br /><span class="hint">${car.stockNo} · ${car.price ? gbp(car.price) : car.priceLabel} · ${car.status === 'for-sale' ? 'for sale' : car.status}</span></div></a>` : null}
          <div class="bubble">${e.message}</div>
          ${e.partex ? html`<div class="callout"><b>Part-exchange:</b> ${e.partex.car}${e.partex.miles ? ', ' + e.partex.miles + ' miles' : ''}</div>` : null}
          ${e.sell ? html`<div class="callout"><b>Selling:</b> ${e.sell.car}${e.sell.miles ? ', ' + e.sell.miles + ' miles' : ''} · ${e.sell.how} · ${e.sell.condition}</div>` : null}
          ${e.service ? html`<div class="callout"><b>Workshop:</b> ${e.service.car}${e.service.reg ? ' (' + e.service.reg.toUpperCase() + ')' : ''} · ${(e.service.jobs || []).join(', ')}${e.service.date ? ' · from ' + fmtDate(e.service.date) : ''}${e.service.courtesy ? ' · courtesy car' : ''}${e.service.collect ? ' · collect & deliver' : ''}</div>` : null}
          ${e.viewing ? html`<div class="callout"><b>Viewing:</b> ${fmtDate(e.viewing.slice(0, 10), { weekday: 'long', day: 'numeric', month: 'long' })} at ${e.viewing.slice(11, 16)}</div>` : null}
          ${e.photos?.length ? html`<div class="photo-grid" style="margin:12px 0">${e.photos.map((p) => html`<div class="pg"><img src=${p} alt="" /></div>`)}</div>` : null}
          <div class="btn-row" style="margin:16px 0">
            ${e.carId || e.type === 'service' ? html`<button class="btn btn-sm btn-gold" onClick=${makeQuote}>${e.quoteId ? 'Open quote' : 'Make a quote'}</button>` : null}
            ${e.carId ? html`<button class="btn btn-sm btn-green" onClick=${() => setViewing(true)}>Book a viewing</button>` : null}
            ${e.type === 'service' ? html`<a class="btn btn-sm btn-green" href=${'/office/workshop/?week='}>Workshop board</a>` : null}
            ${e.type === 'sell' ? html`<button class="btn btn-sm btn-green" onClick=${() => { navigate('/office/add/'); toast('Buying it? Add it to stock in a couple of minutes.'); }}>Bought it: add to stock</button>` : null}
            <button class="btn btn-sm btn-line" onClick=${() => setStatus('done', 'Marked as done')}>Mark as done</button>
          </div>
          <div class="o-card" style="padding:16px">
            <h2 style="font-size:18px">Reply</h2>
            <textarea class="textarea" style="min-height:180px;font-size:14.5px" value=${reply} onInput=${(ev) => setReply(ev.target.value)}></textarea>
            <div class="btn-row" style="margin-top:10px">
              <button class="btn btn-sm btn-gold" onClick=${() => setStatus('replied', `Reply sent to ${e.email || e.name} (demo: no email is actually sent)`)}>Send reply</button>
              ${e.email ? html`<a class="btn btn-sm btn-line" href=${`mailto:${e.email}?subject=${encodeURIComponent('Your enquiry' + (car ? ': ' + carName(car) : ''))}&body=${encodeURIComponent(reply)}`}>Open in my email</a>` : null}
            </div>
          </div>
          ${cust && cust.history?.length ? html`<div class="o-card" style="margin-top:14px"><h2 style="font-size:18px">${cust.name} and us <a href=${'/office/customers/?id=' + cust.id}>Customer record</a></h2><ul class="timeline">${cust.history.map((h) => html`<li>${h.text}<small>${fmtDate(h.date)}</small></li>`)}</ul></div>` : null}
        ` : html`<p class="hint">Choose an enquiry.</p>`}
      </div>
    </div>
    ${viewing && e ? html`<${ViewingModal} e=${e} onClose=${() => setViewing(false)} />` : null}`;
}
