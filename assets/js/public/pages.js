import { html, useState, carName, carUrl, big, BUSINESS } from '../lib.js';
import { useStore, update, carById, decorated, getState } from '../store.js';
import { ServiceForm, SellForm, OverseasForm, ContactForm } from './forms.js';
import { StoryCard } from './home.js';
import { QuoteDoc, quoteTotals } from '../office/quotedoc.js';

const PageHead = ({ crumb, title, children }) => html`
  <section class="page-head"><div class="wrap">
    <div class="crumbs"><a href="/">Home</a> / ${crumb || title}</div>
    <h1>${title}</h1>${children ? html`<p>${children}</p>` : null}
  </div></section>`;

export function Servicing() {
  const s = useStore();
  const restored = s.cars.find((c) => c.restored);
  return html`
    <${PageHead} title="Servicing">From small repairs to full restorations, in fully equipped workshops and a busy body shop in Wingham.<//>
    <section class="section">
      <div class="wrap">
        <div class="svc-list">
          <div><b>Servicing & MOTs</b><span>Annual services and MOTs for Lotus, Caterham and classic sports cars, by people who know them.</span></div>
          <div><b>Engine rebuilds</b><span>Rebuilt and set up by specialists who know these engines.</span></div>
          <div><b>Body shop</b><span>From minor blemishes and body repairs to complete resprays, at competitive rates.</span></div>
          <div><b>Re-trims</b><span>Seats, hoods and interiors, including bespoke VW camper interiors.</span></div>
          <div><b>Restorations</b><span>Chassis-up rebuilds, like the ${restored ? restored.year + ' Split Screen' : 'Split Screen'} in our showroom.</span></div>
          <div><b>Courtesy car & delivery</b><span>A courtesy car for longer jobs, and collection and delivery if you need it.</span></div>
        </div>
      </div>
    </section>
    <section class="section paper">
      <div class="wrap cols2">
        <div>
          <p class="eyebrow">Book your car in</p>
          <h2 style="font-size:44px;text-transform:uppercase">Tell us what it needs</h2>
          <p class="lede">Choose a date that suits you. We’ll confirm it and send a written quote to approve before we start, so there are no surprises.</p>
          <ul class="ticks">
            <li>Approve your quote online with one click</li>
            <li>We’ll let you know when your car is ready</li>
            <li>Your car’s service history kept on file</li>
          </ul>
          ${restored ? html`<img class="cover" style="border-radius:6px;margin-top:20px;aspect-ratio:3/2;object-fit:cover" src=${big(restored.images[0])} alt="The Split Screen restored in our workshops" loading="lazy" />` : null}
        </div>
        <div class="panel"><${ServiceForm} /></div>
      </div>
    </section>`;
}

export function Selling() {
  const s = useStore();
  return html`
    <${PageHead} title="Selling Your Car">We buy cars for cash in any condition, from barn finds to concours examples, and handle commission sales on most classic and modern sports cars.<//>
    <section class="section">
      <div class="wrap">
        <ol class="steps">
          <li><b>Tell us about it</b><span>A few details and photos below, or simply pick up the phone.</span></li>
          <li><b>We call you</b><span>An informal chat with Paul or Sam. Family run, no call centres.</span></li>
          <li><b>We take a look</b><span>We arrange a time to see the car and talk through your options.</span></li>
          <li><b>Sold</b><span>Bought by us for cash, or sold on commission to our buyers.</span></li>
        </ol>
      </div>
    </section>
    <section class="section paper">
      <div class="wrap cols2">
        <div>
          <p class="eyebrow">Your car wanted</p>
          <h2 style="font-size:44px;text-transform:uppercase">What we’re looking for</h2>
          <p class="lede">We’re always keen to hear about classic and modern sports cars, especially:</p>
          <ul class="wanted-list">${s.settings.wanted.map((w) => html`<li>${w}</li>`)}</ul>
          <p style="margin-top:22px">Prefer to talk? Call <a class="link" href=${'tel:' + BUSINESS.tel}>${BUSINESS.phone}</a> or email <a class="link" href=${'mailto:' + BUSINESS.email}>${BUSINESS.email}</a>.</p>
        </div>
        <div class="panel"><${SellForm} /></div>
      </div>
    </section>`;
}

const COUNTRIES = ['Ireland', 'USA', 'Australia', 'New Zealand', 'Thailand', 'Japan', 'Hong Kong', 'All of Europe'];

