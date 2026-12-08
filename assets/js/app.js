import { html, render, useRoute, useState, useEffect, setToaster } from './lib.js';
import { DemoStrip, SiteHeader, SiteFooter } from './public/layout.js';
import { Home } from './public/home.js';
import { Showroom, Sales, Sold } from './public/showroom.js';
import { CarPage } from './public/car.js';
import { Servicing, Selling, Overseas, Contact, Stories, PublicQuote, NotFound } from './public/pages.js';
import { Office } from './office/shell.js';

function Toaster() {
  const [msg, setMsg] = useState(null);
  useEffect(() => {
    let t;
    setToaster((m) => {
      setMsg(m);
      clearTimeout(t);
      t = setTimeout(() => setMsg(null), 4200);
    });
  }, []);
  return msg ? html`<div class="toast" role="status">${msg}</div>` : null;
}

function publicPage(path) {
  if (path === '/') return html`<${Home} />`;
  if (path === '/sales/') return html`<${Sales} />`;
  if (path === '/showroom/') return html`<${Showroom} />`;
  if (path === '/sold/') return html`<${Sold} />`;
  if (path.startsWith('/view/')) return html`<${CarPage} slug=${path.split('/')[2]} />`;
  if (path === '/servicing/') return html`<${Servicing} />`;
  if (path === '/selling-your-car/') return html`<${Selling} />`;
  if (path === '/overseas/') return html`<${Overseas} />`;
  if (path === '/contact/') return html`<${Contact} />`;
  if (path === '/stories/') return html`<${Stories} />`;
  if (path.startsWith('/quote/')) return html`<${PublicQuote} id=${path.split('/')[2]} />`;
  return html`<${NotFound} />`;
}

function App() {
  const { path: raw } = useRoute();
  // Same addresses as today: every page ends with a slash.
  const path = raw === '/' || raw.endsWith('/') ? raw : raw + '/';
  useEffect(() => {
    if (path !== raw) history.replaceState({}, '', path + location.search);
  }, [path, raw]);
  const office = path.startsWith('/office/');
  useEffect(() => {
    document.title = office ? 'Office · UK Sports Cars (demo)' : document.title;
  }, [office]);
  return html`
    <${DemoStrip} office=${office} />
    ${office
      ? html`<${Office} path=${path} />`
      : html`<${SiteHeader} path=${path} /><main id="main">${publicPage(path)}</main><${SiteFooter} />`}
    <${Toaster} />
  `;
}

render(html`<${App} />`, document.getElementById('app'));
