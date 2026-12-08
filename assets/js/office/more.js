// Customers, Stories and Settings.
import { html, useState, useRoute, navigate, carName, fmtDate, todayISO, uid, toast, shrinkImage, gbp } from '../lib.js';
import { useStore, update } from '../store.js';
import { OTop } from './shell.js';
import { Field, Switch, Modal } from '../public/ui.js';
import { quoteTotals } from './quotedoc.js';

export function Customers() {
  const s = useStore();
  const { query } = useRoute();
  const [q, setQ] = useState('');
  const sel = s.customers.find((c) => c.id === query.get('id'));
  const rows = s.customers.filter((c) => !q || (c.name + c.town + c.email + c.tags.join(' ')).toLowerCase().includes(q.toLowerCase()));
  const bought = (c) => c.history.filter((h) => /^Bought/.test(h.text)).length;
  return html`
    <${OTop} title="Customers" sub="Everyone who has bought, sold, enquired or had work done, with their whole history">
      <input class="input" style="width:240px" type="search" placeholder="Search customers" aria-label="Search customers" value=${q} onInput=${(e) => setQ(e.target.value)} />
    <//>
    <div class="editor">
      <div class="tbl-wrap">
        <table class="t">
          <thead><tr><th>Name</th><th>Where</th><th class="num">Cars bought</th><th>Tags</th><th class="num">Enquiries</th></tr></thead>
          <tbody>${rows.map((c) => html`<tr class="click" onClick=${() => navigate('/office/customers/?id=' + c.id, { replace: true })} style=${sel?.id === c.id ? 'background:#f7f2e3' : ''}>
            <td><b>${c.name}</b><br /><span class="hint">${c.email}</span></td>
            <td>${c.town}</td>
            <td class="num">${bought(c) || '—'}</td>
            <td>${c.tags.map((t) => html`<span class=${'pill ' + (t === 'Repeat buyer' ? 'gold' : t === 'Overseas' ? 'blue' : '')} style="margin:1px">${t}</span>`)}</td>
            <td class="num">${s.enquiries.filter((e) => e.customerId === c.id).length}</td>
          </tr>`)}</tbody>
        </table>
      </div>
      <div class="sticky o-card">
        ${sel ? html`
          <h2>${sel.name}</h2>
          <p class="hint" style="margin-top:-8px">${sel.town} · ${sel.email} · ${sel.phone}</p>
          <ul class="timeline">
            ${[
              ...sel.history.map((h) => ({ date: h.date, text: h.text })),
              ...s.enquiries.filter((e) => e.customerId === sel.id).map((e) => { const c = s.cars.find((x) => x.id === e.carId); return { date: e.at.slice(0, 10), text: `Enquiry${c ? ' about the ' + carName(c) : ''}`, href: '/office/enquiries/?id=' + e.id }; }),
              ...s.quotes.filter((x) => x.customerId === sel.id).map((x) => ({ date: x.date, text: `${x.no}: ${quoteTotals(x, s.settings).totalText} (${x.status})`, href: '/office/quotes/' + x.id + '/' })),
              ...s.jobs.filter((j) => j.customerId === sel.id).map((j) => ({ date: j.start, text: `Workshop: ${j.title}, ${j.vehicle || ''}`, href: '/office/workshop/?job=' + j.id })),
            ].sort((a, b) => b.date.localeCompare(a.date)).map((e) => html`<li>${e.href ? html`<a class="link" href=${e.href}>${e.text}</a>` : e.text}<small>${fmtDate(e.date)}</small></li>`)}
          </ul>
          <div class="btn-row" style="margin-top:16px">
            <a class="btn btn-sm btn-gold" href=${'/office/quotes/new/?kind=workshop&customer=' + sel.id}>Workshop quote</a>
            <a class="btn btn-sm btn-line" href=${'/office/quotes/new/?kind=sale&customer=' + sel.id}>Sale quote</a>
          </div>` : html`<h2>Customers for life</h2><p class="hint">Choose a customer to see everything you’ve done together: cars bought and sold, servicing, quotes and enquiries. When a car you sold comes back, its story is already here.</p>`}
      </div>
    </div>
    <p class="hint" style="margin-top:10px">Customers here are made up for the demo.</p>`;
}

