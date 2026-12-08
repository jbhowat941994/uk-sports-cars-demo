// Public forms. In the demo they land in the back office (Enquiries) of this browser.
import { html, useState, uid, todayISO, addDays, fmtDate, carName, shrinkImage, BUSINESS } from '../lib.js';
import { update, getState } from '../store.js';
import { Field } from './ui.js';

const nowLocal = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

export function addEnquiry(data) {
  const id = uid('e');
  update((s) => {
    let cust = data.email && s.customers.find((c) => c.email.toLowerCase() === data.email.toLowerCase());
    if (!cust) {
      cust = { id: uid('cu'), name: data.name || 'Website visitor', town: data.town || '', email: data.email || '', phone: data.phone || '', tags: ['From website'], history: [] };
      s.customers.unshift(cust);
    }
    s.enquiries.unshift({ id, at: nowLocal(), status: data.type === 'viewing' ? 'booked' : 'new', customerId: cust.id, fresh: true, ...data });
    if (data.viewing) s.viewings.push({ id: uid('v'), at: data.viewing, carId: data.carId, name: data.name, customerId: cust.id, kind: data.viewKind || 'In person' });
  });
  return id;
}

function Done({ title, children, onAgain }) {
  return html`<div class="done-box" role="status">
    <div class="tickc">✓</div>
    <h3 style="font-size:28px;text-transform:uppercase">${title}</h3>
    <p>${children}</p>
    <p class="demo-note" style="text-align:left">Demo: this has just arrived in the back office. <a class="link" href="/office/enquiries/">Open Enquiries</a> to see it as Paul and Sam would.</p>
    ${onAgain ? html`<button class="btn btn-ghost" onClick=${onAgain}>Send another</button>` : null}
  </div>`;
}

const useForm = (init) => {
  const [v, setV] = useState(init);
  const bind = (k) => ({ value: v[k] ?? '', onInput: (e) => setV((o) => ({ ...o, [k]: e.target.value })) });
  return [v, setV, bind];
};

