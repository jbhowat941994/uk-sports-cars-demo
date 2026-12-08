// Opens every page at desktop and phone size and reports console errors.
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:4173';
const PAGES = ['/', '/sales/', '/showroom/', '/showroom/?make=vw', '/sold/', '/view/lotus-esprit-hc-1987-monaco-white-with-full-navy-blue-leather/', '/view/porsche-944-1983-2-5-lux-70010-miles-with-extensive-detailed-history-folder-with-masses-of-service-invoices/',
  '/servicing/', '/selling-your-car/', '/overseas/', '/contact/', '/stories/', '/quote/q1/', '/office/', '/office/stock/', '/office/stock/c3/', '/office/add/', '/office/enquiries/', '/office/quotes/', '/office/quotes/q1/', '/office/quotes/q2/', '/office/workshop/', '/office/customers/?id=cu11', '/office/stories/', '/office/settings/', '/nope/'];
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  let fails = 0;
  for (const vp of [{ width: 1366, height: 900 }, { width: 390, height: 844 }]) {
    const ctx = await browser.newContext({ viewport: vp });
    await ctx.route(/uksportscars\.com|google\.com|gstatic/, (r) => r.request().resourceType() === 'image' ? r.fulfill({ body: PNG, contentType: 'image/png' }) : r.fulfill({ body: '', contentType: 'text/html' }));
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    page.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && errs.push(m.text()));
    for (const p of PAGES) {
      errs.length = 0;
      await page.goto(BASE + p, { waitUntil: 'networkidle' });
      const h = await page.locator('h1').first().textContent().catch(() => '(no h1)');
      const ok = errs.length === 0;
      if (!ok) fails++;
      console.log(`${vp.width} ${ok ? 'ok ' : 'ERR'} ${p} — ${String(h).trim().slice(0, 50)}${ok ? '' : '\n    ' + errs.join('\n    ')}`);
    }
    await ctx.close();
  }
  await browser.close();
  process.exit(fails ? 1 : 0);
})();
