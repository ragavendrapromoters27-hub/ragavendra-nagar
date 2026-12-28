// "Please wait" screen for the satellite map: the spinning logo and a ticker of the current offers
// (project.json offer.badges, each with its picture from public/brand/offers/). The first page load has its own copy in
// index.html, which runs before this code arrives.
import { S, esc } from '../state.js';

const logo = () => import.meta.env.BASE_URL + ((typeof S.project?.logo === 'string' && S.project.logo) || 'brand/logo-192.png');

/** project.json offer.badges as [{ text, icon: picture URL }] (a plain string gets the gift picture) */
export const offerBadges = () => (S.project?.offer?.badges || []).map(b => {
  const o = typeof b === 'string' ? { text: b } : b || {};
  const icon = /^[a-z0-9-]+$/i.test(o.icon || '') ? o.icon : 'gift';
  return { text: String(o.text || ''), icon: `${import.meta.env.BASE_URL}brand/offers/${icon}.svg` };
}).filter(b => b.text);

/** one offer: its picture and text */
export const offerHTML = b => `<img src="${esc(b.icon)}" alt="">${esc(b.text)}`;

/** what is close by (project.json loadingPlaces), shown one at a time while the map loads (runOffers) */
const placesHTML = () => {
  const L = (S.project?.loadingPlaces || []).filter(p => p?.name);
  return L.length ? `<ul class="wplc">${L.map((p, i) => `<li${i ? '' : ' class="in"'}><i>${esc(p.icon || '📍')}</i><span>${esc(p.name)}</span>${p.dist ? `<b>${esc(p.dist)}</b>` : ''}</li>`).join('')}</ul>` : '';
};

/** HTML of the waiting screen; pass the element it goes into to runOffers() once it is on the page. */
export const waitHTML = text =>
  `<div class="wait"><div class="wlogo"><i></i><img src="${esc(logo())}" alt=""></div><div class="wtxt">${esc(text)}</div>${placesHTML()}`
  + '<div class="wofr" aria-hidden="true" hidden><span>Offers</span><b></b></div></div>';

/** Cycle through the nearby places and the offers in box's waiting screen; stops by itself once the screen is gone. */
export function runOffers(box) {
  const P = [...box.querySelectorAll('.wplc li')];
  let k = 0;
  const pt = P.length > 1 && setInterval(() => {
    if (!P[0].isConnected) { clearInterval(pt); return; }
    P[k].classList.remove('in');
    P[k = (k + 1) % P.length].classList.add('in');
  }, 2000);
  const el = box.querySelector('.wofr'), list = offerBadges();
  if (!el || !list.length) return;
  const b = el.querySelector('b');
  let i = 0, t = null;
  const show = () => {
    if (!el.isConnected) { clearInterval(t); return; }
    b.innerHTML = offerHTML(list[i++ % list.length]);
    b.classList.remove('in'); void b.offsetWidth; b.classList.add('in');   // replay the slide-in
  };
  el.hidden = false;
  show();
  t = setInterval(show, 2200);
}
