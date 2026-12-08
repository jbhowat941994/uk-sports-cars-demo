import { html, useState, useRoute, navigate, carName, CATS, BUSINESS } from '../lib.js';
import { useStore, decorated, sortNewest } from '../store.js';
import { CarCard } from './ui.js';
import { WantedForm } from './forms.js';

const SORTS = {
  newest: ['Newest first', sortNewest],
  'price-asc': ['Price, low to high', (a, b) => (a.price ?? 9e9) - (b.price ?? 9e9)],
  'price-desc': ['Price, high to low', (a, b) => (b.price ?? -1) - (a.price ?? -1)],
  year: ['Oldest first', (a, b) => (a.year ?? 9999) - (b.year ?? 9999)],
};

export function Showroom() {
  const s = useStore();
  const { query } = useRoute();
  const make = query.get('make') || 'all';
  const sort = SORTS[query.get('sort')] ? query.get('sort') : 'newest';
  const showSold = query.get('sold') === '1';
  const [q, setQ] = useState(query.get('q') || '');
  const set = (k, v) => {
    const p = new URLSearchParams(location.search);
    if (v == null || v === '' || v === 'all' || (k === 'sort' && v === 'newest')) p.delete(k);
    else p.set(k, v);
    const qs = p.toString();
    navigate('/showroom/' + (qs ? '?' + qs : ''), { replace: true });
  };
  const all = decorated(s.cars).filter((c) => showSold || c.status !== 'sold');
  const needle = q.trim().toLowerCase();
  const list = all
    .filter((c) => make === 'all' || c.cat === make)
    .filter((c) => !needle || (c.title + ' ' + c.make + ' ' + c.model + ' ' + (c.colour || '') + ' ' + (c.year || '')).toLowerCase().includes(needle))
    .sort(SORTS[sort][1]);
  const count = (k) => all.filter((c) => k === 'all' || c.cat === k).length;

  return html`
    <section class="page-head">
      <div class="wrap">
        <div class="crumbs"><a href="/">Home</a> / Showroom</div>
        <h1>The Showroom</h1>
        <p>${s.cars.filter((c) => c.status === 'for-sale' || c.status === 'reserved').length} cars for sale today, from early Lotus Sevens to VW Split Screens. Viewing by appointment.</p>
      </div>
    </section>
    <section class="section" style="padding-top:28px">
      <div class="wrap">
        <div class="filters">
          <div class="chips" role="group" aria-label="Make">
            ${[{ key: 'all', label: 'All cars' }, ...CATS].map(
              (c) => html`<button class="chip" aria-pressed=${make === c.key} onClick=${() => set('make', c.key)}>${c.label}<span class="c">${count(c.key)}</span></button>`,
            )}
          </div>
          <div class="right">
            <label class="sr" for="q">Search the showroom</label>
            <input id="q" class="input" style="width:200px" type="search" placeholder="Search, e.g. Sprint" value=${q} onInput=${(e) => setQ(e.target.value)} onChange=${(e) => set('q', e.target.value)} />
            <label class="sr" for="sort">Sort</label>
            <select id="sort" class="select" style="width:auto" value=${sort} onChange=${(e) => set('sort', e.target.value)}>
              ${Object.entries(SORTS).map(([k, [label]]) => html`<option value=${k}>${label}</option>`)}
            </select>
            <label class="check"><input type="checkbox" checked=${showSold} onChange=${(e) => set('sold', e.target.checked ? '1' : null)} /> Include sold</label>
          </div>
        </div>
        ${list.length
          ? html`<div class="grid">${list.map((c, i) => html`<${CarCard} car=${c} eager=${i < 3} />`)}</div>`
          : html`<div class="empty"><p>No cars match that just now.</p><button class="btn btn-green" onClick=${() => { setQ(''); navigate('/showroom/', { replace: true }); }}>Show all cars</button></div>`}
      </div>
    </section>
    <section class="section paper">
      <div class="wrap cols2">
        <div>
          <p class="eyebrow">Can’t see it?</p>
          <h2 style="font-size:44px;text-transform:uppercase">Join the wanted list</h2>
          <p class="lede">Tell us what you’re after and we’ll call you when one comes in.</p>
          <p>Or call Paul or Sam on <a class="link" href=${'tel:' + BUSINESS.tel}>${BUSINESS.phone}</a>.</p>
        </div>
        <div class="panel"><${WantedForm} /></div>
      </div>
    </section>`;
}

