// Stock system: list, the car editor (listing, costs, adverts, history) and Add a car.
import { html, small, useState, useEffect, useRef, useRoute, navigate, gbp, carName, carUrl, fmtDate, todayISO, daysBetween, uid, toast, shrinkImage, parseTitle, slugify, miles, CATS, BUSINESS, PORTAL_SITES, parseListing, ebayId } from '../lib.js';
import { useStore, update, getState } from '../store.js';
import { OTop, CarStatus, STATUS } from './shell.js';
import { CarCard, Modal, Field, Switch } from '../public/ui.js';
import { JOB_TYPES } from './workshop.js';

export const PORTALS = [
  ['website', 'W', 'Your website'],
  ['ebay', 'eB', 'eBay Motors'],
  ['pistonheads', 'PH', 'PistonHeads'],
  ['carandclassic', 'C&C', 'Car & Classic'],
  ['cazoo', 'Cz', 'Cazoo / Motors'],
];

export const prepTotal = (car) => (car.prep || []).reduce((a, p) => a + (Number(p.amount) || 0), 0);
export const totalIn = (car) => (Number(car.cost) || 0) + prepTotal(car);
const marginOf = (car, at = car.price) => (at ? at - totalIn(car) : null);

function updateCar(id, fn, msg) {
  update((s) => {
    const c = s.cars.find((x) => x.id === id);
    fn(c, s);
  });
  if (msg) toast(msg);
}

export function StockList() {
  const s = useStore();
  const { query } = useRoute();
  const tab = query.get('tab') || 'live';
  const [q, setQ] = useState('');
  const [ad, setAd] = useState('all');
  const today = todayISO();
  const groups = {
    live: ['For sale', (c) => c.status === 'for-sale' || c.status === 'reserved'],
    coming: ['Coming soon', (c) => c.status === 'coming' || c.status === 'draft'],
    sold: ['Sold', (c) => c.status === 'sold'],
    all: ['All', () => true],
  };
  const rows = s.cars
    .filter(groups[tab][1])
    .filter((c) => !q || (c.title + c.stockNo).toLowerCase().includes(q.toLowerCase()))
    .filter((c) => ad === 'all' || (ad === 'ebay' ? !!c.links?.ebay : !c.links?.ebay))
    .sort((a, b) => a.order - b.order);
  const sum = (fn) => rows.reduce((a, c) => a + (fn(c) || 0), 0);
  return html`
    <${OTop} title="Stock" sub="Every car, what it cost, what it’s earning, and where it’s advertised">
      <input class="input" style="width:220px" type="search" placeholder="Search stock" value=${q} onInput=${(e) => setQ(e.target.value)} aria-label="Search stock" />
      <select class="select" style="width:auto" aria-label="eBay" value=${ad} onChange=${(e) => setAd(e.target.value)}><option value="all">All cars</option><option value="ebay">On eBay</option><option value="no-ebay">Not on eBay yet</option></select>
      <button class="btn btn-sm btn-line" onClick=${() => exportCSV(s.cars)}>Download spreadsheet</button>
      <a class="btn btn-sm btn-gold" href="/office/add/">+ Add a car</a>
    <//>
    <div class="tabs" role="tablist">
      ${Object.entries(groups).map(([k, [label, fn]]) => html`<button role="tab" aria-selected=${tab === k} onClick=${() => navigate('/office/stock/' + (k === 'live' ? '' : '?tab=' + k), { replace: true })}>${label}<span class="c">${s.cars.filter(fn).length}</span></button>`)}
    </div>
    <div class="tbl-wrap">
      <table class="t">
        <thead><tr><th>Car</th><th>Status</th><th class="num">Asking</th><th class="num">Cost</th><th class="num">Prep</th><th class="num">Margin</th><th class="num">In stock</th><th>Advertised on</th><th class="num">Views</th></tr></thead>
        <tbody>
          ${rows.map((c) => {
            const m = marginOf(c, c.status === 'sold' ? c.soldPrice || c.price : c.price);
            return html`<tr class="click" onClick=${() => navigate('/office/stock/' + c.id + '/')}>
              <td><div class="carcell"><img src=${small(c.images[0])} alt="" loading="lazy" /><div><b>${c.year || ''} ${carName(c)}</b><span>${c.stockNo}${c.cameHome ? ' · came home' : ''}</span></div></div></td>
              <td><${CarStatus} s=${c.status} /></td>
              <td class="num">${c.price ? gbp(c.price) : c.priceLabel || '—'}</td>
              <td class="num">${gbp(c.cost)}</td>
              <td class="num">${gbp(prepTotal(c))}</td>
              <td class=${'num ' + (m > 0 ? 'pos' : m < 0 ? 'neg' : '')}>${m == null ? '—' : gbp(m)}${m && (c.price || c.soldPrice) ? html`<br /><small>${Math.round((m / (c.status === 'sold' ? c.soldPrice || c.price : c.price)) * 100)}%</small>` : null}</td>
              <td class="num">${c.status === 'sold' ? '—' : Math.max(0, daysBetween(c.listed, today)) + ' days'}</td>
              <td><div class="ads">${PORTALS.map(([k, ab, name]) => {
                const link = k === 'website' ? (c.status !== 'sold' ? carUrl(c) : null) : c.links?.[k];
                return link
                  ? html`<a class="on link-ad" href=${link} target="_blank" rel="noopener" title=${'Open the ' + name + ' listing'} onClick=${(e) => e.stopPropagation()}>${ab}</a>`
                  : html`<span class=${c.sites?.[k] ? 'on' : ''} title=${name + (c.sites?.[k] ? ': on, no link yet' : ': off')}>${ab}</span>`;
              })}</div></td>
              <td class="num">${c.views || 0}</td>
            </tr>`;
          })}
        </tbody>
        <tfoot><tr><td>${rows.length} cars</td><td></td><td class="num">${gbp(sum((c) => c.price))}</td><td class="num">${gbp(sum((c) => c.cost))}</td><td class="num">${gbp(sum(prepTotal))}</td><td class="num">${gbp(sum((c) => marginOf(c)))}</td><td></td><td></td><td></td></tr></tfoot>
      </table>
    </div>
    <p class="hint" style="margin-top:10px">Click a highlighted badge to open that listing; the eBay links are your real eBay listings. Costs, prep, days in stock, views and the other advert flags are made up for the demo. Click any car to edit it.</p>`;
}

