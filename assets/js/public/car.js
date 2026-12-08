import { html, useState, useEffect, carName, carUrl, priceText, miles, big, small, srcset, toast, BUSINESS, CATS, PORTAL_SITES } from '../lib.js';
import { useStore, decorated, carBySlug, sortNewest } from '../store.js';
import { Badges, CarCard, Modal } from './ui.js';
import { EnquiryForm, ViewingForm } from './forms.js';
import { NotFound } from './pages.js';

function Gallery({ car }) {
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const imgs = car.images;
  const n = imgs.length;
  const go = (d) => setI((x) => (x + d + n) % n);
  useEffect(() => setI(0), [car.id]);
  useEffect(() => {
    if (!open) return;
    const k = (e) => {
      if (e.key === 'Escape') setOpen(false);
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [open, n]);
  // Swipe on phones
  let x0 = null;
  const ts = (e) => (x0 = e.touches[0].clientX);
  const te = (e) => {
    if (x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
    x0 = null;
  };
  return html`<div class="gallery">
    <div class="main" onClick=${() => setOpen(true)} onTouchStart=${ts} onTouchEnd=${te}>
      <img src=${imgs[i]} srcset=${srcset(imgs[i])} sizes="(max-width: 960px) 100vw, 760px" alt=${`${carName(car)}, photo ${i + 1}`} />
      ${n > 1 ? html`<button class="nav-arrow l" aria-label="Previous photo" onClick=${(e) => { e.stopPropagation(); go(-1); }}>‹</button>
      <button class="nav-arrow r" aria-label="Next photo" onClick=${(e) => { e.stopPropagation(); go(1); }}>›</button>` : null}
      <span class="count">${i + 1} / ${car.photos > n ? car.photos : n}</span>
    </div>
    ${n > 1 ? html`<div class="thumbs">${imgs.slice(0, 12).map((src, j) => html`<button aria-label=${'Photo ' + (j + 1)} aria-current=${i === j} onClick=${() => setI(j)}><img src=${small(src)} alt="" loading="lazy" /></button>`)}</div>` : null}
    ${car.photos > n ? html`<p class="more-photos">Showing ${n} of the ${car.photos} photos on the current listing. The full set comes across when your stock moves over.</p>` : null}
    ${open ? html`<div class="lightbox" role="dialog" aria-label="Photos" onClick=${(e) => e.target === e.currentTarget && setOpen(false)}>
      <button class="x" aria-label="Close" onClick=${() => setOpen(false)}>×</button>
      <img src=${big(imgs[i])} alt="" />
      ${n > 1 ? html`<button class="nav-arrow l" aria-label="Previous photo" onClick=${() => go(-1)}>‹</button><button class="nav-arrow r" aria-label="Next photo" onClick=${() => go(1)}>›</button>` : null}
      <span class="cap">${i + 1} / ${n} · ${carName(car)}</span>
    </div>` : null}
  </div>`;
}

export function CarPage({ slug }) {
  const s = useStore();
  const found = carBySlug(slug);
  const [modal, setModal] = useState(null);
  useEffect(() => {
    if (found) document.title = `${found.title} | UK Sports Cars (demo)`;
  }, [slug]);
  if (!found) return html`<${NotFound} />`;
  const car = decorated(s.cars).find((c) => c.id === found.id);
  const cat = CATS.find((c) => c.key === car.cat);
  const sold = car.status === 'sold';
  const similar = decorated(s.cars).filter((c) => c.id !== car.id && c.cat === car.cat && c.status === 'for-sale').sort(sortNewest).slice(0, 3);
  const facts = [
    ['Year', car.year],
    ['Mileage', miles(car.miles)],
    ['Colour', car.colour],
    ['Gearbox', car.gearbox],
    ['Engine', car.engine],
    ['Stock no.', car.stockNo],
  ].filter(([, v]) => v);
  const showAds = s.settings.showAdvertLinks !== false;
  const otherAds = Object.entries(car.links || {}).filter(([k, url]) => k !== 'ebay' && url && PORTAL_SITES[k]);
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: car.title, url: location.href });
      else {
        await navigator.clipboard.writeText(location.href);
        toast('Link copied');
      }
    } catch (e) {}
  };
  return html`
    <section class="car-top">
      <div class="wrap">
        <div class="crumbs"><a href="/showroom/">Showroom</a> / <a href=${'/showroom/?make=' + car.cat}>${cat ? cat.label : 'Cars'}</a> / ${carName(car)}</div>
        <div class="car-layout">
          <div>
            <${Gallery} car=${car} />
            <div style="margin-top:34px">
              ${car.known ? html`<div class="known"><h3>${car.cameHome ? 'This car came home' : 'Known to us'}</h3><p>${car.known}</p></div>` : null}
              ${car.restored ? html`<div class="known"><h3>Restored by us</h3><p>Restored to the highest standard and specification in our own workshops in Wingham.</p></div>` : null}
              ${car.feature ? html`<div class="known"><h3>As featured</h3><p>${car.feature}.</p></div>` : null}
              <h2 style="font-size:32px;text-transform:uppercase">About this car</h2>
              ${car.desc ? html`<div class="desc">${car.desc.split(/\n+/).map((p) => html`<p>${p}</p>`)}</div>` : html`<p class="desc">${car.title}</p>`}
              ${car.truncated && car.desc ? html`<p class="demo-note">Demo: the opening of the description from your current listing. The full text comes across when your stock moves over.</p>` : null}
              ${sold && !car.desc ? html`<p class="demo-note">On your current site a sold car’s price changes to “£TBC SOLD” and its description is removed. Here, a sold car keeps its photos and story, and becomes a reason to join the wanted list.</p>` : null}
            </div>
          </div>
          <aside class="buybox" aria-label="Price and enquiries">
            <div style="position:relative;min-height:26px"><${Badges} car=${car} max=${4} /></div>
            <h1>${car.year ? car.year + ' ' : ''}${carName(car)}</h1>
            <p class="full">${car.title}</p>
            <div class=${'price' + (sold ? ' sold' : '')}>${priceText(car)}</div>
            ${facts.length ? html`<dl class="facts">${facts.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>` : null}
            <div class="actions">
              ${sold
                ? html`<a class="btn btn-gold" href="/showroom/">See cars for sale</a>
                  <button class="btn btn-line" style="color:var(--g800)" onClick=${() => setModal('wanted')}>Find me one like this</button>`
                : html`<button class="btn btn-gold" onClick=${() => setModal('enquire')}>Enquire about this car</button>
                  <div class="row">
                    <button class="btn btn-green" onClick=${() => setModal('viewing')}>Book a viewing</button>
                    <a class="btn btn-line" style="color:var(--g800)" href=${'tel:' + BUSINESS.tel}>Call us</a>
                  </div>`}
              ${!sold && showAds && car.links?.ebay ? html`<a class="btn btn-ebay" href=${car.links.ebay} target="_blank" rel="noopener">See it on eBay ↗</a>` : null}
              <button class="btn btn-ghost btn-sm" onClick=${share}>Share this car</button>
              ${!sold && showAds && otherAds.length ? html`<p class="also-on">Also advertised on ${otherAds.map(([k, url], i) => html`${i ? ' · ' : ''}<a class="link" href=${url} target="_blank" rel="noopener">${PORTAL_SITES[k].name}</a>`)}</p>` : null}
            </div>
            <ul class="assure">
              <li>54 years of Lotus experience</li>
              <li>Part-exchange welcome</li>
              <li>Delivery anywhere in the UK and worldwide</li>
              <li>Family run. Ask for Paul or Sam on ${BUSINESS.phone}</li>
            </ul>
          </aside>
        </div>
      </div>
    </section>
    ${similar.length
      ? html`<section class="section paper"><div class="wrap">
          <div class="sec-head"><div><p class="eyebrow">You might also like</p><h2>More ${cat ? cat.label : 'cars'}</h2></div><a class="btn btn-green" href=${'/showroom/?make=' + car.cat}>See them all</a></div>
          <div class="grid">${similar.map((c) => html`<${CarCard} car=${c} />`)}</div>
        </div></section>`
      : null}
    ${modal === 'enquire' ? html`<${Modal} title="Enquire" onClose=${() => setModal(null)}><${EnquiryForm} car=${car} /><//>` : null}
    ${modal === 'viewing' ? html`<${Modal} title="Book a viewing" onClose=${() => setModal(null)}><${ViewingForm} car=${car} /><//>` : null}
    ${modal === 'wanted' ? html`<${Modal} title="Find me one" onClose=${() => setModal(null)}><${WantedInline} car=${car} /><//>` : null}`;
}

import { WantedForm } from './forms.js';
const WantedInline = ({ car }) => html`<p>Tell us what you’d like, and we’ll call you when we find a ${carName(car)} like this one.</p><${WantedForm} />`;