export function Sales() {
  const s = useStore();
  const live = decorated(s.cars).filter((c) => c.status === 'for-sale' || c.status === 'reserved').sort(sortNewest);
  return html`
    <section class="page-head">
      <div class="wrap">
        <div class="crumbs"><a href="/">Home</a> / Sales</div>
        <h1>Sales</h1>
        <p>We stock most Lotus sports cars, from the Seven, Elan and Esprit to the Elise and Evora, alongside Caterham Sevens, VW campers and carefully chosen classics.</p>
      </div>
    </section>
    <section class="section">
      <div class="wrap cols2">
        <div class="prose">
          <p class="lede">Every car is chosen, checked and prepared by people who have bought and sold Lotus since the 1970s.</p>
          <ul class="ticks">
            <li>54 years of Lotus experience, and a workshop that knows these cars</li>
            <li>Part-exchange welcome, mainly British sports cars</li>
            <li>Finance available through our partner</li>
            <li>Delivery anywhere in the UK, and worldwide</li>
          </ul>
          <div class="btn-row"><a class="btn btn-gold" href="/showroom/">Browse all ${live.length} cars</a><a class="btn btn-line" style="color:var(--g800)" href=${BUSINESS.ebayShowroom} target="_blank" rel="noopener">Our eBay showroom ↗</a></div>
        </div>
        <div>
          <ol class="steps" style="grid-template-columns:1fr 1fr">
            <li><b>Enquire</b><span>Online, by phone or email. Paul or Sam will come straight back to you.</span></li>
            <li><b>View</b><span>In person by appointment, or a live video walk-round.</span></li>
            <li><b>Reserve</b><span>A deposit holds the car while we finish its preparation.</span></li>
            <li><b>Drive away</b><span>Collect from Wingham or we’ll deliver, here or abroad.</span></li>
          </ol>
        </div>
      </div>
    </section>
    <section class="section paper">
      <div class="wrap">
        <div class="sec-head"><div><p class="eyebrow">Just in</p><h2>Latest arrivals</h2></div><a class="btn btn-green" href="/showroom/">View all cars</a></div>
        <div class="grid">${live.slice(0, 6).map((c) => html`<${CarCard} car=${c} />`)}</div>
      </div>
    </section>`;
}

export function Sold() {
  const s = useStore();
  const sold = s.cars.filter((c) => c.status === 'sold').sort((a, b) => (b.sold || '').localeCompare(a.sold || ''));
  return html`
    <section class="page-head">
      <div class="wrap">
        <div class="crumbs"><a href="/">Home</a> / <a href="/showroom/">Showroom</a> / Sold</div>
        <h1>Cars we’ve sold</h1>
        <p>A sold car stays on our website with its photos and its story. If you’re after one like these, tell us and we’ll find it.</p>
      </div>
    </section>
    <section class="section">
      <div class="wrap">
        <div class="grid">${sold.map((c) => html`<${CarCard} car=${c} />`)}</div>
      </div>
    </section>
    <section class="section paper">
      <div class="wrap cols2">
        <div><p class="eyebrow">Looking for one?</p><h2 style="font-size:44px;text-transform:uppercase">We’ll find it for you</h2><p class="lede">Tell us the car, the colour and the budget, and we’ll get in touch when we find one.</p></div>
        <div class="panel"><${WantedForm} /></div>
      </div>
    </section>`;
}