function exportCSV(cars) {
  const head = ['Stock no', 'Status', 'Year', 'Make', 'Model', 'Asking', 'Cost', 'Prep', 'Mileage', 'Colour', 'Web address'];
  const rows = cars.map((c) => [c.stockNo, (STATUS[c.status] || [c.status])[0], c.year || '', c.make, c.model, c.price || '', c.cost || '', prepTotal(c), c.miles || '', c.colour || '', location.origin + carUrl(c)]);
  const csv = [head, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = 'uk-sports-cars-stock.csv';
  a.click();
  toast('Stock list downloaded. Your data is always yours to take.');
}

function PhotoManager({ photos, onChange, max = 24 }) {
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const add = async (files) => {
    setBusy(true);
    const out = [];
    for (const f of [...files].filter((f) => f.type.startsWith('image/')).slice(0, max - photos.length)) {
      try { out.push(await shrinkImage(f)); } catch (e) {}
    }
    setBusy(false);
    onChange([...photos, ...out]);
  };
  const move = (i, d) => {
    const p = [...photos];
    const j = i + d;
    if (j < 0 || j >= p.length) return;
    [p[i], p[j]] = [p[j], p[i]];
    onChange(p);
  };
  return html`<div class="o-form">
    <div class=${'dropzone' + (over ? ' over' : '')} onDragOver=${(e) => { e.preventDefault(); setOver(true); }} onDragLeave=${() => setOver(false)}
      onDrop=${(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }} onClick=${(e) => e.currentTarget.querySelector('input').click()}>
      <input type="file" accept="image/*" multiple hidden onChange=${(e) => add(e.target.files)} />
      <b>${busy ? 'Adding photos…' : 'Drop photos here'}</b><br />or tap to choose from your phone or computer. The first photo is the main one.
    </div>
    ${photos.length ? html`<div class="photo-grid">${photos.map((p, i) => html`<div class="pg">
      <img src=${p} alt=${'Photo ' + (i + 1)} />
      ${i === 0 ? html`<span class="bdg gold main-tag">Main</span>` : null}
      <div class="ops">
        <button type="button" aria-label="Move earlier" onClick=${() => move(i, -1)}>◀</button>
        <button type="button" aria-label="Remove photo" onClick=${() => onChange(photos.filter((_, j) => j !== i))}>✕</button>
        <button type="button" aria-label="Move later" onClick=${() => move(i, 1)}>▶</button>
      </div></div>`)}</div>` : null}
  </div>`;
}

const num = (v) => (v === '' || v == null ? null : Number(String(v).replace(/[£,\s]/g, '')) || null);

function ListingTab({ car }) {
  const [d, setD] = useState(car);
  useEffect(() => setD(car), [car.id]);
  const set = (k) => (e) => setD({ ...d, [k]: e.target.value });
  const save = () => updateCar(car.id, (c) => {
    const priceChanged = num(d.price) !== c.price;
    Object.assign(c, { title: d.title, make: d.make, model: d.model, year: num(d.year), price: num(d.price), miles: num(d.miles), colour: d.colour, gearbox: d.gearbox, engine: d.engine, desc: d.desc, cat: d.cat, images: d.images, known: d.known || null, cameHome: !!d.cameHome, restored: !!d.restored, truncated: false, photos: d.images.join() === c.images.join() ? c.photos : d.images.length });
    c.log = [...(c.log || []), { date: todayISO(), text: priceChanged ? `Price changed to ${gbp(num(d.price))}` : 'Listing updated' }];
  }, 'Saved. It’s live on your website now.');
  return html`<div class="editor">
    <div class="o-grid">
      <div class="o-card o-form">
        <${Field} label="Headline" hint="Written the way you write them now. We’ll pick out the year, make and mileage."><input class="input" value=${d.title} onInput=${set('title')} /><//>
        <div class="four">
          <${Field} label="Asking price"><input class="input" inputmode="numeric" value=${d.price ?? ''} onInput=${set('price')} /><//>
          <${Field} label="Year"><input class="input" inputmode="numeric" value=${d.year ?? ''} onInput=${set('year')} /><//>
          <${Field} label="Mileage"><input class="input" inputmode="numeric" value=${d.miles ?? ''} onInput=${set('miles')} /><//>
          <${Field} label="Showroom section"><select class="select" value=${d.cat} onChange=${set('cat')}>${CATS.map((c) => html`<option value=${c.key}>${c.label}</option>`)}</select><//>
        </div>
        <div class="three">
          <${Field} label="Make"><input class="input" value=${d.make} onInput=${set('make')} /><//>
          <${Field} label="Model"><input class="input" value=${d.model} onInput=${set('model')} /><//>
          <${Field} label="Colour"><input class="input" value=${d.colour || ''} onInput=${set('colour')} /><//>
        </div>
        <div class="two">
          <${Field} label="Gearbox"><input class="input" value=${d.gearbox || ''} onInput=${set('gearbox')} /><//>
          <${Field} label="Engine"><input class="input" value=${d.engine || ''} onInput=${set('engine')} /><//>
        </div>
        <${Field} label="Description"><textarea class="textarea" style="min-height:200px" value=${d.desc} onInput=${set('desc')}></textarea><//>
      </div>
      <div class="o-card"><h2>Photos <span class="pill grey">${d.images.length}${car.photos > d.images.length ? ' of ' + car.photos + ' in the demo' : ''}</span></h2><${PhotoManager} photos=${d.images} onChange=${(images) => setD({ ...d, images })} /></div>
      <div class="o-card o-form">
        <h2>Its story</h2>
        <div class="toggle"><span><b>Came home</b><br /><span class="hint">A car you’ve sold before. Shows on the home page.</span></span><${Switch} label="Came home" checked=${!!d.cameHome} onChange=${(v) => setD({ ...d, cameHome: v })} /></div>
        <div class="toggle"><span><b>Restored by us</b></span><${Switch} label="Restored by us" checked=${!!d.restored} onChange=${(v) => setD({ ...d, restored: v })} /></div>
        <${Field} label="Our history with this car" hint="Shown in a highlighted box on the car’s page"><textarea class="textarea" style="min-height:70px" value=${d.known || ''} onInput=${set('known')}></textarea><//>
      </div>
      <div class="btn-row no-print"><button class="btn btn-gold" onClick=${save}>Save and publish</button><a class="btn btn-line" href=${carUrl(car)} target="_blank">Preview on website ↗</a></div>
    </div>
    <div class="sticky">
      <p class="hint" style="margin:0 0 8px">How it looks in the showroom</p>
      <div class="preview-card"><${CarCard} car=${{ ...d, price: num(d.price), year: num(d.year), miles: num(d.miles), images: d.images.length ? d.images : car.images }} eager=${true} /></div>
    </div>
  </div>`;
}

function CostsTab({ car }) {
  const s = useStore();
  const [at, setAt] = useState(car.price || 0);
  const jobs = s.jobs.filter((j) => j.carId === car.id);
  const set = (fn, msg) => updateCar(car.id, fn, msg);
  const m = marginOf(car, num(at));
  return html`<div class="editor">
    <div class="o-grid">
      <div class="o-card o-form">
        <h2>What it cost</h2>
        <div class="two">
          <${Field} label="Bought for"><input class="input" inputmode="numeric" value=${car.cost ?? ''} onChange=${(e) => set((c) => (c.cost = num(e.target.value)), 'Cost saved')} /><//>
          <${Field} label="Bought from"><input class="input" placeholder="e.g. private sale, part-exchange" value=${car.boughtFrom || ''} onChange=${(e) => set((c) => (c.boughtFrom = e.target.value))} /><//>
        </div>
        <h2 style="margin-top:8px">Preparation <span class="pill grey">${gbp(prepTotal(car))}</span></h2>
        ${(car.prep || []).map((p, i) => html`<div class="qline" style="grid-template-columns:1fr 120px 30px">
          <input class="input" value=${p.item} aria-label="Item" onChange=${(e) => set((c) => (c.prep[i].item = e.target.value))} />
          <input class="input" inputmode="numeric" value=${p.amount} aria-label="Amount" onChange=${(e) => set((c) => (c.prep[i].amount = num(e.target.value) || 0))} />
          <button class="x" aria-label="Remove" onClick=${() => set((c) => c.prep.splice(i, 1))}>×</button>
        </div>`)}
        <div><button class="btn btn-sm btn-line" onClick=${() => set((c) => (c.prep = [...(c.prep || []), { item: 'New item', amount: 0 }]))}>+ Add a cost</button></div>
        <p class="hint">Workshop jobs on this car add their labour and parts here automatically when they’re marked done.</p>
      </div>
      <div class="o-card">
        <h2>Workshop jobs on this car <a href="/office/workshop/">Workshop board</a></h2>
        ${jobs.length ? html`<div class="list">${jobs.map((j) => html`<a class="li" href=${'/office/workshop/?job=' + j.id}><span class="t"><b>${j.title}</b><span>${fmtDate(j.start)} · ${j.days} day${j.days > 1 ? 's' : ''} · ${JOB_TYPES[j.type]?.label}</span></span><span class="pill">${j.status === 'done' ? 'Done' : 'Booked'}</span></a>`)}</div>` : html`<p class="hint">No workshop jobs yet. <a class="link" href=${'/office/workshop/?new=' + car.id}>Book one in</a></p>`}
      </div>
    </div>
    <div class="sticky o-card">
      <h2>Margin</h2>
      <dl class="kv" style="grid-template-columns:1fr auto">
        <dt>Bought for</dt><dd class="num">${gbp(car.cost)}</dd>
        <dt>Preparation</dt><dd class="num">${gbp(prepTotal(car))}</dd>
        <dt>Total in</dt><dd class="num"><b>${gbp(totalIn(car))}</b></dd>
      </dl>
      <${Field} label="If it sells for"><input class="input" inputmode="numeric" value=${at} onInput=${(e) => setAt(e.target.value)} /><//>
      <div style="margin-top:14px;font-family:var(--display);font-weight:700;font-size:44px;line-height:1" class=${m > 0 ? 'pos' : 'neg'}>${gbp(m)}</div>
      <div class="hint">${num(at) ? Math.round((m / num(at)) * 100) + '% margin' : ''}</div>
      <p class="hint" style="margin-top:14px">Demo figures. In the real system you’d enter what you paid when you add the car.</p>
    </div>
  </div>`;
}

function advertText(car, portal) {
  const facts = [car.year && `Year: ${car.year}`, car.miles && `Mileage: ${miles(car.miles)}`, car.colour && `Colour: ${car.colour}`, car.gearbox && `Gearbox: ${car.gearbox}`].filter(Boolean).join('\n');
  const tail = `\n\nUK Sports Cars, Wingham, Kent. ${BUSINESS.phone}. ${BUSINESS.email}\nFull details and ${car.photos || car.images.length} photos: ${location.origin}${carUrl(car)}`;
  if (portal === 'ebay') return `${car.title}\n\n${car.desc}\n\n${facts}${tail}`;
  return `${car.title}\nPrice: ${car.price ? gbp(car.price) : 'POA'}\n\n${facts}\n\n${car.desc}${tail}`;
}

// Paste a listing link (or an eBay item number); it is tidied up and saved on blur, Enter or paste.
export function ListingLink({ portal, value, onSave, compact }) {
  const site = PORTAL_SITES[portal];
  const [v, setV] = useState(value || '');
  const [err, setErr] = useState(null);
  useEffect(() => { setV(value || ''); setErr(null); }, [value]);
  const commit = (text) => {
    const r = parseListing(portal, text);
    if (r.error) { setErr(r.error); return; }
    setErr(null);
    if ((r.url || null) !== (value || null)) onSave(r.url);
    setV(r.url || '');
  };
  return html`<div class="listing-link">
    <div class="ll-row">
      <input class="input" aria-label=${site.name + ' listing link'} placeholder=${site.hint} value=${v}
        onInput=${(e) => { setV(e.target.value); setErr(null); }} onBlur=${(e) => commit(e.target.value)}
        onKeyDown=${(e) => { if (e.key === 'Enter') { e.preventDefault(); commit(e.target.value); } }}
        onPaste=${(e) => setTimeout(() => commit(e.target.value), 0)} />
      ${value ? html`<a class="btn btn-sm btn-line" href=${value} target="_blank" rel="noopener">Open ↗</a><button class="btn btn-sm btn-ghost" aria-label=${'Remove the ' + site.name + ' link'} onClick=${() => { onSave(null); setV(''); }}>Remove</button>` : null}
    </div>
    ${err ? html`<div class="ll-err" role="alert">${err}</div>` : !compact && value && portal === 'ebay' ? html`<div class="hint">eBay item ${ebayId(value)}. Shown as “See it on eBay” on the car’s page.</div>` : null}
  </div>`;
}

function AdvertsTab({ car }) {
  const [shown, setShown] = useState(null);
  const copy = async (k) => {
    try { await navigator.clipboard.writeText(advertText(car, k)); toast('Advert copied, ready to paste'); } catch (e) { setShown(k); }
  };
  const saveLink = (k, name) => (url) => updateCar(car.id, (c) => {
    c.links = { ...(c.links || {}), [k]: url || undefined };
    if (!url) delete c.links[k];
    if (url) c.sites = { ...c.sites, [k]: true };
    c.log = [...(c.log || []), { date: todayISO(), text: url ? `${name} link added` : `${name} link removed` }];
  }, url ? `${name} link saved. It shows on the car’s page.` : `${name} link removed`);
  return html`<div class="editor">
    <div class="o-card">
      <h2>Where it’s advertised</h2>
      <div class="toggle"><span><b>Your website</b><br /><span class="hint">${car.status === 'sold' ? 'Shown in Cars we’ve sold' : 'Live the moment you save'}</span></span><a class="btn btn-sm btn-ghost" href=${carUrl(car)}>View</a></div>
      ${PORTALS.filter(([k]) => k !== 'website').map(([k, , name]) => html`<div class="advert">
        <div class="toggle" style="border:0;padding-bottom:6px">
          <span><b>${name}</b><br /><span class="hint">${car.links?.[k] ? 'Listed, with a link' : car.sites?.[k] ? 'Listed, no link yet' : 'Not listed'}</span></span>
          <span class="btn-row" style="align-items:center">
            <button class="btn btn-sm btn-ghost" onClick=${() => copy(k)}>Copy advert</button>
            <${Switch} label=${name} checked=${!!car.sites?.[k]} onChange=${(v) => updateCar(car.id, (c) => (c.sites = { ...c.sites, [k]: v }), `${name}: ${v ? 'on' : 'off'}`)} />
          </span>
        </div>
        <${ListingLink} portal=${k} value=${car.links?.[k]} onSave=${saveLink(k, PORTAL_SITES[k].name)} />
      </div>`)}
      <p class="hint" style="margin-top:12px">Paste the link once you’ve listed the car. “Copy advert” writes the listing in the right shape for each site, so you only type it once. Where a site accepts a stock feed, we can send your cars to it automatically.</p>
    </div>
    <div class="o-card">
      <h2>Advert text</h2>
      <textarea class="textarea" style="min-height:320px;font-size:14px" readonly value=${advertText(car, shown || 'pistonheads')}></textarea>
    </div>
  </div>`;
}

function HistoryTab({ car }) {
  const s = useStore();
  const enq = s.enquiries.filter((e) => e.carId === car.id);
  const views = s.viewings.filter((v) => v.carId === car.id);
  const events = [
    { date: car.listed, text: 'Listed on the website' },
    ...(car.log || []),
    ...enq.map((e) => ({ date: e.at.slice(0, 10), text: `Enquiry from ${e.name}` })),
    ...views.map((v) => ({ date: v.at.slice(0, 10), text: `${v.kind} viewing with ${v.name}` })),
    ...(car.status === 'sold' && car.soldTo ? [{ date: car.soldAt || todayISO(), text: `Sold to ${car.soldTo}${car.soldPrice ? ' for ' + gbp(car.soldPrice) : ''}` }] : []),
  ].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  return html`<div class="editor">
    <div class="o-card">
      <h2>Timeline</h2>
      <ul class="timeline">${events.map((e) => html`<li>${e.text}<small>${fmtDate(e.date)}</small></li>`)}</ul>
    </div>
    <div class="o-card">
      <h2>Known to us</h2>
      ${car.known ? html`<p style="font-family:var(--serif);font-size:19px">${car.known}</p>` : html`<p class="hint">Nothing recorded. Add a note on the Listing tab.</p>`}
      <p class="hint">When a car you’ve sold comes back, its old record, buyer and service history are all here, so the story writes itself.</p>
    </div>
  </div>`;
}

function SoldModal({ car, onClose }) {
  const s = getState();
  const [price, setPrice] = useState(car.price || '');
  const [buyer, setBuyer] = useState('');
  const [story, setStory] = useState(true);
  const confirm = () => {
    update((st) => {
      const c = st.cars.find((x) => x.id === car.id);
      c.status = 'sold';
      c.soldPrice = num(price);
      c.soldTo = buyer || 'Buyer';
      c.soldAt = todayISO();
      c.sold = todayISO().slice(0, 7);
      c.log = [...(c.log || []), { date: todayISO(), text: 'Marked as sold' }];
      if (story) st.stories.unshift({ id: uid('s'), date: todayISO(), title: `Sold: ${c.year || ''} ${carName(c)}`.trim(), carId: c.id, home: false, text: `Another one on its way to a new home. ${c.known || ''}`.trim() });
    });
    toast('Marked as sold. It stays on your website as Sold, with its photos and story.');
    onClose();
  };
  return html`<${Modal} title="Mark as sold" onClose=${onClose} footer=${html`<button class="btn btn-ghost" onClick=${onClose}>Cancel</button><button class="btn btn-gold" onClick=${confirm}>Mark as sold</button>`}>
    <div class="o-form">
      <div class="two">
        <${Field} label="Sold for"><input class="input" inputmode="numeric" value=${price} onInput=${(e) => setPrice(e.target.value)} /><//>
        <${Field} label="Buyer"><input class="input" list="cust" value=${buyer} onInput=${(e) => setBuyer(e.target.value)} placeholder="Name" /><datalist id="cust">${s.customers.map((c) => html`<option value=${c.name} />`)}</datalist><//>
      </div>
      <label class="check"><input type="checkbox" checked=${story} onChange=${(e) => setStory(e.target.checked)} /> Start a story about this sale (you can add a handover photo later)</label>
      <p class="hint">The car moves to Cars we’ve sold on the website instead of disappearing, and its margin is recorded.</p>
    </div>
  <//>`;
}

export function CarEditor({ id }) {
  const s = useStore();
  const car = s.cars.find((c) => c.id === id);
  const [tab, setTab] = useState('listing');
  const [sold, setSold] = useState(false);
  if (!car) return html`<p>Car not found. <a class="link" href="/office/stock/">Back to stock</a></p>`;
  const setStatus = (st, msg) => updateCar(car.id, (c) => { c.status = st; c.log = [...(c.log || []), { date: todayISO(), text: msg }]; }, msg);
  return html`
    <div class="hint" style="margin-bottom:8px"><a class="link" href="/office/stock/">← Stock</a></div>
    <${OTop} title=${`${car.year || ''} ${carName(car)}`} sub=${html`${car.stockNo} · <${CarStatus} s=${car.status} /> · ${car.price ? gbp(car.price) : car.priceLabel || ''}`}>
      <a class="btn btn-sm btn-line" href=${carUrl(car)}>View on website</a>
      ${car.links?.ebay ? html`<a class="btn btn-sm btn-line" href=${car.links.ebay} target="_blank" rel="noopener">On eBay ↗</a>` : html`<button class="btn btn-sm btn-ghost" onClick=${() => setTab('adverts')}>+ eBay link</button>`}
      ${car.status === 'for-sale' ? html`<button class="btn btn-sm btn-line" onClick=${() => setStatus('reserved', 'Marked as reserved')}>Reserve</button>` : null}
      ${car.status === 'reserved' ? html`<button class="btn btn-sm btn-line" onClick=${() => setStatus('for-sale', 'Back on sale')}>Un-reserve</button>` : null}
      ${car.status === 'coming' || car.status === 'draft' ? html`<button class="btn btn-sm btn-gold" onClick=${() => setStatus('for-sale', 'Put on sale')}>Put on sale</button>` : null}
      ${car.status !== 'sold' ? html`<button class="btn btn-sm btn-green" onClick=${() => setSold(true)}>Mark as sold</button>` : html`<button class="btn btn-sm btn-line" onClick=${() => setStatus('for-sale', 'Back on sale')}>Back on sale</button>`}
      <a class="btn btn-sm btn-gold" href=${'/office/quotes/new/?car=' + car.id}>Make a sale quote</a>
    <//>
    <div class="tabs" role="tablist">
      ${[['listing', 'Listing'], ['costs', 'Costs & margin'], ['adverts', 'Adverts'], ['history', 'History']].map(([k, l]) => html`<button role="tab" aria-selected=${tab === k} onClick=${() => setTab(k)}>${l}</button>`)}
    </div>
    ${tab === 'listing' ? html`<${ListingTab} car=${car} />` : tab === 'costs' ? html`<${CostsTab} car=${car} />` : tab === 'adverts' ? html`<${AdvertsTab} car=${car} />` : html`<${HistoryTab} car=${car} />`}
    ${sold ? html`<${SoldModal} car=${car} onClose=${() => setSold(false)} />` : null}`;
}

export function AddCar() {
  const s = useStore();
  const started = useRef(Date.now());
  const [d, setD] = useState({ title: '', price: '', desc: '', cost: '', images: [], colour: '', gearbox: '', engine: '', known: '' });
  const [sites, setSites] = useState({ website: true, pistonheads: true, carandclassic: true, ebay: false, cazoo: false });
  const [ebay, setEbay] = useState(null);
  const [more, setMore] = useState(false);
  const [done, setDone] = useState(null);
  const p = parseTitle(d.title);
  const set = (k) => (e) => setD({ ...d, [k]: e.target.value });
  const publish = (status) => {
    if (!d.title.trim()) { toast('Add a headline first'); return; }
    if (!d.images.length) { toast('Add at least one photo'); return; }
    const id = uid('c');
    const minOrder = Math.min(...getState().cars.map((c) => c.order)) - 1;
    let slug = slugify(d.title) || id;
    if (getState().cars.some((c) => c.slug === slug)) slug += '-' + id.slice(1, 4);
    const secs = Math.round((Date.now() - started.current) / 1000);
    update((st) => {
      st.cars.unshift({
        id, stockNo: 'UKSC-' + String(2051 + st.cars.length).padStart(4, '0'), slug, title: d.title.trim(), make: p.make || 'Other', model: p.model || d.title, year: p.year, price: num(d.price),
        priceLabel: num(d.price) ? null : 'Price on request', miles: p.miles, colour: d.colour || null, gearbox: d.gearbox || null, engine: d.engine || null, cat: p.cat, status,
        listed: todayISO(), desc: d.desc, short: false, truncated: false, photos: d.images.length, images: d.images, known: d.known || null, cameHome: !!d.known, restored: false,
        cost: num(d.cost), prep: [], sites: { ...sites, ebay: sites.ebay || !!ebay, website: status === 'for-sale' }, links: ebay ? { ebay } : {}, views: 0, order: minOrder, log: [{ date: todayISO(), text: status === 'for-sale' ? 'Added and published' : 'Added as coming soon' }],
      });
    });
    setDone({ id, slug, status, secs });
  };
  if (done) {
    const car = s.cars.find((c) => c.id === done.id);
    return html`<${OTop} title=${done.status === 'for-sale' ? 'It’s live' : 'Saved as coming soon'} sub=${`Added in ${done.secs < 60 ? done.secs + ' seconds' : Math.round(done.secs / 60) + ' minutes'}.`} />
      <div class="editor">
        <div class="o-card">
          <p class="lede" style="margin-top:0">${done.status === 'for-sale' ? 'Your new car is at the top of the showroom and on the home page under “Just in”.' : 'It’s in your stock, ready to publish when you are.'}</p>
          <div class="btn-row">
            <a class="btn btn-gold" href=${'/view/' + done.slug + '/'}>See it on the website</a>
            <a class="btn btn-line" href=${'/office/stock/' + done.id + '/'}>Edit, costs and adverts</a>
            <button class="btn btn-ghost" onClick=${() => { setDone(null); setD({ title: '', price: '', desc: '', cost: '', images: [], colour: '', gearbox: '', engine: '', known: '' }); setEbay(null); started.current = Date.now(); }}>Add another</button>
          </div>
        </div>
        ${car ? html`<div class="preview-card"><${CarCard} car=${{ ...car, justIn: true }} /></div>` : null}
      </div>`;
  }
  return html`
    <${OTop} title="Add a car" sub="Headline, price, photos, description. That’s all it takes.">
      <span class="timer">⏱ Most cars take under two minutes</span>
    <//>
    <div class="editor">
      <div class="o-grid">
        <div class="o-card o-form">
          <${Field} label="1. Headline" hint="Type it just as you do now, e.g. “Lotus Elan Sprint DHC, 1972. Lotus Yellow. 41,000 miles.”">
            <input class="input" style="font-size:17px" value=${d.title} onInput=${set('title')} placeholder="Lotus Elan Sprint DHC, 1972. ..." autofocus />
          <//>
          ${d.title ? html`<div class="spotted">We spotted:
            ${p.make ? html`<span class="pill green">${p.make}</span>` : html`<span class="pill grey">make?</span>`}
            ${p.model ? html`<span class="pill green">${p.model}</span>` : null}
            ${p.year ? html`<span class="pill green">${p.year}</span>` : html`<span class="pill grey">year?</span>`}
            ${p.miles ? html`<span class="pill green">${miles(p.miles)}</span>` : null}
            <span class="pill gold">${CATS.find((c) => c.key === p.cat).label}</span>
          </div>` : null}
          <div class="two">
            <${Field} label="2. Asking price"><input class="input" inputmode="numeric" placeholder="£" value=${d.price} onInput=${set('price')} /><//>
            <${Field} label="What you paid" hint="Private. Only you see this."><input class="input" inputmode="numeric" placeholder="£" value=${d.cost} onInput=${set('cost')} /><//>
          </div>
        </div>
        <div class="o-card"><h2>3. Photos</h2><${PhotoManager} photos=${d.images} onChange=${(images) => setD({ ...d, images })} /></div>
        <div class="o-card o-form">
          <${Field} label="4. Description"><textarea class="textarea" style="min-height:160px" value=${d.desc} onInput=${set('desc')} placeholder="History, work done, what makes it special…"></textarea><//>
          <button class="btn btn-sm btn-ghost" style="justify-self:start" onClick=${() => setMore(!more)}>${more ? '− Fewer details' : '+ Colour, gearbox, engine, history (optional)'}</button>
          ${more ? html`<div class="three">
              <${Field} label="Colour"><input class="input" value=${d.colour} onInput=${set('colour')} /><//>
              <${Field} label="Gearbox"><input class="input" value=${d.gearbox} onInput=${set('gearbox')} /><//>
              <${Field} label="Engine"><input class="input" value=${d.engine} onInput=${set('engine')} /><//>
            </div>
            <${Field} label="Sold this one before?" hint="Your history with the car. It gets the “Came home” badge."><input class="input" value=${d.known} onInput=${set('known')} placeholder="e.g. We sold this Elan in 2009 and have serviced it since." /><//>` : null}
        </div>
        <div class="o-card">
          <h2>Also advertise on</h2>
          ${PORTALS.filter(([k]) => k !== 'website').map(([k, , name]) => html`<div class="toggle"><span>${name}</span><${Switch} label=${name} checked=${sites[k]} onChange=${(v) => setSites({ ...sites, [k]: v })} /></div>`)}
          <div style="margin-top:12px">
            <div style="font-weight:600;font-size:15px;margin-bottom:6px">Already on eBay? <span class="hint" style="font-weight:400">Optional</span></div>
            <${ListingLink} portal="ebay" value=${ebay} onSave=${(url) => { setEbay(url); if (url) setSites((x) => ({ ...x, ebay: true })); }} />
            <p class="hint" style="margin:6px 0 0">Add the other sites’ links later on the car’s Adverts tab.</p>
          </div>
        </div>
        <div class="btn-row"><button class="btn btn-gold" onClick=${() => publish('for-sale')}>Publish to website</button><button class="btn btn-line" onClick=${() => publish('coming')}>Save as coming soon</button></div>
      </div>
      <div class="sticky">
        <p class="hint" style="margin:0 0 8px">Live preview</p>
        <div class="preview-card"><${CarCard} car=${{ id: 'preview', slug: '#', title: d.title, make: p.make || 'Your', model: p.model || 'new car', year: p.year, miles: p.miles, colour: d.colour, price: num(d.price), priceLabel: 'Price on request', status: 'for-sale', justIn: true, cameHome: !!d.known, images: d.images.length ? d.images : ['data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 549 348"><rect width="549" height="348" fill="#e6e0d1"/><text x="274" y="180" font-family="Arial" font-size="20" fill="#8a8370" text-anchor="middle">Your main photo</text></svg>')] }} eager=${true} /></div>
      </div>
    </div>`;
}
