import { html, useState, useEffect, fmtDate, todayISO } from '../lib.js';
import { useStore, resetDemo } from '../store.js';
import { toast } from '../lib.js';
import { Dashboard } from './dashboard.js';
import { StockList, CarEditor, AddCar } from './stock.js';
import { Enquiries } from './enquiries.js';
import { QuoteList, QuoteBuilder } from './quotes.js';
import { Workshop } from './workshop.js';
import { Customers, StoriesAdmin, Settings } from './more.js';

export const OTop = ({ title, sub, children }) => html`
  <div class="o-top">
    <div><h1>${title}</h1>${sub ? html`<div class="sub">${sub}</div>` : null}</div>
    ${children ? html`<div class="tools">${children}</div>` : null}
  </div>`;

export const STATUS = {
  'for-sale': ['For sale', 'green'], reserved: ['Reserved', 'gold'], sold: ['Sold', 'red'], coming: ['Coming soon', 'blue'], draft: ['Draft', 'grey'],
};
export const CarStatus = ({ s }) => html`<span class=${'pill ' + (STATUS[s] || ['', 'grey'])[1]}>${(STATUS[s] || [s])[0]}</span>`;

export function Office({ path }) {
  const s = useStore();
  const [menu, setMenu] = useState(false);
  useEffect(() => setMenu(false), [path]);
  const parts = path.split('/').filter(Boolean); // ['office', ...]
  const sec = parts[1] || '';
  const newEnq = s.enquiries.filter((e) => e.status === 'new').length;
  const items = [
    ['', 'Dashboard', '◧'],
    ['stock', 'Stock', '▤', s.cars.filter((c) => c.status === 'for-sale' || c.status === 'reserved' || c.status === 'coming').length],
    ['enquiries', 'Enquiries', '✉', newEnq || null, true],
    ['quotes', 'Quotes', '£'],
    ['workshop', 'Workshop', '⚙'],
    ['customers', 'Customers', '☺'],
    ['stories', 'Stories', '❝'],
    ['settings', 'Settings', '⚑'],
  ];
  let page;
  if (sec === '') page = html`<${Dashboard} />`;
  else if (sec === 'stock' && parts[2]) page = html`<${CarEditor} id=${parts[2]} />`;
  else if (sec === 'stock') page = html`<${StockList} />`;
  else if (sec === 'add') page = html`<${AddCar} />`;
  else if (sec === 'enquiries') page = html`<${Enquiries} />`;
  else if (sec === 'quotes' && parts[2]) page = html`<${QuoteBuilder} id=${parts[2]} />`;
  else if (sec === 'quotes') page = html`<${QuoteList} />`;
  else if (sec === 'workshop') page = html`<${Workshop} />`;
  else if (sec === 'customers') page = html`<${Customers} />`;
  else if (sec === 'stories') page = html`<${StoriesAdmin} />`;
  else if (sec === 'settings') page = html`<${Settings} />`;
  else page = html`<${Dashboard} />`;

  return html`
    <div class="o-mobile-bar">
      <span class="wm">UKSC OFFICE</span>
      <button class="btn btn-sm btn-gold" aria-expanded=${menu} onClick=${() => setMenu(!menu)}>${menu ? 'Close' : 'Menu'}</button>
    </div>
    <div class="office">
      <aside class=${'side' + (menu ? ' open' : '')} aria-label="Back office">
        <div class="brand"><div class="wm">UK<i>●</i>SPORTS<i>●</i>CARS</div><small>The office</small></div>
        <a class="btn btn-gold btn-sm add" href="/office/add/">+ Add a car</a>
        ${items.map(
          ([k, label, ico, cnt]) => html`<a href=${'/office/' + (k ? k + '/' : '')} aria-current=${sec === k ? 'page' : null}>
            <span class="lbl"><span class="ico" aria-hidden="true">${ico}</span>${label}</span>${cnt ? html`<span class="cnt">${cnt}</span>` : null}
          </a>`,
        )}
        <div class="sep"></div>
        <div class="foot">
          <a href="/">↗ View website</a>
          <button onClick=${() => { if (confirm('Put the demo back to how it started? Your changes in this browser will be cleared.')) { resetDemo(); toast('Demo reset'); } }}>Reset demo</button>
          <span style="color:#93a299;padding:6px 10px;font-size:13px">Signed in as Paul · ${fmtDate(todayISO(), { weekday: 'short', day: 'numeric', month: 'short' })}</span>
        </div>
      </aside>
      <section class="o-main">${page}</section>
    </div>`;
}
