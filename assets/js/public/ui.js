import { html, useEffect, carName, carLine, carUrl, priceText, thumb } from '../lib.js';

export function Badges({ car, max = 3 }) {
  const b = [];
  if (car.status === 'sold') b.push(html`<span class="bdg red">Sold</span>`);
  if (car.status === 'reserved') b.push(html`<span class="bdg gold">Reserved</span>`);
  if (car.status === 'coming') b.push(html`<span class="bdg blue">Coming soon</span>`);
  if (car.justIn && car.status === 'for-sale') b.push(html`<span class="bdg gold">Just in</span>`);
  if (car.cameHome) b.push(html`<span class="bdg">Came home</span>`);
  if (car.restored) b.push(html`<span class="bdg">Restored by us</span>`);
  if (car.feature) b.push(html`<span class="bdg cream">As featured</span>`);
  return b.length ? html`<div class="badges">${b.slice(0, max)}</div>` : null;
}

export function CarCard({ car, eager }) {
  return html`
    <a class=${'card' + (car.status === 'sold' ? ' sold-veil' : '')} href=${carUrl(car)}>
      <div class="ph">
        <img src=${thumb(car)} alt=${carName(car)} loading=${eager ? 'eager' : 'lazy'} width="549" height="348" />
        <${Badges} car=${car} />
      </div>
      <div class="bd">
        <div class="nm">${carName(car)}</div>
        <div class="meta">${carLine(car) || ' '}</div>
        <div class="ft">
          <span class=${'pr' + (car.status === 'sold' ? ' sold' : '')}>${priceText(car)}</span>
          <span class="go">View car →</span>
        </div>
      </div>
    </a>`;
}

export function Modal({ title, onClose, children, footer, wide }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, []);
  return html`
    <div class="modal-back" onClick=${(e) => e.target === e.currentTarget && onClose()}>
      <div class="modal" role="dialog" aria-modal="true" aria-label=${title} style=${wide ? 'width:min(760px,100%)' : ''}>
        <div class="mh"><h3>${title}</h3><button class="x" aria-label="Close" onClick=${onClose}>×</button></div>
        <div class="mb">${children}</div>
        ${footer ? html`<div class="mf">${footer}</div>` : null}
      </div>
    </div>`;
}

export function Field({ label, hint, children }) {
  return html`<label class="field"><span>${label}</span>${children}${hint ? html`<small>${hint}</small>` : null}</label>`;
}

export function Switch({ checked, onChange, label }) {
  return html`<span class="switch"><input type="checkbox" role="switch" aria-label=${label} checked=${checked} onChange=${(e) => onChange(e.target.checked)} /><span></span></span>`;
}