export function StoriesAdmin() {
  const s = useStore();
  const [edit, setEdit] = useState(null);
  const save = (st) => {
    update((d) => {
      const i = d.stories.findIndex((x) => x.id === st.id);
      if (i >= 0) d.stories[i] = st;
      else d.stories.unshift(st);
    });
    toast(st.home ? 'Saved. It’s on your home page now.' : 'Saved to Stories.');
    setEdit(null);
  };
  return html`
    <${OTop} title="Stories" sub="Handovers, restorations and cars that came home. Shown on your home page and the Stories page.">
      <button class="btn btn-sm btn-gold" onClick=${() => setEdit({ id: uid('s'), date: todayISO(), title: '', text: '', carId: '', image: '', home: true })}>+ New story</button>
    <//>
    <div class="tbl-wrap">
      <table class="t">
        <thead><tr><th>Story</th><th>Car</th><th>Date</th><th>On home page</th></tr></thead>
        <tbody>${s.stories.map((st) => {
          const car = s.cars.find((c) => c.id === st.carId);
          return html`<tr class="click" onClick=${() => setEdit({ ...st })}>
            <td><b>${st.title}</b><br /><span class="hint">${st.text.slice(0, 90)}…</span></td>
            <td>${car ? carName(car) : '—'}</td>
            <td>${st.date ? fmtDate(st.date) : 'Archive'}</td>
            <td onClick=${(e) => e.stopPropagation()}><${Switch} label="On home page" checked=${!!st.home} onChange=${(v) => update((d) => { d.stories.find((x) => x.id === st.id).home = v; })} /></td>
          </tr>`;
        })}</tbody>
      </table>
    </div>
    ${edit ? html`<${StoryEditor} st=${edit} cars=${s.cars} onSave=${save} onClose=${() => setEdit(null)} onDelete=${() => { update((d) => { d.stories = d.stories.filter((x) => x.id !== edit.id); }); setEdit(null); }} />` : null}`;
}

function StoryEditor({ st, cars, onSave, onClose, onDelete }) {
  const [d, setD] = useState(st);
  const set = (k) => (e) => setD({ ...d, [k]: e.target.value });
  return html`<${Modal} title=${st.title ? 'Edit story' : 'New story'} wide onClose=${onClose} footer=${html`<button class="btn btn-ghost" onClick=${onDelete}>Delete</button><button class="btn btn-gold" onClick=${() => onSave(d)}>Save story</button>`}>
    <div class="o-form">
      <${Field} label="Title"><input class="input" value=${d.title} onInput=${set('title')} placeholder="e.g. Handing over the Elan Sprint" /><//>
      <div class="two">
        <${Field} label="Car (optional)"><select class="select" value=${d.carId || ''} onChange=${set('carId')}><option value="">None</option>${cars.map((c) => html`<option value=${c.id}>${c.year || ''} ${carName(c)}${c.status === 'sold' ? ' (sold)' : ''}</option>`)}</select><//>
        <${Field} label="Date"><input class="input" type="date" value=${d.date} onInput=${set('date')} /><//>
      </div>
      <${Field} label="The story"><textarea class="textarea" style="min-height:140px" value=${d.text} onInput=${set('text')}></textarea><//>
      <${Field} label="Photo" hint="A handover photo, the car on the ramp, before and after. Leave empty to use the car’s main photo.">
        <input type="file" accept="image/*" onChange=${async (e) => { const f = e.target.files[0]; if (f) setD({ ...d, image: await shrinkImage(f, 1200, 0.72) }); }} />
      <//>
      ${d.image ? html`<img src=${d.image} alt="" style="max-height:160px;border-radius:6px" />` : null}
      <label class="check"><input type="checkbox" checked=${d.home} onChange=${(e) => setD({ ...d, home: e.target.checked })} /> Show on the home page</label>
    </div>
  <//>`;
}

