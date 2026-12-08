import { html, small, gbp, carName, fmtDate, todayISO, daysBetween, mondayOf, addDays } from '../lib.js';
import { useStore } from '../store.js';
import { OTop } from './shell.js';
import { quoteTotals } from './quotedoc.js';
import { BAYS, JOB_TYPES, JOB_STATUS } from './workshop.js';
import { ENQ_TYPES } from './enquiries.js';

const money = (n) => (n >= 1e6 ? '£' + (n / 1e6).toFixed(2) + 'm' : gbp(Math.round(n / 1000)) + 'k');

export function Dashboard() {
  const s = useStore();
  const today = todayISO();
  const mon = mondayOf(today);
  const fri = addDays(mon, 4);
  const live = s.cars.filter((c) => c.status === 'for-sale' || c.status === 'reserved');
  const atAsking = live.reduce((a, c) => a + (c.price || 0), 0);
  const atCost = live.reduce((a, c) => a + (c.cost || 0) + (c.prep || []).reduce((x, p) => x + p.amount, 0), 0);
  const newEnq = s.enquiries.filter((e) => e.status === 'new');
  const weekJobs = s.jobs.filter((j) => j.start <= fri && addDays(j.start, j.days - 1) >= mon);
  const todayJobs = s.jobs.filter((j) => j.start <= today && addDays(j.start, j.days - 1) >= today);
  const sentQuotes = s.quotes.filter((q) => q.status === 'sent');
  const sentValue = sentQuotes.reduce((a, q) => a + quoteTotals(q, s.settings).total, 0);
  const viewings = s.viewings.filter((v) => v.at.slice(0, 10) >= today).sort((a, b) => a.at.localeCompare(b.at)).slice(0, 5);
  const carOf = (id) => s.cars.find((c) => c.id === id);
  const longest = live.map((c) => ({ c, d: daysBetween(c.listed, today) })).sort((a, b) => b.d - a.d).slice(0, 4);
  const mostViewed = [...live].sort((a, b) => b.views - a.views).slice(0, 4);
  const hour = new Date().getHours();

  return html`
    <${OTop} title=${hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'} sub=${fmtDate(today, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ' · everything in one place'}>
      <a class="btn btn-sm btn-gold" href="/office/add/">+ Add a car</a>
      <a class="btn btn-sm btn-green" href="/office/quotes/new/">New quote</a>
      <a class="btn btn-sm btn-line" href="/office/workshop/">Workshop board</a>
    <//>
    <div class="kpis">
      <a class="kpi" href="/office/stock/"><div class="k">Cars for sale</div><div class="v">${live.length}</div><div class="s">${s.cars.filter((c) => c.status === 'coming').length} coming soon</div></a>
      <a class="kpi" href="/office/stock/"><div class="k">Stock at asking</div><div class="v">${money(atAsking)}</div><div class="s">${money(atCost)} in, with prep</div></a>
      <a class="kpi" href="/office/enquiries/"><div class="k">New enquiries</div><div class="v">${newEnq.length}</div><div class="s">${s.enquiries.length} in the inbox</div></a>
      <a class="kpi" href="/office/workshop/"><div class="k">Workshop this week</div><div class="v">${weekJobs.length}</div><div class="s">${weekJobs.filter((j) => j.type === 'prep').length} stock prep · ${weekJobs.filter((j) => j.type !== 'prep').length} customer</div></a>
      <a class="kpi" href="/office/quotes/"><div class="k">Quotes out</div><div class="v">${sentQuotes.length}</div><div class="s">${gbp(sentValue)} waiting for a yes</div></a>
    </div>
    <div class="dash">
      <div class="o-grid">
        <div class="o-card">
          <h2>New enquiries <a href="/office/enquiries/">Open inbox</a></h2>
          <div class="list">
            ${newEnq.length ? newEnq.slice(0, 5).map((e) => {
              const car = carOf(e.carId);
              return html`<a class="li" href=${'/office/enquiries/?id=' + e.id}>
                ${car ? html`<img src=${small(car.images[0])} alt="" />` : html`<span style="width:64px;height:43px;border-radius:4px;background:#f2efe4;display:grid;place-items:center;flex:none">✉</span>`}
                <span class="t"><b>${e.name}${car ? ' · ' + carName(car) : ''}</b><span>${ENQ_TYPES[e.type] || e.type} · ${fmtDate(e.at.slice(0, 10), { day: 'numeric', month: 'short' })} ${e.at.slice(11, 16)}</span></span>
                <span class="pill gold">New</span>
              </a>`;
            }) : html`<p class="hint">All caught up.</p>`}
          </div>
        </div>
        <div class="o-card">
          <h2>In the workshop today <a href="/office/workshop/">See the week</a></h2>
          <div class="list">
            ${todayJobs.length ? todayJobs.map((j) => {
              const car = carOf(j.carId);
              return html`<a class="li" href=${'/office/workshop/?job=' + j.id}>
                <span class=${'job ' + j.type} style="margin:0;width:10px;height:38px;padding:0;flex:none;cursor:pointer"></span>
                <span class="t"><b>${car ? `${car.year || ''} ${carName(car)}` : j.vehicle} · ${j.title}</b><span>${BAYS.find((b) => b.id === j.bay)?.label} · ${JOB_TYPES[j.type]?.label}${j.courtesy ? ' · courtesy car out' : ''}</span></span>
                <span class=${'pill ' + JOB_STATUS[j.status][1]}>${JOB_STATUS[j.status][0]}</span>
              </a>`;
            }) : html`<p class="hint">Nothing booked today.</p>`}
          </div>
        </div>
      </div>
      <div class="o-grid">
        <div class="o-card">
          <h2>Viewings coming up</h2>
          <div class="list">
            ${viewings.length ? viewings.map((v) => {
              const car = carOf(v.carId);
              return html`<div class="li">
                ${car ? html`<img src=${small(car.images[0])} alt="" />` : null}
                <span class="t"><b>${fmtDate(v.at.slice(0, 10), { weekday: 'short', day: 'numeric', month: 'short' })}, ${v.at.slice(11, 16)} · ${v.name}</b><span>${car ? carName(car) : ''} · ${v.kind}</span></span>
              </div>`;
            }) : html`<p class="hint">No viewings booked.</p>`}
          </div>
        </div>
        <div class="o-card">
          <h2>Most viewed online <span class="pill grey">this month</span></h2>
          <div class="list">${mostViewed.map((c) => html`<a class="li" href=${'/office/stock/' + c.id + '/'}><img src=${small(c.images[0])} alt="" /><span class="t"><b>${carName(c)}</b><span>${c.views} views · ${gbp(c.price)}</span></span></a>`)}</div>
        </div>
        <div class="o-card">
          <h2>Longest in stock</h2>
          <div class="list">${longest.map(({ c, d }) => html`<a class="li" href=${'/office/stock/' + c.id + '/'}><img src=${small(c.images[0])} alt="" /><span class="t"><b>${carName(c)}</b><span>${d} days · ${gbp(c.price)}</span></span></a>`)}</div>
        </div>
        <p class="hint">Costs, days in stock, views, customers, quotes and jobs are made up for the demo. The cars, photos and prices are from your website.</p>
      </div>
    </div>`;
}
