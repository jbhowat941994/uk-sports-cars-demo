const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:4173';
const svg = (w, h, c) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="#2b3a30"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><ellipse cx="${w*0.55}" cy="${h*0.62}" rx="${w*0.3}" ry="${h*0.12}" fill="#111" opacity=".55"/></svg>`;
const cols = ['#c9a227', '#8a1c1c', '#d8d2c4', '#2f5d7c', '#6b8f5e', '#b5651d'];
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const list = JSON.parse(process.argv[2]);
  for (const [path, w, h, name, full] of list) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    let n = 0;
    await ctx.route(/uksportscars\.com|google\.com|gstatic/, (r) => r.request().resourceType() === 'image' ? r.fulfill({ body: svg(768, 511, cols[n++ % cols.length]), contentType: 'image/svg+xml' }) : r.fulfill({ body: '', contentType: 'text/html' }));
    const page = await ctx.newPage();
    await page.goto(BASE + path, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    await page.screenshot({ path: `/tmp/shot-${name}.png`, fullPage: !!full });
    await ctx.close();
  }
  await browser.close();
})();
