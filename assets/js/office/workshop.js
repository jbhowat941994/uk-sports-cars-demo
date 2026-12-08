// Workshop scheduler: a week board of bays, with drag and drop, viewings and the courtesy car.
import { html, useState, useEffect, useRoute, navigate, carName, fmtDate, todayISO, addDays, mondayOf, daysBetween, gbp, uid, toast } from '../lib.js';
import { useStore, update, getState } from '../store.js';
import { OTop } from './shell.js';
import { Modal, Field, Switch } from '../public/ui.js';

export const BAYS = [
  { id: 'ramp1', label: 'Ramp 1', sub: 'Servicing & MOT' },
  { id: 'ramp2', label: 'Ramp 2', sub: 'Restoration' },
  { id: 'body', label: 'Body shop', sub: 'Paint & panel' },
  { id: 'prep', label: 'Prep & valet', sub: 'Stock preparation' },
  { id: 'trim', label: 'Trim shop', sub: 'Seats, hoods, interiors' },
];
export const JOB_TYPES = {
  service: { label: 'Service' }, mot: { label: 'MOT' }, restoration: { label: 'Restoration' }, body: { label: 'Body & paint' }, prep: { label: 'Stock prep' }, trim: { label: 'Trim' },
};
export const JOB_STATUS = { booked: ['Booked', 'grey'], progress: ['In progress', 'blue'], parts: ['Waiting for parts', 'gold'], done: ['Done', 'green'] };
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

const jobLabel = (j, s) => {
  const car = j.carId && s.cars.find((c) => c.id === j.carId);
  return car ? `${car.year || ''} ${carName(car)}`.trim() : j.vehicle || 'Vehicle';
};
const custName = (j, s) => (s.customers.find((c) => c.id === j.customerId) || {}).name;

