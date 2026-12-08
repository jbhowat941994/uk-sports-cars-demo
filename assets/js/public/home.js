import { html, carName, carUrl, priceText, srcset, big, fmtDate, BUSINESS, CATS } from '../lib.js';
import { useStore, decorated, sortNewest } from '../store.js';
import { CarCard } from './ui.js';

const SHOWROOM_PHOTO = 'https://www.uksportscars.com/wp-content/uploads/2010/12/slide42.jpg';

export function Home() {
  const s = useStore();
  const cars = decorated(s.cars);
  const live = cars.filter((c) => c.status !== 'sold').sort(sortNewest);
  const forSale = live.filter((c) => c.status === 'for-sale' || c.status === 'reserved');
  const hero = cars.find((c) => c.id === s.settings.heroCar) || forSale[0];
  const cameHome = live.filter((c) => c.cameHome);
  const restored = cars.find((c) => c.restored && c.status !== 'sold');
  const countCat = (k) => live.filter((c) => c.cat === k).length;
  const tileImg = { lotus: 'c37', caterham: 'c12', vw: 'c13', other: 'c25' };
  const stories = s.stories.filter((st) => st.home).slice(0, 6);

  return html`
    <section class="hero">
      ${hero ? html`<img class="hero-img" src=${big(hero.images[0])} srcset=${srcset(hero.images[0])} sizes="100vw" alt="" fetchpriority="high" />` : null}
      <div class="wrap">
        <div class="badge-years"><span class="n">54</span><span class="t">Years of<br />Lotus experience</span></div>
        <h1>Lotus specialists <em>since 1972</em></h1>
        <p>Rare Lotus classics, Caterhams and fine sports cars, sourced, prepared and looked after by a family business in Wingham, Kent.</p>
        <div class="cta">
          <a class="btn btn-gold" href="/showroom/">See the showroom · ${forSale.length} cars</a>
          <a class="btn btn-line" style="color:#fff" href="/selling-your-car/">Sell us your car</a>
        </div>
      </div>
      ${hero ? html`<a class="hero-car" href=${carUrl(hero)}>Pictured: <b>${hero.year} ${carName(hero)}</b> · ${priceText(hero)}</a>` : null}
    </section>

    <section class="section tight">
      <div class="wrap">
        <div class="tiles">
          ${CATS.map((c) => {
            const car = cars.find((x) => x.id === tileImg[c.key]) || live.find((x) => x.cat === c.key);
            return html`<a class="tile" href=${'/showroom/?make=' + c.key}>
              ${car ? html`<img src=${car.images[0]} alt="" loading="lazy" />` : null}
              <span class="tl"><b>${c.label}</b><span>${countCat(c.key)} cars</span></span>
            </a>`;
          })}
        </div>
      </div>
    </section>

    <section class="section" style="padding-top:20px">
      <div class="wrap">
        <div class="sec-head">
          <div><p class="eyebrow">Just in</p><h2>Just in to our showroom</h2></div>
          <a class="btn btn-green" href="/showroom/">View all cars</a>
        </div>
        <div class="grid">${live.slice(0, 6).map((c, i) => html`<${CarCard} car=${c} eager=${i < 3} />`)}</div>
      </div>
    </section>

    ${cameHome.length
      ? html`<section class="home-band">
          <div class="wrap">
            <div class="intro">
              <div class="big-n">${cameHome.length}</div>
              <div>
                <p class="eyebrow light">Customers for life</p>
                <h2>Cars that came home</h2>
                <p>${cameHome.length} of the cars in our showroom today are cars we’ve sold before. Some we’ve looked after for years. One we first sold 41 years ago. When a car comes back, we already know it inside out.</p>
              </div>
            </div>
            <div class="rail">
              ${cameHome.map(
                (c) => html`<a class="home-card" href=${carUrl(c)}>
                  <img src=${c.images[0]} alt=${carName(c)} loading="lazy" />
                  <div class="bd">
                    <div class="nm">${c.year} ${carName(c)}</div>
                    <q>${c.known}</q>
                    <div class="pr">${priceText(c)}</div>
                  </div>
                </a>`,
              )}
            </div>
          </div>
        </section>`
      : null}

    ${restored
      ? html`<section class="section paper">
          <div class="wrap split">
            <img class="cover" src=${big(restored.images[0])} alt=${carName(restored)} loading="lazy" />
            <div>
              <p class="eyebrow">Restored here</p>
              <h2>Built in our own workshops</h2>
              <p class="lede">This ${restored.year} Split Screen was restored to the highest standard and specification right here in Wingham.</p>
              <ul class="ticks">
                <li>Servicing, MOTs and engine rebuilds</li>
                <li>A busy body shop, from blemishes to full resprays</li>
                <li>Re-trims and bespoke camper interiors</li>
                <li>Full restorations, with a courtesy car for longer jobs</li>
              </ul>
              <div class="btn-row">
                <a class="btn btn-green" href=${carUrl(restored)}>See the bus</a>
                <a class="btn btn-line" href="/servicing/">Servicing & restoration</a>
              </div>
            </div>
          </div>
        </section>`
      : null}

    <section class="section">
      <div class="wrap">
        <div class="sec-head">
          <div><p class="eyebrow">Stories</p><h2>The cars and the people</h2><p>Fifty-odd years of handovers, restorations and cars coming home.</p></div>
          <a class="link" href="/stories/">All stories</a>
        </div>
        <div class="stories">${stories.slice(0, 3).map((st) => html`<${StoryCard} st=${st} cars=${cars} />`)}</div>
        <div class="reviews">
          <div class="rv">
            <div class="score">4.9<span class="stars" style="font-size:24px"> ★</span></div>
            <div class="src">from 113 reviews on Cazoo</div>
            <p class="hint" style="margin-top:6px">In the full build this updates itself from your review pages.</p>
          </div>
          <div class="rv">
            <div class="score stars" style="font-size:38px">★★★★★</div>
            <div class="src">Google reviews</div>
            <p style="margin:6px 0 0"><a class="link" href=${BUSINESS.google} target="_blank" rel="noopener">Read what customers say</a></p>
          </div>
          <div class="rv">
            <blockquote>“There was never any pressure from the start.”</blockquote>
            <cite>Jaguar F-Type buyer, review on Cazoo</cite>
          </div>
        </div>
      </div>
    </section>

    <section class="section dark">
      <div class="wrap">
        <div class="trio">
          <div class="svc"><h3>Servicing & restoration</h3><p>Fully equipped workshops and body shop. From an annual service to a chassis-up rebuild.</p><a class="link" href="/servicing/">Book your car in</a></div>
          <div class="svc"><h3>Your car wanted</h3><p>We buy for cash, sell on commission and take part-exchanges. Barn finds to concours.</p><a class="link" href="/selling-your-car/">Tell us about your car</a></div>
          <div class="svc"><h3>Delivered worldwide</h3><p>20 minutes from Dover and 30 from the Channel Tunnel, with 30 years of shipping cars abroad.</p><a class="link" href="/overseas/">Overseas buyers</a></div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="wrap">
        <div class="visit">
          <img src=${SHOWROOM_PHOTO} alt="A line of Lotus sports cars" loading="lazy" />
          <div class="bd">
            <p class="eyebrow">Visit our showroom & garage</p>
            <h2>Come and see us</h2>
            <dl class="kv">
              <dt>Where</dt><dd>${BUSINESS.address.join(', ')}</dd>
              <dt>When</dt><dd>${s.settings.hours.map((h) => html`${h}<br />`)}</dd>
              <dt>Call</dt><dd><a class="link" href=${'tel:' + BUSINESS.tel}>${BUSINESS.phone}</a>, ask for Paul or Sam</dd>
            </dl>
            <a class="btn btn-green" href="/contact/">Directions & contact</a>
          </div>
        </div>
      </div>
    </section>

    <section class="section paper">
      <div class="wrap welcome">
        <p class="eyebrow">Welcome</p>
        <p>What started as a passion for Lotus in 1972, when my brother bought his first Elan +2, soon became a business when I bought one of my own a couple of years later. More than fifty years on, the passion hasn’t dimmed, and our business in the garden of England is as enthusiastic as the day it started.</p>
        <p>The heart of what we do is finding interesting and rare Lotus classics and their relatives: Caterhams, Lotus Cortinas and Lotus Carltons. We’re a family-run business with specialists in preparation and restoration, and we take plenty of other fine sports cars in part-exchange.</p>
        <p class="sig">We live, breathe and love the Lotus marque</p>
      </div>
    </section>`;
}

export function StoryCard({ st, cars }) {
  const car = st.carId && cars.find((c) => c.id === st.carId);
  const img = st.image || (car && big(car.images[0]));
  if (!img)
    return html`<article class="story type"><div class="bd"><div class="qm">“</div><div class="dt">${st.date ? fmtDate(st.date, { month: 'long', year: 'numeric' }) : 'From our archive'}</div><h3>${st.title}</h3><p>${st.text}</p></div></article>`;
  return html`<article class="story">
    <img src=${img} alt="" loading="lazy" />
    <div class="bd">
      <div class="dt">${st.date ? fmtDate(st.date, { month: 'long', year: 'numeric' }) : 'From our archive'}</div>
      <h3>${st.title}</h3>
      <p>${st.text}</p>
      ${car ? html`<a class="link" style="margin-top:auto" href=${carUrl(car)}>${car.status === 'sold' ? 'See the car' : 'See the ' + carName(car)}</a>` : null}
    </div>
  </article>`;
}