export function Settings() {
  const s = useStore();
  const st = s.settings;
  const set = (fn, msg = 'Saved') => { update((d) => fn(d.settings)); toast(msg); };
  const forSale = s.cars.filter((c) => c.status === 'for-sale');
  return html`
    <${OTop} title="Settings" sub="Change the things that change, without calling anyone" />
    <div class="editor">
      <div class="o-grid">
        <div class="o-card o-form">
          <h2>Notice across the top of the website</h2>
          <div class="toggle"><span>Show the notice</span><${Switch} label="Show the notice" checked=${st.notice.show} onChange=${(v) => set((x) => (x.notice.show = v))} /></div>
          <${Field} label="Notice text" hint="Christmas hours, a show you’re at, a car just in"><input class="input" value=${st.notice.text} onChange=${(e) => set((x) => (x.notice.text = e.target.value), 'Notice updated on the website')} /><//>
        </div>
        <div class="o-card o-form">
          <h2>Opening hours</h2>
          ${st.hours.map((h, i) => html`<input class="input" aria-label=${'Hours line ' + (i + 1)} value=${h} onChange=${(e) => set((x) => (x.hours[i] = e.target.value), 'Hours updated everywhere on the website')} />`)}
        </div>
        <div class="o-card o-form">
          <h2>Advert links</h2>
          <div class="toggle"><span>Show “See it on eBay” and other advert links on car pages</span><${Switch} label="Show advert links on car pages" checked=${st.showAdvertLinks !== false} onChange=${(v) => set((x) => (x.showAdvertLinks = v), v ? 'Advert links shown on car pages' : 'Advert links hidden on car pages')} /></div>
          <p class="hint" style="margin:0">Add a car’s links on its Adverts tab in Stock.</p>
        </div>
        <div class="o-card o-form">
          <h2>Home page</h2>
          <${Field} label="Car in the big photo at the top"><select class="select" value=${st.heroCar} onChange=${(e) => set((x) => (x.heroCar = e.target.value), 'Home page photo changed')}>${forSale.map((c) => html`<option value=${c.id}>${c.year || ''} ${carName(c)}</option>`)}</select><//>
        </div>
        <div class="o-card o-form">
          <h2>Cars wanted</h2>
          <p class="hint" style="margin:0">Shown on the Selling Your Car page.</p>
          <textarea class="textarea" value=${st.wanted.join('\n')} onChange=${(e) => set((x) => (x.wanted = e.target.value.split('\n').map((l) => l.trim()).filter(Boolean)), 'Wanted list updated')}></textarea>
        </div>
      </div>
      <div class="o-grid">
        <div class="o-card o-form">
          <h2>Quotes</h2>
          <div class="two">
            <${Field} label="Labour rate (£ an hour)"><input class="input" inputmode="numeric" value=${st.labourRate} onChange=${(e) => set((x) => (x.labourRate = Number(e.target.value) || x.labourRate))} /><//>
            <${Field} label="VAT rate (%)"><input class="input" inputmode="numeric" value=${st.vatRate} onChange=${(e) => set((x) => (x.vatRate = Number(e.target.value) || 0))} /><//>
          </div>
          <${Field} label="Usual deposit to reserve a car (£)"><input class="input" inputmode="numeric" value=${st.deposit} onChange=${(e) => set((x) => (x.deposit = Number(e.target.value) || 0))} /><//>
          <p class="hint">Demo values. Next quote number: Q-${st.nextQuote}.</p>
        </div>
        <div class="o-card">
          <h2>Your data</h2>
          <p>Everything here belongs to you: your cars, customers, quotes and photos. Download it any time.</p>
          <a class="btn btn-sm btn-line" href="/office/stock/">Download your stock list</a>
        </div>
      </div>
    </div>`;
}
