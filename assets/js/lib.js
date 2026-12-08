// Shared helpers: Preact + htm, routing, formatting.
export { html, render, useState, useEffect, useMemo, useRef, useCallback } from '../vendor/preact-htm.js';
import { useState, useEffect } from '../vendor/preact-htm.js';

// ---------- Routing (real paths, like the current site) ----------
const listeners = new Set();
export function navigate(to, { replace = false } = {}) {
  if (to === location.pathname + location.search) return;
  history[replace ? 'replaceState' : 'pushState']({}, '', to);
  listeners.forEach((fn) => fn());
  if (!to.includes('#')) window.scrollTo(0, 0);
}
window.addEventListener('popstate', () => listeners.forEach((fn) => fn()));
export function useRoute() {
  const [, set] = useState(0);
  useEffect(() => {
    const fn = () => set((n) => n + 1);
    listeners.add(fn);
    return () => listeners.delete(fn);
  }, []);
  return { path: location.pathname, query: new URLSearchParams(location.search) };
}
// Same-origin links navigate without a page load.
document.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('a[href]');
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const href = a.getAttribute('href');
  if (!href || !href.startsWith('/') || a.target || a.hasAttribute('download')) return;
  e.preventDefault();
  navigate(href);
});

// ---------- Formatting ----------
export const gbp = (n, dp = 0) =>
  n == null || isNaN(n) ? '—' : '£' + Number(n).toLocaleString('en-GB', { minimumFractionDigits: dp, maximumFractionDigits: dp });
export const miles = (n) => (n == null ? null : Number(n).toLocaleString('en-GB') + ' miles');
export const priceText = (car) => (car.status === 'sold' ? 'Sold' : car.price ? gbp(car.price) : car.priceLabel || 'Price on request');
export const carName = (car) => `${car.make === 'Austin-Healey' ? 'Austin-Healey' : car.make} ${car.model}`.trim();
export const carLine = (car) => [car.year, miles(car.miles), car.colour].filter(Boolean).join(' · ');
export const carUrl = (car) => `/view/${car.slug}/`;
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const fmtDate = (iso, opts = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  iso ? new Date(iso + (iso.length === 10 ? 'T12:00:00' : '')).toLocaleDateString('en-GB', opts) : '';
export const todayISO = () => new Date().toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);
export const addDays = (iso, n) => {
  const d = new Date(iso + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
export const mondayOf = (iso) => {
  const d = new Date(iso + 'T12:00:00');
  const wd = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - wd);
  return d.toISOString().slice(0, 10);
};
export const uid = (p = 'x') => p + Math.random().toString(36).slice(2, 8);

// Bigger photo from the WordPress size suffix (768 -> 1536 where it exists).
// Only 3:2 photos (768x511) are known to have a 1536x1022 copy.
export const big = (src) => (/-768x511\.jpg$/.test(src) ? src.replace(/-768x511\.jpg$/, '-1536x1022.jpg') : src);
export const srcset = (src) => (/-768x511\.jpg$/.test(src) ? `${src} 768w, ${big(src)} 1536w` : undefined);
// Small copy for thumbnails (320x213 exists for 3:2 photos).
export const small = (src) => (/-768x511\.jpg$/.test(src) ? src.replace(/-768x511\.jpg$/, '-320x213.jpg') : src);
export const thumb = (car) => {
  const s = car.images[0] || '';
  return /uksportscars\.com/.test(s) && car.status !== 'sold' ? s.replace(/-768x\d+\.jpg$/, '-549x348.jpg') : s;
};

// ---------- Toasts ----------
let toastFn = null;
export const setToaster = (fn) => (toastFn = fn);
export const toast = (msg) => toastFn && toastFn(msg);

// Read an image file and shrink it so it fits in the browser's storage (demo only).
export function shrinkImage(file, max = 1000, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', quality));
    };
    img.onerror = reject;
    img.src = url;
  });
}