function JobDrawer({ job, onClose }) {
  const s = useStore();
  const j = s.jobs.find((x) => x.id === job);
  if (!j) return null;
  const car = j.carId && s.cars.find((c) => c.id === j.carId);
  const set = (fn) => update((st) => fn(st.jobs.find((x) => x.id === j.id), st));
  const done = (j.checklist || []).filter((c) => c[1]).length;
  const markDone = () => {
    update((st) => {
      const x = st.jobs.find((y) => y.id === j.id);
      x.status = 'done';
      if (x.carId) {
        const c = st.cars.find((y) => y.id === x.carId);
        const amount = Math.round((x.hoursLogged || x.hoursQuoted || 0) * st.settings.labourRate + (Number(x.parts) || 0));
        c.prep = [...(c.prep || []), { item: `Workshop: ${x.title}`, amount }];
      }
    });
    toast(car ? `Done. ${gbp(Math.round((j.hoursLogged || j.hoursQuoted || 0) * s.settings.labourRate + (Number(j.parts) || 0)))} added to the ${carName(car)}’s prep costs.` : 'Marked as done. The customer can be told their car is ready.');
  };
  return html`<div class="drawer-back" onClick=${onClose}></div>
    <aside class="drawer" role="dialog" aria-label="Job">
      <div class="dh">
        <div><span class=${'pill ' + JOB_STATUS[j.status][1]}>${JOB_STATUS[j.status][0]}</span><h3 style="margin-top:6px">${j.title}</h3><div class="hint">${jobLabel(j, s)}${custName(j, s) ? ' · ' + custName(j, s) : car ? ' · stock car' : ''}</div></div>
        <button class="x" aria-label="Close" onClick=${onClose}>×</button>
      </div>
      <div class="db o-form">
        <div class="two">
          <${Field} label="Bay"><select class="select" value=${j.bay} onChange=${(e) => set((x) => (x.bay = e.target.value))}>${BAYS.map((b) => html`<option value=${b.id}>${b.label}</option>`)}</select><//>
          <${Field} label="Status"><select class="select" value=${j.status} onChange=${(e) => set((x) => (x.status = e.target.value))}>${Object.entries(JOB_STATUS).map(([k, [l]]) => html`<option value=${k}>${l}</option>`)}</select><//>
        </div>
        <div class="two">
          <${Field} label="Starts"><input class="input" type="date" value=${j.start} onChange=${(e) => set((x) => (x.start = e.target.value))} /><//>
          <${Field} label="Days"><input class="input" type="number" min="1" max="20" value=${j.days} onChange=${(e) => set((x) => (x.days = Math.max(1, +e.target.value || 1)))} /><//>
        </div>
        <div>
          <div style="display:flex;justify-content:space-between;font-weight:600;font-size:15px"><span>Hours</span><span>${j.hoursLogged || 0} logged of ${j.hoursQuoted || 0} quoted</span></div>
          <div class="progress" style="margin:8px 0"><i style=${`width:${Math.min(100, ((j.hoursLogged || 0) / (j.hoursQuoted || 1)) * 100)}%`}></i></div>
          <div class="btn-row"><button class="btn btn-sm btn-line" onClick=${() => set((x) => (x.hoursLogged = (x.hoursLogged || 0) + 0.5))}>+ ½ hour</button><button class="btn btn-sm btn-line" onClick=${() => set((x) => (x.hoursLogged = (x.hoursLogged || 0) + 1))}>+ 1 hour</button></div>
        </div>
        <div>
          <div style="font-weight:600;font-size:15px;margin-bottom:6px">Checklist · ${done}/${(j.checklist || []).length}</div>
          <ul class="checklist">${(j.checklist || []).map((c, i) => html`<li><label class="check"><input type="checkbox" checked=${c[1]} onChange=${(e) => set((x) => (x.checklist[i][1] = e.target.checked))} /> ${c[0]}</label></li>`)}</ul>
          <form style="display:flex;gap:6px;margin-top:8px" onSubmit=${(e) => { e.preventDefault(); const v = e.target.item.value.trim(); if (v) set((x) => (x.checklist = [...(x.checklist || []), [v, false]])); e.target.reset(); }}>
            <input name="item" class="input" placeholder="Add a step" aria-label="Add a checklist step" /><button class="btn btn-sm btn-line">Add</button>
          </form>
        </div>
        <div class="two">
          <${Field} label="Parts (£)"><input class="input" inputmode="numeric" value=${j.parts || ''} onChange=${(e) => set((x) => (x.parts = Number(e.target.value) || 0))} /><//>
          <div class="field"><span>Courtesy car</span><${Switch} label="Courtesy car" checked=${!!j.courtesy} onChange=${(v) => set((x) => (x.courtesy = v))} /></div>
        </div>
        <${Field} label="Notes"><textarea class="textarea" style="min-height:70px" value=${j.note || ''} onChange=${(e) => set((x) => (x.note = e.target.value))}></textarea><//>
        ${j.quoteId ? html`<a class="link" href=${'/office/quotes/' + j.quoteId + '/'}>Open the quote for this job</a>` : null}
        ${car ? html`<a class="link" href=${'/office/stock/' + car.id + '/'}>Open the ${carName(car)} in stock</a>` : null}
      </div>
      <div class="df">
        <button class="btn btn-sm btn-ghost" onClick=${() => { update((st) => { st.jobs = st.jobs.filter((x) => x.id !== j.id); }); onClose(); toast('Job removed'); }}>Delete</button>
        ${j.status !== 'done' ? html`<button class="btn btn-sm btn-gold" onClick=${markDone}>Mark as done</button>` : null}
      </div>
    </aside>`;
}

