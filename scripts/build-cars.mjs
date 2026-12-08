// Builds assets/js/cars.js from scripts/raw-cars.mjs.
// Run: node scripts/build-cars.mjs
import { writeFileSync } from 'node:fs';
import { raw, titles } from './raw-cars.mjs';

const MAKES = [
  ['Lamborghini', /lamborghini/i], ['Caterham', /caterham/i], ['Lotus', /lotus/i], ['Volkswagen', /volkswagen|\bvw\b/i],
  ['Porsche', /porsche/i], ['Austin-Healey', /austin healey/i], ['Austin', /austin mini|\bmini\b/i], ['Fiat', /fiat/i],
  ['Land Rover', /land rover/i], ['TVR', /\btvr\b/i], ['Mazda', /mazda/i], ['Bentley', /bentley/i], ['Rolls-Royce', /rolls royce/i],
];

const catFor = (make) => (make === 'Lotus' ? 'lotus' : make === 'Caterham' ? 'caterham' : make === 'Volkswagen' ? 'vw' : 'other');

function parseMiles(text) {
  const m = text.match(/([\d][\d,.]*)\s*(k)?\s*(?:genuine\s+)?miles/i);
  if (!m) return null;
  let n = parseFloat(m[1].replace(/,/g, ''));
  if (m[2]) n *= 1000;
  return n >= 100 ? Math.round(n) : null;
}

function modelFrom(title, make, year) {
  let head = title.split(/\.\s|\s–\s|\s\|\s/)[0];
  head = head.replace(/,\s*\d{4}.*$/, '').replace(/^\d{4}\s+/, '').replace(/\s+\d{4}$/, '');
  head = head.replace(/^(Lotus|Caterham|Volkswagen|VW|Porsche|Austin Healey|Austin|Fiat|Land Rover|TVR|Mazda|Bentley|Rolls Royce|Lamborghini)\s+/i, '');
  return head.replace(/\s+/g, ' ').trim();
}

// Small deterministic random for demo-only back-office figures.
function rng(seed) { let s = seed * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

const UP = 'https://www.uksportscars.com/wp-content/uploads/';
// Fixes where the parser picks up the wrong number.
const FIX = { 27: { miles: null }, 33: { miles: null }, 16: { year: 2006 } };
// eBay item numbers from their eBay Motors Pro showroom (showroom.ebaymotorspro.co.uk/UK-Sports-Cars), 8 Dec 2026.
const EBAY = {
  0: '940144791179', 2: '940141879628', 3: '940127275430', 4: '940127084143', 5: '940124766633', 6: '940108414816', 7: '940102463826', 8: '940097300409',
  9: '940086124216', 10: '940078440407', 11: '940153586851', 12: '940067681717', 13: '940062501729', 14: '940030874714', 15: '940018038950', 16: '940014133894',
  17: '278405407767', 18: '278405059756', 19: '278395578428', 20: '278358826687', 21: '278352009419', 22: '278301717363', 23: '278298898238', 24: '278298638679',
  25: '278272272730', 26: '278172076634', 28: '277936640891', 29: '277912461404', 30: '278230872165', 31: '277840132332', 32: '277784938062', 33: '277776970825',
  34: '277770762972', 35: '277770722922', 37: '940102479058', 39: '278359330039', 40: '278359272164', 41: '278358778338',
};
// Cars the listings say UK Sports Cars sold before and have bought back.
const CAME_HOME = new Set([1, 2, 4, 23, 35, 36, 37, 39]);
const cars = raw.map((r) => {
  const title = (r.t || titles[r.k] || '').replace(/\s+/g, ' ').trim();
  const x = { ...(r.x || {}), ...(FIX[r.k] || {}) };
  const make = x.make || (MAKES.find(([, re]) => re.test(title)) || ['Other'])[0];
  const year = 'year' in x ? x.year : +(title.match(/\b(19[2-9]\d|20[0-2]\d)\b/) || [])[1] || null;
  const price = /^£[\d,]+$/.test(r.p) ? +r.p.replace(/[£,]/g, '') : null;
  const miles = 'miles' in x ? x.miles : parseMiles(title) ?? parseMiles(r.d);
  const [yy, mm] = r.i[0].split('/');
  let listed = `${yy}-${mm}-01`; // month of the first photo
  if (r.k === 1) listed = '2026-12-01'; // re-listed this month with photos from 2024
  const status = r.sold ? 'sold' : r.coming ? 'coming' : 'for-sale';
  const rand = rng(r.k + 7);
  const cost = price ? Math.round((price * (0.74 + rand() * 0.1)) / 250) * 250 : null;
  const prep = price
    ? [
        { item: 'Service & MOT', amount: Math.round((280 + rand() * 260) / 5) * 5 },
        { item: 'Valet & detail', amount: 180 },
        ...(rand() > 0.5 ? [{ item: 'Parts', amount: Math.round((120 + rand() * 900) / 5) * 5 }] : []),
        ...(rand() > 0.7 ? [{ item: 'Paint touch-ins (body shop)', amount: Math.round((200 + rand() * 500) / 5) * 5 }] : []),
      ]
    : [];
  const sites = { website: true, pistonheads: rand() > 0.25, carandclassic: rand() > 0.2, ebay: !!EBAY[r.k], cazoo: rand() > 0.45 };
  const links = EBAY[r.k] ? { ebay: `https://www.ebay.co.uk/itm/${EBAY[r.k]}` } : {};
  return {
    id: `c${r.k}`,
    stockNo: `UKSC-${String(2000 + 50 - r.k).padStart(4, '0')}`,
    slug: r.s,
    title,
    make,
    model: x.model || modelFrom(title, make, year),
    year,
    price,
    priceLabel: price ? null : r.coming ? 'Coming soon' : r.sold ? 'Sold' : r.p,
    miles,
    colour: x.colour || null,
    gearbox: x.gearbox || null,
    engine: x.engine || null,
    cat: x.cat || catFor(make),
    status,
    listed,
    sold: r.sold || null,
    desc: r.d,
    short: !!r.short,
    truncated: !!(r.short || x.truncated),
    photos: r.n,
    images: r.i.map((p) => UP + p),
    known: x.known || null,
    cameHome: CAME_HOME.has(r.k),
    restored: !!r.restored,
    feature: r.k === 18 ? 'Featured in Classic Cars magazine, September 2025' : null,
    // Back office, made up for the demo:
    cost,
    prep,
    sites,
    links,
    views: Math.round(40 + rand() * 900),
    order: r.k,
  };
});

writeFileSync(
  new URL('../assets/js/cars.js', import.meta.url),
  `// Generated by scripts/build-cars.mjs from uksportscars.com listings (8 Dec 2026). Back-office costs are made up.\nexport const CARS = ${JSON.stringify(cars, null, 1)};\n`,
);
console.log(cars.length, 'cars;', cars.filter((c) => c.status === 'for-sale').length, 'for sale;', cars.filter((c) => c.known).length, 'known to us');
console.log(cars.map((c) => `${c.order} ${c.make} | ${c.model} | ${c.year} | ${c.miles ?? '-'} | ${c.cat}`).join('\n'));
