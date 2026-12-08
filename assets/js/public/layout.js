import { html, useState, useEffect, BUSINESS } from '../lib.js';
import { useStore } from '../store.js';

export function DemoStrip({ office }) {
  return html`
    <div class="demo-strip">
      <div class="wrap">
        <span><b>Demo</b> by Seraph Systems for UK Sports Cars. Anything you change stays in your own browser.</span>
        <span class="demo-links">
          ${office ? html`<a href="/">See the website</a>` : html`<a href="/office/">Open the back office</a>`}
        </span>
      </div>
    </div>`;
}

export const Wordmark = ({ small }) => html`
  <a class="wordmark" href="/" aria-label="UK Sports Cars, home">
    <span class="wm">UK<i>●</i>SPORTS<i>●</i>CARS</span>
    ${small ? null : html`<span class="tag"><span class="t1">Independent </span>Lotus & Caterham specialists<span class="t2"> · since 1972</span></span>`}
  </a>`;

const NAV = [
  ['/', 'Home'],
  ['/sales/', 'Sales'],
  ['/showroom/', 'Showroom'],
  ['/servicing/', 'Servicing'],
  ['/selling-your-car/', 'Selling Your Car'],
  ['/overseas/', 'Overseas'],
  ['/contact/', 'Contact'],
];

export function SiteHeader({ path }) {
  const s = useStore();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const current = (href) => (href === '/' ? path === '/' : path.startsWith(href) || (href === '/showroom/' && (path.startsWith('/view/') || path === '/sold/')));
  return html`
    <header class="site-head">
      <div class="util">
        <div class="wrap">
          <span class="hide-s">Viewing by appointment · Mon–Fri 8.30–5.30</span>
          <span class="util-r">
            <a href=${'tel:' + BUSINESS.tel}><b>T</b> ${BUSINESS.phone}</a>
            <a class="hide-s" href=${'mailto:' + BUSINESS.email}>${BUSINESS.email}</a>
            <a class="hide-s" href=${BUSINESS.google} target="_blank" rel="noopener">Google reviews <span class="stars" aria-hidden="true">★★★★★</span></a>
          </span>
        </div>
      </div>
      <div class="head-main">
        <div class="wrap">
          <${Wordmark} />
          <button class="menu-btn" aria-expanded=${open} aria-controls="nav" onClick=${() => setOpen(!open)}>${open ? 'Close' : 'Menu'}</button>
          <nav id="nav" class=${'nav' + (open ? ' open' : '')} aria-label="Main">
            ${NAV.map(([href, label]) => html`<a href=${href} aria-current=${current(href) ? 'page' : null}>${label}</a>`)}
          </nav>
        </div>
      </div>
      ${s.settings.notice.show && s.settings.notice.text ? html`<div class="notice">${s.settings.notice.text}</div>` : null}
    </header>`;
}

export function SiteFooter() {
  const s = useStore();
  return html`
    <footer class="site-foot">
      <div class="wrap">
        <div class="foot-grid">
          <div>
            <div class="wordmark"><span class="wm" style="font-size:30px">UK<i>●</i>SPORTS<i>●</i>CARS</span></div>
            <p style="margin-top:14px">A family-run business in Kent, the garden of England. Sourcing, selling, servicing and restoring Lotus, Caterham and fine sports cars since 1972.</p>
            <p><a href=${BUSINESS.facebook} target="_blank" rel="noopener">Facebook</a> · <a href=${BUSINESS.instagram} target="_blank" rel="noopener">Instagram @uk_sports_cars</a></p>
          </div>
          <div>
            <h4>Visit</h4>
            <p>${BUSINESS.address.map((l) => html`${l}<br />`)}</p>
            <p>${s.settings.hours.map((h) => html`${h}<br />`)}</p>
          </div>
          <div>
            <h4>Talk to Paul or Sam</h4>
            <ul>
              <li><a href=${'tel:' + BUSINESS.tel}>${BUSINESS.phone}</a></li>
              <li><a href=${'mailto:' + BUSINESS.email}>${BUSINESS.email}</a></li>
              <li><a href="/contact/">Contact form</a></li>
            </ul>
          </div>
          <div>
            <h4>More</h4>
            <ul>
              <li><a href="/showroom/">Cars for sale</a></li>
              <li><a href="/sold/">Cars we’ve sold</a></li>
              <li><a href="/stories/">Stories</a></li>
              <li><a href="/selling-your-car/">Cars wanted</a></li>
              <li><a href="/overseas/">Worldwide delivery</a></li>
              <li><a href=${BUSINESS.ebayShowroom} target="_blank" rel="noopener">Our eBay showroom</a></li>
            </ul>
          </div>
        </div>
        <div class="foot-base">
          <span>© ${new Date().getFullYear()} UK Sports Cars Ltd · <a href="/contact/">Terms & privacy</a></span>
          <span>Website and back office by Seraph Systems (demo)</span>
        </div>
        <div class="marques">Elan · Elan +2 · Esprit · Elise · Elite · Exige · Europa · Excel · Evora · Seven · Cortina · Caterham · VW Split Screen · VW Bay Window</div>
      </div>
    </footer>`;
}