export function NewJob({ init, onClose }) {
  const s = getState();
  const stock = s.cars.filter((c) => c.status !== 'sold');
  const [f, setF] = useState({ forStock: !!init.carId, carId: init.carId || stock[0]?.id, vehicle: '', customerId: s.customers[0].id, title: init.title || '', type: init.type || (init.carId ? 'prep' : 'service'), bay: init.bay || 'ramp1', start: init.start || todayISO(), days: init.days || 1, hours: init.hours || 2, courtesy: false, quoteId: init.quoteId || null });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const save = () => {
    const id = uid('j');
    update((st) => {
      st.jobs.push({ id, bay: f.bay, start: f.start, days: Math.max(1, +f.days || 1), type: f.type, title: f.title || JOB_TYPES[f.type].label, carId: f.forStock ? f.carId : null, vehicle: f.forStock ? null : f.vehicle || init.vehicle || 'Customer car', customerId: f.forStock ? null : init.customerId || f.customerId, status: 'booked', hoursQuoted: +f.hours || 0, hoursLogged: 0, courtesy: f.courtesy, checklist: [], quoteId: f.quoteId });
      if (f.quoteId) {
        const q = st.quotes.find((x) => x.id === f.quoteId);
        if (q) q.jobIds = [...(q.jobIds || []), id];
      }
    });
    toast(`Booked into ${BAYS.find((b) => b.id === f.bay).label} on ${fmtDate(f.start, { weekday: 'long', day: 'numeric', month: 'short' })}`);
    onClose(id);
  };
  return html`<${Modal} title="Book a job" onClose=${() => onClose(null)} footer=${html`<button class="btn btn-ghost" onClick=${() => onClose(null)}>Cancel</button><button class="btn btn-gold" onClick=${save}>Book it in</button>`}>
    <div class="o-form">
      ${init.vehicle ? html`<div class="callout">${init.vehicle}${init.customerId ? ' · ' + (s.customers.find((c) => c.id === init.customerId) || {}).name : ''}</div>` : html`
        <div class="chips">
          <button type="button" class="chip" aria-pressed=${!f.forStock} onClick=${() => setF({ ...f, forStock: false, type: 'service' })}>Customer’s car</button>
          <button type="button" class="chip" aria-pressed=${f.forStock} onClick=${() => setF({ ...f, forStock: true, type: 'prep' })}>Stock car</button>
        </div>
        ${f.forStock
          ? html`<${Field} label="Stock car"><select class="select" value=${f.carId} onChange=${set('carId')}>${stock.map((c) => html`<option value=${c.id}>${c.year || ''} ${carName(c)}</option>`)}</select><//>`
          : html`<div class="two"><${Field} label="Vehicle"><input class="input" placeholder="e.g. 1972 Lotus Elan Sprint" value=${f.vehicle} onInput=${set('vehicle')} /><//><${Field} label="Customer"><select class="select" value=${f.customerId} onChange=${set('customerId')}>${s.customers.map((c) => html`<option value=${c.id}>${c.name}</option>`)}</select><//></div>`}`}
      <div class="two">
        <${Field} label="Job"><input class="input" placeholder="e.g. Annual service" value=${f.title} onInput=${set('title')} /><//>
        <${Field} label="Type"><select class="select" value=${f.type} onChange=${set('type')}>${Object.entries(JOB_TYPES).map(([k, v]) => html`<option value=${k}>${v.label}</option>`)}</select><//>
      </div>
      <div class="four">
        <${Field} label="Bay"><select class="select" value=${f.bay} onChange=${set('bay')}>${BAYS.map((b) => html`<option value=${b.id}>${b.label}</option>`)}</select><//>
        <${Field} label="Start"><input class="input" type="date" value=${f.start} onInput=${set('start')} /><//>
        <${Field} label="Days"><input class="input" type="number" min="1" value=${f.days} onInput=${set('days')} /><//>
        <${Field} label="Hours"><input class="input" type="number" min="0" step="0.5" value=${f.hours} onInput=${set('hours')} /><//>
      </div>
      <label class="check"><input type="checkbox" checked=${f.courtesy} onChange=${set('courtesy')} /> Courtesy car needed</label>
    </div>
  <//>`;
}