// Work out make, model, year and mileage from a listing title as it's typed.
const MAKE_RX = [
  ['Lamborghini', /lamborghini/i], ['Caterham', /caterham/i], ['Lotus', /lotus/i], ['Volkswagen', /volkswagen|\bvw\b/i],
  ['Porsche', /porsche/i], ['Austin-Healey', /austin[- ]healey/i], ['Austin', /\bmini\b|austin/i], ['Fiat', /fiat/i],
  ['Land Rover', /land rover/i], ['TVR', /\btvr\b/i], ['Mazda', /mazda/i], ['Bentley', /bentley/i], ['Rolls-Royce', /rolls[- ]royce/i],
  ['Jaguar', /jaguar/i], ['MG', /\bmg\b/i], ['Triumph', /triumph/i], ['Aston Martin', /aston martin/i], ['Ford', /ford/i],
];
export function parseTitle(t = '') {
  const make = (MAKE_RX.find(([, re]) => re.test(t)) || [null])[0];
  const year = +(t.match(/\b(19[2-9]\d|20[0-3]\d)\b/) || [])[1] || null;
  const mm = t.match(/([\d][\d,.]*)\s*(k)?\s*miles/i);
  let mi = mm ? parseFloat(mm[1].replace(/,/g, '')) * (mm[2] ? 1000 : 1) : null;
  if (mi != null && mi < 100) mi = null;
  let model = t.split(/\.\s|\s–\s|\s-\s|\s\|\s/)[0].replace(/,\s*\d{4}.*$/, '').replace(/^\d{4}\s+/, '');
  if (make) model = model.replace(new RegExp('^\\s*(' + make.replace('-', '[- ]') + '|VW)\\s+', 'i'), '');
  const cat = make === 'Lotus' ? 'lotus' : make === 'Caterham' ? 'caterham' : make === 'Volkswagen' ? 'vw' : 'other';
  return { make, model: model.trim(), year, miles: mi ? Math.round(mi) : null, cat };
}

export const slugify = (s) =>
  s.toLowerCase().replace(/[‘’'“”]/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90);

export const CATS = [
  { key: 'lotus', label: 'Lotus' },
  { key: 'caterham', label: 'Caterham' },
  { key: 'vw', label: 'VW Campers' },
  { key: 'other', label: 'Sports & classics' },
];

export const BUSINESS = {
  name: 'UK Sports Cars',
  phone: '01227 728190',
  tel: '+441227728190',
  email: 'sales@uksportscars.com',
  address: ['Wingham Industrial Estate', 'Goodnestone Road', 'Wingham, Canterbury', 'Kent CT3 1AR'],
  facebook: 'https://www.facebook.com/UKSC1',
  instagram: 'https://www.instagram.com/uk_sports_cars/',
  google: 'https://maps.app.goo.gl/cjck6nT5zY4Jwqtt6',
  ebayShowroom: 'https://showroom.ebaymotorspro.co.uk/UK-Sports-Cars',
};

// Advert sites. A listing link can be pasted in any form; eBay also takes just the item number.
export const PORTAL_SITES = {
  ebay: { name: 'eBay', hosts: /(^|\.)ebay\.(co\.uk|com|ie)$/i, hint: 'Paste the eBay link, or just the item number' },
  pistonheads: { name: 'PistonHeads', hosts: /(^|\.)pistonheads\.com$/i, hint: 'Paste the PistonHeads advert link' },
  carandclassic: { name: 'Car & Classic', hosts: /(^|\.)carandclassic\.com$/i, hint: 'Paste the Car & Classic advert link' },
  cazoo: { name: 'Cazoo', hosts: /(^|\.)(cazoo\.co\.uk|motors\.co\.uk)$/i, hint: 'Paste the Cazoo or Motors advert link' },
};
export function parseListing(portal, input) {
  const raw = String(input || '').trim();
  if (!raw) return { url: null };
  const site = PORTAL_SITES[portal];
  if (portal === 'ebay') {
    const bare = raw.replace(/[\s#]/g, '');
    if (/^\d{9,14}$/.test(bare)) return { url: `https://www.ebay.co.uk/itm/${bare}`, id: bare };
  }
  let u;
  try {
    u = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw);
  } catch (e) {
    return { error: `That doesn’t look like a link. ${site.hint}.` };
  }
  if (!site.hosts.test(u.hostname)) return { error: `That link isn’t on ${site.name}. ${site.hint}.` };
  if (portal === 'ebay') {
    const m = u.pathname.match(/\/itm\/(?:[^/]*\/)?(\d{9,14})/) || u.search.match(/[?&](?:item|itm)=(\d{9,14})/);
    if (!m) return { error: 'That eBay link doesn’t point at a listing. Open the car’s listing on eBay and copy its link.' };
    return { url: `https://www.ebay.co.uk/itm/${m[1]}`, id: m[1] };
  }
  u.hash = '';
  return { url: u.toString() };
}
export const ebayId = (url) => (String(url || '').match(/\/itm\/(\d+)/) || [])[1] || null;
