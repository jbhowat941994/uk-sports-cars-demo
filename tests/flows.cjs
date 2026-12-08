// End-to-end checks of the demo's main flows (front end and back office).
const { chromium } = require('playwright');
const assert = require('assert');
const BASE = process.env.BASE || 'http://localhost:4173';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
let passed = 0;
const check = async (name, fn) => { await fn(); passed++; console.log('  ✓', name); };

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  for (const vp of [{ width: 1366, height: 900 }, { width: 390, height: 844 }]) {
    console.log(`Viewport ${vp.width}`);
    const ctx = await browser.newContext({ viewport: vp });
    await ctx.route(/uksportscars\.com|google\.com/, (r) => r.request().resourceType() === 'image' ? r.fulfill({ body: PNG, contentType: 'image/png' }) : r.fulfill({ body: '' }));
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('dialog', (d) => d.accept());
    const go = (p) => page.goto(BASE + p, { waitUntil: 'networkidle' });
    const mobile = vp.width < 700;

    await check('Showroom lists 41 cars for sale and filters VW campers', async () => {
      await go('/showroom/');
      assert.equal(await page.locator('.grid .card').count(), 42); // 41 for sale + 1 coming soon
      await page.getByRole('button', { name: /VW Campers/ }).click();
      await page.waitForURL(/make=vw/);
      assert.equal(await page.locator('.grid .card').count(), 12);
      await page.getByLabel('Include sold').check();
      await page.waitForURL(/sold=1/);
    });

    await check('Search finds Sprints', async () => {
      await go('/showroom/');
      await page.getByPlaceholder('Search, e.g. Sprint').fill('Sprint');
      assert.equal(await page.locator('.grid .card').count(), 5);
    });

    await check('Car page keeps the current site’s address and shows the came-home story', async () => {
      await go('/view/lotus-elan-sprint-dhc-1972-stunning-in-glorious-team-lotus-gold-leaf-colours/');
      await page.getByText('This car came home').waitFor();
      assert.match(await page.locator('.buybox .price').textContent(), /£39,995/);
    });

    await check('Car pages link to their real eBay listing', async () => {
      await go('/view/lotus-esprit-turbo-s4s-1995-norfolk-mustard-yellow-with-raven-leather-interior-and-factory-air-conditioning/');
      assert.equal(await page.getByRole('link', { name: /See it on eBay/ }).getAttribute('href'), 'https://www.ebay.co.uk/itm/940127275430');
      await go('/view/lotus-elan-s1-1964-early-elan-s1-with-a-bourne-plastics-ltd-body-shell/');
      assert.equal(await page.getByRole('link', { name: /See it on eBay/ }).count(), 0);
    });

    await check('Stock filter finds the cars not yet on eBay', async () => {
      await go('/office/stock/');
      await page.getByLabel('eBay').selectOption('no-ebay');
      assert.equal(await page.locator('tbody tr').count(), 3);
      await page.getByLabel('eBay').selectOption('ebay');
      assert.equal(await page.locator('tbody tr').count(), 38);
    });

    await check('Pasting a messy eBay link tidies it and shows it on the car page', async () => {
      await go('/office/stock/c1/');
      await page.getByRole('tab', { name: 'Adverts' }).click();
      const box = page.getByLabel('eBay listing link');
      await box.fill('https://www.pistonheads.com/buy/listing/123');
      await box.press('Enter');
      await page.getByRole('alert').filter({ hasText: 'isn’t on eBay' }).waitFor();
      await box.fill('ebay.co.uk/itm/Lotus-Elan-S1-1964-Bourne/123456789012?hash=item1c&var=0');
      await box.press('Enter');
      await page.getByText('eBay item 123456789012').waitFor();
      assert.equal(await box.inputValue(), 'https://www.ebay.co.uk/itm/123456789012');
      await go('/view/lotus-elan-s1-1964-early-elan-s1-with-a-bourne-plastics-ltd-body-shell/');
      assert.equal(await page.getByRole('link', { name: /See it on eBay/ }).getAttribute('href'), 'https://www.ebay.co.uk/itm/123456789012');
    });

    await check('Advert links can be hidden from car pages in Settings', async () => {
      await go('/office/settings/');
      await page.getByRole('switch', { name: 'Show advert links on car pages' }).uncheck();
      await go('/view/lotus-esprit-turbo-s4s-1995-norfolk-mustard-yellow-with-raven-leather-interior-and-factory-air-conditioning/');
      assert.equal(await page.getByRole('link', { name: /See it on eBay/ }).count(), 0);
      await go('/office/settings/');
      await page.getByRole('switch', { name: 'Show advert links on car pages' }).check();
    });

    await check('Enquiry from a car page lands in the back office', async () => {
      await go('/view/lotus-esprit-hc-1987-monaco-white-with-full-navy-blue-leather/');
      await page.getByRole('button', { name: 'Enquire about this car' }).click();
      await page.getByLabel('Your name').fill('Test Buyer');
      await page.getByLabel('Email').fill('test@example.com');
      await page.getByLabel('I have a car to part-exchange').check();
      await page.getByLabel('Part-exchange car').fill('2005 Lotus Elise');
      await page.getByRole('button', { name: 'Send enquiry' }).click();
      await page.getByText('Thank you').first().waitFor();
      await go('/office/enquiries/');
      await page.locator('.itm', { hasText: 'Test Buyer' }).first().click();
      await page.getByText('Part-exchange:').waitFor();
      assert.match(await page.locator('.det').textContent(), /2005 Lotus Elise/);
    });

    await check('Booking a viewing puts it on the workshop board', async () => {
      await go('/view/2013-porsche-boxster-24v-2-7l-guards-red-35800-miles-very-well-maintained-with-superb-history/');
      await page.getByRole('button', { name: 'Book a viewing' }).click();
      await page.locator('.slot').first().click();
      await page.getByLabel('Your name').fill('Viewer Person');
      await page.getByLabel('Phone').fill('07700 900999');
      await page.getByLabel('Email').fill('viewer@example.com');
      await page.locator('.modal').getByRole('button', { name: /^Book .* at / }).click();
      await page.getByText('Viewing booked').waitFor();
      await go('/office/');
      await page.getByText(/Viewer Person/).first().waitFor();
    });

    await check('Add a car: headline is read, photo and eBay item number added, car goes live at the top', async () => {
      await go('/office/add/');
      await page.getByLabel(/1\. Headline/).fill('Lotus Elan Sprint DHC, 1971. Carnival Red. 41,500 miles.');
      await page.getByText('41,500 miles').first().waitFor();
      await page.getByLabel(/2\. Asking price/).fill('42995');
      await page.locator('.dropzone input[type=file]').setInputFiles('tests/fixture-car.jpg');
      await page.locator('.photo-grid .pg img').first().waitFor();
      await page.getByLabel(/4\. Description/).fill('A lovely Sprint, new to the demo.');
      const eb = page.getByLabel('eBay listing link');
      await eb.fill('278400000123');
      await eb.press('Enter');
      assert.equal(await eb.inputValue(), 'https://www.ebay.co.uk/itm/278400000123');
      await page.getByRole('button', { name: 'Publish to website' }).click();
      await page.getByRole('heading', { name: 'It’s live' }).waitFor();
      await go('/showroom/');
      const first = page.locator('.grid .card').first();
      assert.match(await first.textContent(), /Elan Sprint DHC/);
      assert.match(await first.textContent(), /£42,995/);
      assert.match(await first.textContent(), /Just in/i);
      await first.click();
      await page.getByRole('heading', { name: /1971 Lotus Elan Sprint DHC/ }).waitFor();
      assert.equal(await page.getByRole('link', { name: /See it on eBay/ }).getAttribute('href'), 'https://www.ebay.co.uk/itm/278400000123');
    });

    await check('Mark as sold keeps the car on the website as Sold', async () => {
      await go('/office/stock/c12/');
      await page.getByRole('button', { name: 'Mark as sold' }).first().click();
      await page.getByLabel('Buyer').fill('Tom Whitaker');
      await page.locator('.modal').getByRole('button', { name: 'Mark as sold' }).click();
      await go('/sold/');
      assert.match(await page.locator('.grid').textContent(), /Caterham Super Seven 1\.8 K Series/);
      await go('/showroom/');
      assert.equal(await page.locator('.grid .card').count(), 42); // 42 + 1 added − 1 sold
    });

    await check('Workshop quote from an enquiry, accepted online, then booked in', async () => {
      await go('/office/enquiries/?id=e5');
      await page.getByRole('button', { name: /quote/i }).first().click();
      await page.waitForURL(/\/office\/quotes\/q5\//);
      await page.getByRole('button', { name: '+ Cam belt & water pump' }).click();
      const total = await page.locator('.qdoc .grand').textContent();
      assert.match(total, /£/);
      await page.getByRole('button', { name: 'Send to customer' }).click();
      await go('/quote/q5/');
      await page.getByRole('button', { name: /Accept quote/ }).click();
      await page.getByText(/^Accepted/).waitFor();
      await go('/office/quotes/q5/');
      await page.getByRole('button', { name: 'Book it into the workshop' }).click();
      await page.locator('.modal').getByRole('button', { name: 'Book it in' }).click();
      await page.waitForURL(/workshop\/\?job=/);
      await page.locator('.drawer').waitFor();
    });

    await check('Sale quote accepted marks the car Reserved on the website', async () => {
      await go('/office/quotes/q4/');
      await page.getByRole('button', { name: 'Mark accepted' }).click();
      await go('/view/lotus-elan-sprint-dhc-1972-stunning-in-glorious-team-lotus-gold-leaf-colours/');
      await page.locator('.buybox .bdg', { hasText: 'Reserved' }).waitFor();
    });

    if (!mobile) {
      await check('Drag a job to another bay and day (Ramp 1 Friday to Trim shop Monday)', async () => {
        await go('/office/workshop/');
        const job = page.locator('.job', { hasText: 'Pre-sale service' });
        const target = page.locator('.sched-row', { hasText: 'Trim shop' }).locator('.cells > div').nth(0);
        await job.dragTo(target);
        await page.getByText(/Moved to Trim shop/).waitFor();
        const row = page.locator('.sched-row', { hasText: 'Trim shop' });
        assert.match(await row.textContent(), /Pre-sale service/);
      });
    }

    await check('Finishing a stock prep job adds its cost to the car', async () => {
      await go('/office/stock/c19/');
      await page.getByRole('tab', { name: 'Costs & margin' }).click();
      const before = await page.locator('.o-card h2', { hasText: 'Preparation' }).textContent();
      await go('/office/workshop/?job=j6');
      await page.getByRole('button', { name: 'Mark as done' }).click();
      await go('/office/stock/c19/');
      await page.getByRole('tab', { name: 'Costs & margin' }).click();
      const after = await page.locator('.o-card h2', { hasText: 'Preparation' }).textContent();
      assert.notEqual(before, after);
      await page.getByText('Workshop: Paint touch-ins & polish', { exact: false }).first().waitFor().catch(async () => {
        assert.ok((await page.locator('input[aria-label=Item]').evaluateAll((els) => els.map((e) => e.value))).some((v) => /Workshop: Paint/.test(v)));
      });
    });

    await check('Settings change the notice on the website', async () => {
      await go('/office/settings/');
      const input = page.getByLabel('Notice text');
      await input.fill('Closed for the Classic Car Show on Saturday');
      await input.press('Tab');
      await go('/');
      await page.getByText('Closed for the Classic Car Show on Saturday').waitFor();
    });

    await check('Sell your car form with a photo reaches Enquiries', async () => {
      await go('/selling-your-car/');
      await page.getByLabel('Make, model and year').fill('1989 Lotus Esprit Turbo');
      await page.locator('.dropzone input[type=file]').setInputFiles('tests/fixture-car.jpg');
      await page.locator('.photo-grid img').first().waitFor();
      await page.getByLabel('Your name').fill('Seller Person');
      await page.getByLabel('Phone').fill('07700 900888');
      await page.getByRole('button', { name: 'Send to Paul and Sam' }).click();
      await go('/office/enquiries/');
      await page.locator('.itm', { hasText: 'Seller Person' }).click();
      await page.locator('.det .photo-grid img').first().waitFor();
    });

    await check('Reset demo restores the starting data', async () => {
      await go('/office/');
      if (mobile) await page.getByRole('button', { name: 'Menu' }).click();
      await page.getByRole('button', { name: 'Reset demo' }).click();
      await go('/showroom/');
      assert.equal(await page.locator('.grid .card').count(), 42); // 41 for sale + 1 coming soon
    });

    assert.deepEqual(errors, [], 'page errors: ' + errors.join('; '));
    await ctx.close();
  }
  await browser.close();
  console.log(`\n${passed} checks passed`);
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