export function EnquiryForm({ car, onDone }) {
  const [v, , bind] = useForm({ name: '', email: '', phone: '', message: `Hello, I’m interested in the ${car.year || ''} ${carName(car)}. Is it still available?`, px: false, pxCar: '', pxMiles: '' });
  const [sent, setSent] = useState(false);
  const [px, setPx] = useState(false);
  if (sent) return html`<${Done} title="Thank you">We’ve got your message about the ${carName(car)}. Paul or Sam will be in touch shortly, usually the same day.<//>`;
  const submit = (e) => {
    e.preventDefault();
    addEnquiry({ type: 'car', carId: car.id, name: v.name, email: v.email, phone: v.phone, message: v.message, partex: px ? { car: v.pxCar, miles: v.pxMiles } : null });
    setSent(true);
    onDone && onDone();
  };
  return html`<form class="form" onSubmit=${submit}>
    <div class="two">
      <${Field} label="Your name"><input class="input" required autocomplete="name" ...${bind('name')} /><//>
      <${Field} label="Phone"><input class="input" type="tel" autocomplete="tel" ...${bind('phone')} /><//>
    </div>
    <${Field} label="Email"><input class="input" type="email" required autocomplete="email" ...${bind('email')} /><//>
    <${Field} label="Message"><textarea class="textarea" ...${bind('message')}></textarea><//>
    <label class="check"><input type="checkbox" checked=${px} onChange=${(e) => setPx(e.target.checked)} /> I have a car to part-exchange</label>
    ${px ? html`<div class="two"><${Field} label="Part-exchange car"><input class="input" placeholder="e.g. 2008 Porsche Cayman" ...${bind('pxCar')} /><//><${Field} label="Mileage"><input class="input" inputmode="numeric" ...${bind('pxMiles')} /><//></div>` : null}
    <button class="btn btn-gold btn-block" type="submit">Send enquiry</button>
    <small class="hint">Or call ${BUSINESS.phone}. We’ll only use your details to reply.</small>
  </form>`;
}

function slotsFrom(today, taken) {
  const out = [];
  let d = today;
  while (out.length < 5) {
    d = addDays(d, 1);
    const wd = new Date(d + 'T12:00:00').getDay();
    if (wd === 0 || wd === 6) continue;
    out.push({ day: d, times: ['10:00', '11:30', '14:00', '15:30'].filter((t) => !taken.has(`${d}T${t}`)) });
  }
  return out;
}

export function ViewingForm({ car }) {
  const [v, , bind] = useForm({ name: '', email: '', phone: '' });
  const [slot, setSlot] = useState(null);
  const [kind, setKind] = useState('In person');
  const [sent, setSent] = useState(false);
  const taken = new Set(getState().viewings.map((x) => x.at));
  const days = slotsFrom(todayISO(), taken);
  if (sent) return html`<${Done} title="Viewing booked">${kind === 'In person' ? 'See you' : 'We’ll video call you'} on ${fmtDate(slot.slice(0, 10), { weekday: 'long', day: 'numeric', month: 'long' })} at ${slot.slice(11)}. We’ll send a confirmation by email.<//>`;
  const submit = (e) => {
    e.preventDefault();
    if (!slot) return;
    addEnquiry({ type: 'viewing', carId: car.id, name: v.name, email: v.email, phone: v.phone, viewing: slot, viewKind: kind, message: `${kind} viewing booked from the website for ${fmtDate(slot.slice(0, 10), { weekday: 'long', day: 'numeric', month: 'short' })} at ${slot.slice(11)}.` });
    setSent(true);
  };
  return html`<form class="form" onSubmit=${submit}>
    <div class="chips" role="group" aria-label="Type of viewing">
      ${['In person', 'Video call'].map((k) => html`<button type="button" class="chip" aria-pressed=${kind === k} onClick=${() => setKind(k)}>${k}</button>`)}
    </div>
    <fieldset class="fieldset">
      <legend>Choose a time</legend>
      ${days.map(
        (d) => html`<div>
          <div style="font-weight:600;font-size:15px;margin-bottom:6px">${fmtDate(d.day, { weekday: 'long', day: 'numeric', month: 'short' })}</div>
          <div class="slots">${d.times.map((t) => html`<button type="button" class="slot" aria-pressed=${slot === `${d.day}T${t}`} onClick=${() => setSlot(`${d.day}T${t}`)}><b>${t}</b></button>`)}</div>
        </div>`,
      )}
    </fieldset>
    <div class="two">
      <${Field} label="Your name"><input class="input" required autocomplete="name" ...${bind('name')} /><//>
      <${Field} label="Phone"><input class="input" type="tel" required autocomplete="tel" ...${bind('phone')} /><//>
    </div>
    <${Field} label="Email"><input class="input" type="email" required autocomplete="email" ...${bind('email')} /><//>
    <button class="btn btn-gold btn-block" type="submit" disabled=${!slot}>${slot ? 'Book ' + fmtDate(slot.slice(0, 10), { weekday: 'short', day: 'numeric', month: 'short' }) + ' at ' + slot.slice(11) : 'Pick a time above'}</button>
  </form>`;
}

export function WantedForm() {
  const [v, setV, bind] = useForm({ name: '', email: '', phone: '', message: '' });
  const [sent, setSent] = useState(false);
  if (sent) return html`<${Done} title="You’re on the list" onAgain=${() => { setSent(false); setV({ name: '', email: '', phone: '', message: '' }); }}>We’ll be in touch as soon as we find one.<//>`;
  return html`<form class="form" onSubmit=${(e) => { e.preventDefault(); addEnquiry({ type: 'wanted', ...v }); setSent(true); }}>
    <${Field} label="What are you looking for?" hint="Model, years, colour, budget, anything that matters to you"><textarea class="textarea" required placeholder="e.g. Lotus Elan Sprint DHC, Gold Leaf or yellow, up to £45,000" ...${bind('message')}></textarea><//>
    <div class="two">
      <${Field} label="Your name"><input class="input" required autocomplete="name" ...${bind('name')} /><//>
      <${Field} label="Phone"><input class="input" type="tel" autocomplete="tel" ...${bind('phone')} /><//>
    </div>
    <${Field} label="Email"><input class="input" type="email" required autocomplete="email" ...${bind('email')} /><//>
    <button class="btn btn-gold btn-block" type="submit">Add me to the wanted list</button>
  </form>`;
}

const SERVICES = ['Annual service', 'MOT', 'Repair or diagnosis', 'Engine rebuild', 'Body work or respray', 'Re-trim', 'Restoration', 'Pre-purchase inspection'];