// One row of the board: five day cells to drop or click on, with the jobs laid over them.
function Lane({ bay, children, click = true, mon, today, overCell, setOverCell, drop, onCell }) {
  return html`<div class="lane">
    <div class="cells">${DAYS.map((_, i) => {
      const key = bay + i;
      const d = addDays(mon, i);
      return html`<div class=${(d === today ? 'today ' : '') + (overCell === key ? 'over ' : '') + (click ? 'click' : '')}
        onDragOver=${click ? (e) => { e.preventDefault(); if (overCell !== key) setOverCell(key); } : null}
        onDragLeave=${click ? () => setOverCell((k) => (k === key ? null : k)) : null}
        onDrop=${click ? (e) => { e.preventDefault(); drop(bay, i, e.dataTransfer.getData('text/plain')); } : null}
        onClick=${click ? () => onCell(bay, d) : null}
        title=${click ? 'Click to book a job here' : ''}></div>`;
    })}</div>
    <div class="jobs">${children}</div>
  </div>`;
}

export function Workshop() {
  const s = useStore();
  const { query } = useRoute();
  const today = todayISO();
  const mon = query.get('week') || mondayOf(today);
  const fri = addDays(mon, 4);
  const openJob = query.get('job');
  const [newJob, setNewJob] = useState(query.get('new') ? { carId: query.get('new'), type: 'prep', bay: 'prep' } : null);
  const [overCell, setOverCell] = useState(null);
  const [dragId, setDragId] = useState(null);
  const setQ = (k, v) => {
    const p = new URLSearchParams(location.search);
    v ? p.set(k, v) : p.delete(k);
    navigate('/office/workshop/' + (p.toString() ? '?' + p : ''), { replace: true });
  };
  useEffect(() => {
    if (openJob) {
      const j = getState().jobs.find((x) => x.id === openJob);
      if (j && (j.start > fri || addDays(j.start, j.days - 1) < mon)) setQ('week', mondayOf(j.start));
    }
  }, [openJob]);
  const inWeek = (start, days) => start <= fri && addDays(start, days - 1) >= mon;
  const place = (start, days) => {
    const a = Math.max(0, daysBetween(mon, start));
    const b = Math.min(4, daysBetween(mon, start) + days - 1);
    return { col: a + 1, span: b - a + 1, cont: daysBetween(mon, start) + days - 1 > 4, before: daysBetween(mon, start) < 0 };
  };
  const drop = (bay, col, fromDrag) => {
    const id = fromDrag || dragId;
    setOverCell(null);
    setDragId(null);
    if (!id) return;
    const day = addDays(mon, col);
    update((st) => {
      const j = st.jobs.find((x) => x.id === id);
      j.bay = bay;
      j.start = day;
    });
    toast(`Moved to ${BAYS.find((b) => b.id === bay).label}, ${fmtDate(day, { weekday: 'long', day: 'numeric', month: 'short' })}`);
  };
  const weekJobs = s.jobs.filter((j) => inWeek(j.start, j.days));
  const hoursBooked = weekJobs.reduce((a, j) => a + (j.hoursQuoted || 0) * (place(j.start, j.days).span / j.days), 0);
  const viewings = s.viewings.filter((v) => v.at.slice(0, 10) >= mon && v.at.slice(0, 10) <= fri);
  const courtesy = weekJobs.filter((j) => j.courtesy);

  const lane = { mon, today, overCell, setOverCell, drop, onCell: (bay, d) => setNewJob({ bay, start: d }) };

  return html`
    <${OTop} title="Workshop" sub=${`Week of ${fmtDate(mon, { day: 'numeric', month: 'long', year: 'numeric' })} · ${weekJobs.length} jobs · about ${Math.round(hoursBooked)} hours booked`}>
      <button class="btn btn-sm btn-line" aria-label="Previous week" onClick=${() => setQ('week', addDays(mon, -7))}>‹ Week</button>
      <button class="btn btn-sm btn-line" onClick=${() => setQ('week', null)}>This week</button>
      <button class="btn btn-sm btn-line" aria-label="Next week" onClick=${() => setQ('week', addDays(mon, 7))}>Week ›</button>
      <button class="btn btn-sm btn-gold" onClick=${() => setNewJob({ start: today < mon ? mon : today })}>+ Book a job</button>
    <//>
    <div class="legend" style="margin-bottom:12px">
      ${[['service', 'Service & MOT', '#2f7a4b', '#e3f1e7'], ['restoration', 'Restoration', '#b9851d', '#faefd6'], ['body', 'Body & paint', '#a5463a', '#f6e1dc'], ['prep', 'Stock prep', '#3f6f93', '#e4ecf3'], ['trim', 'Trim', '#74508f', '#ece4f2']].map(
        ([k, l, c, bg]) => html`<span><i style=${`border-color:${c};background:${bg}`}></i>${l}</span>`,
      )}
      <span class="hint">Drag a job to move it. Click an empty space to book one.</span>
    </div>
    <div class=${"sched" + (dragId ? " dragging" : "")}>
      <div class="sched-grid">
        <div class="sched-row headrow"><div class="bay"></div><div class="days-head">${DAYS.map((d, i) => html`<div class=${addDays(mon, i) === today ? 'today' : ''}>${d} ${fmtDate(addDays(mon, i), { day: 'numeric', month: 'short' })}</div>`)}</div></div>
        ${BAYS.map((b) => html`<div class="sched-row">
          <div class="bay">${b.label}<small>${b.sub}</small></div>
          <${Lane} bay=${b.id} ...${lane}>
            ${weekJobs.filter((j) => j.bay === b.id).sort((x, y) => x.start.localeCompare(y.start)).map((j) => {
              const p = place(j.start, j.days);
              return html`<button key=${j.id} class=${`job ${j.type}${j.status === 'done' ? ' done' : ''}${dragId === j.id ? ' dragging' : ''}`} style=${`grid-column:${p.col} / span ${p.span}`}
                draggable="true" onDragStart=${(e) => { e.dataTransfer.setData('text/plain', j.id); e.dataTransfer.effectAllowed = 'move'; setTimeout(() => setDragId(j.id), 0); }} onDragEnd=${() => { setDragId(null); setOverCell(null); }}
                onClick=${() => setQ('job', j.id)}>
                <b>${p.before ? '← ' : ''}${jobLabel(j, s)}${p.cont ? ' →' : ''}</b>
                <span>${j.title}${custName(j, s) ? ' · ' + custName(j, s) : j.carId ? ' · stock' : ''}</span>
                <span class="st">${JOB_STATUS[j.status][0]}${j.courtesy ? ' · courtesy car' : ''}${j.checklist?.length ? ` · ${j.checklist.filter((c) => c[1]).length}/${j.checklist.length}` : ''}</span>
              </button>`;
            })}
          <//>
        </div>`)}
        <div class="sched-row">
          <div class="bay">Viewings<small>Booked from the website</small></div>
          <${Lane} bay="viewings" click=${false} ...${lane}>
            ${viewings.sort((a, b) => a.at.localeCompare(b.at)).map((v) => {
              const car = s.cars.find((c) => c.id === v.carId);
              return html`<a class="job viewing" style=${`grid-column:${daysBetween(mon, v.at.slice(0, 10)) + 1} / span 1;text-decoration:none;color:inherit`} href=${car ? '/office/stock/' + car.id + '/' : '#'}>
                <b>${v.at.slice(11, 16)} · ${v.name}</b><span>${car ? carName(car) : ''}</span><span class="st">${v.kind}</span>
              </a>`;
            })}
          <//>
        </div>
        <div class="sched-row">
          <div class="bay">Courtesy car</div>
          <${Lane} bay="courtesy" click=${false} ...${lane}>
            ${courtesy.map((j) => {
              const p = place(j.start, j.days);
              return html`<div class="job courtesy" style=${`grid-column:${p.col} / span ${p.span}`}><b>Out with ${custName(j, s) || 'customer'}</b><span>${jobLabel(j, s)}</span></div>`;
            })}
          <//>
        </div>
      </div>
    </div>
    <p class="hint" style="margin-top:10px">Jobs here are made up for the demo. Stock prep jobs feed their labour and parts into that car’s costs when they’re marked done.</p>
    ${openJob ? html`<${JobDrawer} job=${openJob} onClose=${() => setQ('job', null)} />` : null}
    ${newJob ? html`<${NewJob} init=${newJob} onClose=${(id) => { setNewJob(null); if (id) setQ('job', id); }} />` : null}`;
}
