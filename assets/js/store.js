// Demo state, kept in this browser only (localStorage). The real build keeps this in your own database.
import { useState, useEffect } from './lib.js';
import { makeSeed } from './seed.js';
import { toast } from './lib.js';

const KEY = 'uksc-demo-v2';
let state;
try {
  state = JSON.parse(localStorage.getItem(KEY) || 'null');
} catch (e) {
  state = null;
}
if (!state || state.version !== 2) state = makeSeed();

const subs = new Set();
function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    toast('This browser’s storage is full, so the last change won’t survive a reload. Try smaller photos.');
  }
}
// Another tab (e.g. the customer's quote page) changed the demo: pick it up.
window.addEventListener('storage', (e) => {
  if (e.key !== KEY || !e.newValue) return;
  try { state = JSON.parse(e.newValue); subs.forEach((s) => s()); } catch (err) {}
});

export const getState = () => state;
export function update(fn) {
  const draft = structuredClone(state);
  const out = fn(draft);
  // Callbacks change the draft in place; only a whole new state object replaces it.
  state = out && typeof out === 'object' && out.version ? out : draft;
  persist();
  subs.forEach((s) => s());
}
export function useStore() {
  const [, set] = useState(0);
  useEffect(() => {
    const fn = () => set((n) => n + 1);
    subs.add(fn);
    return () => subs.delete(fn);
  }, []);
  return state;
}
export function resetDemo() {
  state = makeSeed();
  try {
    localStorage.removeItem(KEY);
  } catch (e) {}
  persist();
  subs.forEach((s) => s());
}

// Convenience lookups
export const carById = (id) => state.cars.find((c) => c.id === id);
export const carBySlug = (slug) => state.cars.find((c) => c.slug === slug);
export const customerById = (id) => state.customers.find((c) => c.id === id);
export const publicCars = () => state.cars.filter((c) => c.status !== 'draft');
export const forSale = () => state.cars.filter((c) => c.status === 'for-sale' || c.status === 'reserved' || c.status === 'coming');
export const sortNewest = (a, b) => a.order - b.order; // the showroom order, newest first (added cars get a lower number)

// The four newest cars for sale get a "Just in" badge.
export function decorated(cars) {
  const newest = new Set(cars.filter((c) => c.status === 'for-sale').sort(sortNewest).slice(0, 4).map((c) => c.id));
  return cars.map((c) => (newest.has(c.id) ? { ...c, justIn: true } : c));
}