export function ServiceForm() {
  const [v, setV, bind] = useForm({ name: '', email: '', phone: '', car: '', reg: '', date: '', message: '' });
  const [jobs, setJobs] = useState(['Annual service']);
  const [courtesy, setCourtesy] = useState(false);
  const [collect, setCollect] = useState(false);
  const [sent, setSent] = useState(false);
  if (sent) return html`<${Done} title="Request received" onAgain=${() => setSent(false)}>We’ll come back to you with a date and a written quote to approve.<//>`;
  const toggle = (j) => setJobs((a) => (a.includes(j) ? a.filter((x) => x !== j) : [...a, j]));
  const submit = (e) => {
    e.preventDefault();
    addEnquiry({ type: 'service', name: v.name, email: v.email, phone: v.phone, message: v.message || `${jobs.join(', ')} for my ${v.car}.`, service: { car: v.car, reg: v.reg, jobs, date: v.date, courtesy, collect } });
    setSent(true);
  };
  return html`<form class="form" onSubmit=${submit}>
    <fieldset class="fieldset">
      <legend>What does it need?</legend>
      <div class="chips">${SERVICES.map((j) => html`<button type="button" class="chip" aria-pressed=${jobs.includes(j)} onClick=${() => toggle(j)}>${j}</button>`)}</div>
    </fieldset>
    <div class="two">
      <${Field} label="Your car"><input class="input" required placeholder="e.g. 1972 Lotus Elan Sprint" ...${bind('car')} /><//>
      <${Field} label="Registration"><input class="input" style="text-transform:uppercase" ...${bind('reg')} /><//>
    </div>
    <${Field} label="Preferred date"><input class="input" type="date" min=${todayISO()} ...${bind('date')} /><//>
    <div class="two">
      <label class="check"><input type="checkbox" checked=${courtesy} onChange=${(e) => setCourtesy(e.target.checked)} /> I’d like a courtesy car</label>
      <label class="check"><input type="checkbox" checked=${collect} onChange=${(e) => setCollect(e.target.checked)} /> Please collect and deliver</label>
    </div>
    <${Field} label="Anything else?"><textarea class="textarea" placeholder="Symptoms, history, questions" ...${bind('message')}></textarea><//>
    <div class="two">
      <${Field} label="Your name"><input class="input" required autocomplete="name" ...${bind('name')} /><//>
      <${Field} label="Phone"><input class="input" type="tel" required autocomplete="tel" ...${bind('phone')} /><//>
    </div>
    <${Field} label="Email"><input class="input" type="email" required autocomplete="email" ...${bind('email')} /><//>
    <button class="btn btn-gold btn-block" type="submit">Request a booking</button>
  </form>`;
}

export function SellForm() {
  const [v, setV, bind] = useForm({ name: '', email: '', phone: '', car: '', miles: '', message: '' });
  const [how, setHow] = useState('Sell it to you');
  const [condition, setCondition] = useState('Good, used regularly');
  const [photos, setPhotos] = useState([]);
  const [sent, setSent] = useState(false);
  const [over, setOver] = useState(false);
  if (sent) return html`<${Done} title="Thanks, we’ll call you" onAgain=${() => { setSent(false); setPhotos([]); }}>Paul or Sam will ring you for an informal chat about your ${v.car || 'car'}.<//>`;
  const addFiles = async (files) => {
    const list = [...files].filter((f) => f.type.startsWith('image/')).slice(0, 6 - photos.length);
    const out = [];
    for (const f of list) out.push(await shrinkImage(f, 700, 0.65));
    setPhotos((p) => [...p, ...out]);
  };
  const submit = (e) => {
    e.preventDefault();
    addEnquiry({ type: 'sell', name: v.name, email: v.email, phone: v.phone, message: v.message || `I’d like to talk about selling my ${v.car}.`, sell: { car: v.car, miles: v.miles, how, condition }, photos });
    setSent(true);
  };
  return html`<form class="form" onSubmit=${submit}>
    <fieldset class="fieldset">
      <legend>How would you like to sell?</legend>
      <div class="chips">${['Sell it to you', 'Commission sale', 'Part-exchange', 'Not sure yet'].map((k) => html`<button type="button" class="chip" aria-pressed=${how === k} onClick=${() => setHow(k)}>${k}</button>`)}</div>
    </fieldset>
    <div class="two">
      <${Field} label="Make, model and year"><input class="input" required placeholder="e.g. 1989 Lotus Esprit Turbo" ...${bind('car')} /><//>
      <${Field} label="Mileage"><input class="input" inputmode="numeric" ...${bind('miles')} /><//>
    </div>
    <${Field} label="Condition">
      <select class="select" value=${condition} onChange=${(e) => setCondition(e.target.value)}>
        ${['Concours', 'Good, used regularly', 'Tired but running', 'Needs recommissioning', 'Barn find or project'].map((c) => html`<option>${c}</option>`)}
      </select>
    <//>
    <div class=${'dropzone' + (over ? ' over' : '')}
      onDragOver=${(e) => { e.preventDefault(); setOver(true); }} onDragLeave=${() => setOver(false)}
      onDrop=${(e) => { e.preventDefault(); setOver(false); addFiles(e.dataTransfer.files); }}
      onClick=${(e) => e.currentTarget.querySelector('input').click()}>
      <input type="file" accept="image/*" multiple hidden onChange=${(e) => addFiles(e.target.files)} />
      <b>Add a few photos</b><br />Drop them here or tap to choose (up to 6)
    </div>
    ${photos.length ? html`<div class="photo-grid">${photos.map((p, i) => html`<div class="pg"><img src=${p} alt=${'Photo ' + (i + 1)} /><div class="ops"><span></span><button type="button" onClick=${() => setPhotos(photos.filter((_, j) => j !== i))}>Remove</button></div></div>`)}</div>` : null}
    <${Field} label="Tell us about it"><textarea class="textarea" placeholder="History, work done, why you’re selling" ...${bind('message')}></textarea><//>
    <div class="two">
      <${Field} label="Your name"><input class="input" required autocomplete="name" ...${bind('name')} /><//>
      <${Field} label="Phone"><input class="input" type="tel" required autocomplete="tel" ...${bind('phone')} /><//>
    </div>
    <${Field} label="Email"><input class="input" type="email" autocomplete="email" ...${bind('email')} /><//>
    <button class="btn btn-gold btn-block" type="submit">Send to Paul and Sam</button>
  </form>`;
}