export function Overseas() {
  return html`
    <${PageHead} title="Overseas">We’ve been shipping cars around the world for over thirty years, with our own transport team taking cars to UK ports or straight to your door.<//>
    <section class="section dark">
      <div class="wrap">
        <div class="big-stats">
          <div><b>30+</b><span>years shipping cars overseas</span></div>
          <div><b>20 min</b><span>from the Port of Dover</span></div>
          <div><b>30 min</b><span>from the Channel Tunnel</span></div>
        </div>
        <h2 style="font-size:32px;text-transform:uppercase;margin-top:44px">Where our cars have gone</h2>
        <div class="country-list">${COUNTRIES.map((c) => html`<span>${c}</span>`)}</div>
      </div>
    </section>
    <section class="section paper">
      <div class="wrap cols2">
        <div>
          <p class="eyebrow">Shipping quote</p>
          <h2 style="font-size:44px;text-transform:uppercase">Buying from abroad</h2>
          <ul class="ticks">
            <li>Prompt, regular worldwide delivery at competitive rates</li>
            <li>Our in-house transport team delivers to UK ports or direct to your address</li>
            <li>Fast access to Europe through Dover and the Channel Tunnel</li>
          </ul>
        </div>
        <div class="panel"><${OverseasForm} /></div>
      </div>
    </section>`;
}

export function Contact() {
  const s = useStore();
  const q = encodeURIComponent('Wingham Industrial Estate, Goodnestone Road, Wingham, Canterbury CT3 1AR');
  return html`
    <${PageHead} title="Contact">Ask for Paul or Sam Clugston, who handle all our classic and sports cars as well as Lotus and Caterhams.<//>
    <section class="section">
      <div class="wrap cols2">
        <div>
          <dl class="kv">
            <dt>Phone</dt><dd><a class="link" href=${'tel:' + BUSINESS.tel}>${BUSINESS.phone}</a></dd>
            <dt>Email</dt><dd><a class="link" href=${'mailto:' + BUSINESS.email}>${BUSINESS.email}</a></dd>
            <dt>Address</dt><dd>${BUSINESS.address.map((l) => html`${l}<br />`)}</dd>
            <dt>Hours</dt><dd>${s.settings.hours.map((h) => html`${h}<br />`)}</dd>
          </dl>
          <iframe class="map" title="Map showing UK Sports Cars in Wingham" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src=${`https://www.google.com/maps?q=${q}&output=embed`}></iframe>
          <p class="hint" style="margin-top:8px">About 20 minutes from Dover and 30 from the Channel Tunnel.</p>
        </div>
        <div class="panel"><h2 style="font-size:32px;text-transform:uppercase">Send us a message</h2><${ContactForm} /></div>
      </div>
    </section>`;
}

export function Stories() {
  const s = useStore();
  const cars = decorated(s.cars);
  return html`
    <${PageHead} title="Stories">Handovers, restorations, and cars that came home.<//>
    <section class="section"><div class="wrap"><div class="stories">${s.stories.map((st) => html`<${StoryCard} st=${st} cars=${cars} />`)}</div></div></section>`;
}

export function PublicQuote({ id }) {
  const s = useStore();
  const q = s.quotes.find((x) => x.id === id || x.no === id);
  const [done, setDone] = useState(false);
  if (!q) return html`<${NotFound} />`;
  const accept = () => {
    update((st) => {
      const x = st.quotes.find((y) => y.id === q.id);
      x.status = 'accepted';
      x.acceptedAt = new Date().toISOString().slice(0, 10);
      x.acceptedOnline = true;
    });
    setDone(true);
  };
  return html`<section class="section"><div class="wrap quote-public">
    <p class="demo-note">Demo: this is the page your customer sees when you send a quote. They can accept it here, and it updates in your back office straight away.</p>
    <${QuoteDoc} q=${q} />
    <div class="panel" style="margin-top:18px;display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap">
      ${q.status === 'accepted'
        ? html`<div><b>Accepted${q.acceptedAt ? ' on ' + new Date(q.acceptedAt).toLocaleDateString('en-GB') : ''}.</b> Thank you. We’ll be in touch to arrange everything.</div><a class="btn btn-green" href="/office/quotes/">See it in the back office</a>`
        : html`<div>Happy with this quote? Accepting it books the work in. Questions? Call ${BUSINESS.phone}.</div><button class="btn btn-gold" onClick=${accept}>Accept quote · ${quoteTotals(q, s.settings).totalText}</button>`}
    </div>
  </div></section>`;
}

export function NotFound() {
  return html`<section class="section"><div class="wrap empty"><h1 style="font-size:48px;text-transform:uppercase">Page not found</h1><p>That page has moved or the car has gone to a new home.</p><a class="btn btn-gold" href="/showroom/">See the showroom</a></div></section>`;
}