export function OverseasForm() {
  const s = getState();
  const cars = s.cars.filter((c) => c.status === 'for-sale');
  const [v, , bind] = useForm({ name: '', email: '', phone: '', country: '', town: '', message: '' });
  const [carId, setCarId] = useState('');
  const [sent, setSent] = useState(false);
  if (sent) return html`<${Done} title="Quote on its way">We’ll email a door-to-door shipping quote, usually within a working day.<//>`;
  return html`<form class="form" onSubmit=${(e) => { e.preventDefault(); addEnquiry({ type: 'overseas', carId: carId || null, ...v, message: v.message || `Please quote delivery to ${v.town ? v.town + ', ' : ''}${v.country}.` }); setSent(true); }}>
    <${Field} label="Car">
      <select class="select" value=${carId} onChange=${(e) => setCarId(e.target.value)}>
        <option value="">Not decided yet</option>
        ${cars.map((c) => html`<option value=${c.id}>${c.year || ''} ${carName(c)}</option>`)}
      </select>
    <//>
    <div class="two">
      <${Field} label="Country"><input class="input" required ...${bind('country')} /><//>
      <${Field} label="Town or city"><input class="input" ...${bind('town')} /><//>
    </div>
    <div class="two">
      <${Field} label="Your name"><input class="input" required autocomplete="name" ...${bind('name')} /><//>
      <${Field} label="Phone"><input class="input" type="tel" autocomplete="tel" ...${bind('phone')} /><//>
    </div>
    <${Field} label="Email"><input class="input" type="email" required autocomplete="email" ...${bind('email')} /><//>
    <${Field} label="Questions"><textarea class="textarea" ...${bind('message')}></textarea><//>
    <button class="btn btn-gold btn-block" type="submit">Get a shipping quote</button>
  </form>`;
}

export function ContactForm() {
  const [v, setV, bind] = useForm({ name: '', email: '', phone: '', message: '' });
  const [sent, setSent] = useState(false);
  if (sent) return html`<${Done} title="Message sent" onAgain=${() => { setSent(false); setV({ name: '', email: '', phone: '', message: '' }); }}>Thank you. We’ll reply as soon as we can.<//>`;
  return html`<form class="form" onSubmit=${(e) => { e.preventDefault(); addEnquiry({ type: 'general', ...v }); setSent(true); }}>
    <div class="two">
      <${Field} label="Your name"><input class="input" required autocomplete="name" ...${bind('name')} /><//>
      <${Field} label="Phone"><input class="input" type="tel" autocomplete="tel" ...${bind('phone')} /><//>
    </div>
    <${Field} label="Email"><input class="input" type="email" required autocomplete="email" ...${bind('email')} /><//>
    <${Field} label="Message"><textarea class="textarea" required ...${bind('message')}></textarea><//>
    <button class="btn btn-gold btn-block" type="submit">Send message</button>
  </form>`;
}
