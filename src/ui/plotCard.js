// Plot card (and the common-use card): details, Enquire on WhatsApp (via the lead form), Share.
import { S, $, esc, plot, statusOf, emit } from '../state.js';
import { statusName } from '../data/status.js';
import { areaText, fill } from '../data/units.js';
import { sideTexts, frontText } from '../data/sides.js';
import { sendSkip } from '../analytics/leads.js';

const body = document.body;
let current = null;

export const plotUrl = n => {
  const u = new URL(location.href);
  u.search = ''; u.hash = '';
  if (n != null) u.searchParams.set('plot', n);
  if (S.split) u.searchParams.set('tab', 'plots');
  return u.href;
};

function roadText(p) {
  const L = S.layout;
  const r = (L.roads || []).concat(L.extRoads || []).find(x => x.id === p.road);
  if (r) return r.name;
  return p.roadFt ? `${p.roadFt} ft road` : '—';
}

/** the part of the layout a plot belongs to and its approval (project.json "approvals"; an empty approval shows none, not the DTCP one) */
const approvalOf = n => (S.project.approvals || []).find(a => (a.plots || []).includes(n)) || {};

const facingList = p => p.facing.filter((f, i) => i === 0 || p.front[i] >= 3);

/** one big figure of the card with its caption (HTML in, already escaped) */
const tile = (big, cap, cls = '') => `<div class="${cls}"><b>${big}</b><span>${cap}</span></div>`;
/** red arrow pointing the way the plot faces (north up) */
const TURN = { North: 0, East: 90, South: 180, West: 270 };
const arrow = f => (f in TURN ? `<svg viewBox="0 0 24 24" aria-hidden="true" style="transform:rotate(${TURN[f]}deg)"><path fill="#d32f2f" d="M12 2 4.5 10.5H9V22h6V10.5h4.5z"/></svg>` : '');

export function showPlot(n) {
  const p = plot(n);
  if (!p) return;
  current = { kind: 'plot', n };
  const P = S.project, st = statusOf(n), sold = S.hasStatus && st === 'sold';
  const corner = p.corner ?? facingList(p).length > 1;
  $('cTitle').textContent = p.bulk ? p.bulk.title : `Plot No. ${n}`;
  if (sold) {   // a sold plot: no details, no buttons, just SOLD OUT
    $('cSub').textContent = $('cNote').textContent = '';
    $('cTab').innerHTML = '<tr><td class="soldout">SOLD OUT</td></tr>';
    $('cWa').hidden = $('cShare').hidden = true;
    return open();
  }
  const C = P.colors?.status || {};
  const badge = S.hasStatus ? `<span class="stp" style="background:${esc((p.bulk && st === 'available' && P.colors?.bulk) || C[st] || '#ddd')}">${esc(statusName(n))}</span>` : '';
  $('cSub').innerHTML = badge + esc([p.bulk ? p.bulk.sites : '', corner && !p.bulk ? 'Corner plot' : '', approvalOf(n).approval ?? P.approvalShort].filter(Boolean).join(' · '));
  // the figures buyers ask for first, large: cents, facing (or the block's frontages), dimensions
  const rows = [], area = p.areaCent != null ? tile(`${p.areaCent} <small>cents</small>`, esc(areaText(p.area, p.areaSqft, p.areaCent).split(' · ')[0]))
    : tile(esc(areaText(p.area).split(' · ')[1]), esc(areaText(p.area).split(' · ')[0]));
  let top;
  if (p.bulk) {
    const front = p.bulk.rows.filter(([k]) => / frontage$/.test(k));
    top = area + front.map(([k, v]) => { const [len, road] = v.split(' · '); return tile(esc(len), esc(k) + (road ? `<br>${esc(road)}` : '')); }).join('');
    rows.push(...p.bulk.rows.filter(r => !front.includes(r)).map(r => r.map(esc)));
  } else {
    const F = facingList(p), fr = frontText(p);
    top = area + tile(F.map(f => arrow(f)).join('') + esc(F.join(' & ') || '—'), 'Facing', 'face')
      + tile(sideTexts(p).map(t => `<span>${esc(t)}</span>`).join('<i>×</i>') + ' <small>ft</small>', 'Dimensions', sideTexts(p).join('').length > 11 ? 'dims long' : 'dims');
    if (fr) rows.push(['Main frontage', `${fr.exact ? '' : '≈ '}${esc(fr.text)} ft`]);
    rows.push(['Abutting road', esc(roadText(p))]);
  }
  $('cTab').innerHTML = `<tr><td colspan="2" class="tiles"><div class="ptiles${p.bulk ? ' three' : ''}">${top}</div></td></tr>` + rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('');
  $('cTab').classList.add('tight');
  $('cWaText').textContent = 'Enquire on WhatsApp';
  $('cWa').hidden = false;
  $('cShare').hidden = false;
  $('cNote').textContent = [P.contact?.whatsappDisplay ? `WhatsApp ${P.contact.whatsappDisplay}` : '', 'Areas are approximate.'].filter(Boolean).join(' · ');
  open();
}

export function showCommon(id) {
  const c = (S.layout.commonUse || []).find(x => x.id === id);
  if (!c) return;
  current = { kind: 'common', id };
  $('cTitle').textContent = c.title;
  $('cSub').textContent = 'Common use · ' + (S.project.name || '');
  $('cTab').innerHTML = (c.rows || []).map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('');
  $('cWa').hidden = true;
  $('cShare').hidden = true;
  $('cNote').textContent = 'Areas are approximate, measured from the approved drawing.';
  open();
}

function open() {
  $('card').classList.add('open');
  body.classList.add('card-open');
  emit('layout');
}

export function closeCard(silent) {
  if (!current) return;
  current = null;
  $('card').classList.remove('open');
  body.classList.remove('card-open');
  emit('layout');
  silent || emit('cardClosed');
}

export const cardPlot = () => (current?.kind === 'plot' ? current.n : null);

/** WhatsApp link with the message filled in. */
export function waUrl(text) {
  return `https://wa.me/${S.project.contact.whatsapp}?text=${encodeURIComponent(text)}`;
}

const PHONE = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));

/** Open a WhatsApp chat with the text filled in. Phones go straight into the WhatsApp app (no "open in the app or
    the browser?" page in between); if the app is not installed, wa.me opens instead. Computers: wa.me in a new tab. */
export function openWhatsApp(text) {
  const num = S.project.contact.whatsapp, t = encodeURIComponent(text), web = waUrl(text);
  if (PHONE) {
    if (/Android/i.test(navigator.userAgent)) {
      // an Android intent opens WhatsApp (or WhatsApp Business) directly, and Chrome goes to wa.me when neither is installed
      location.href = `intent://send?phone=${num}&text=${t}#Intent;scheme=whatsapp;S.browser_fallback_url=${encodeURIComponent(web)};end`;
      return;
    }
    let gone = false;
    const left = () => { gone = true; };
    document.addEventListener('visibilitychange', left, { once: true });
    addEventListener('pagehide', left, { once: true });
    location.href = `whatsapp://send?phone=${num}&text=${t}`;
    setTimeout(() => { if (!gone && !document.hidden) location.href = web; }, 1600);   // app not installed
    return;
  }
  const w = window.open(web, '_blank');
  if (w) { try { w.opener = null; } catch { /* cross-origin */ } } else location.href = web;
}

/** tidy spaces left where {link} used to be */
export const clean = t => String(t).replace(/\s*\{link\}/g, '').replace(/[ \t]+/g, ' ').trim();

export function waMessage(kind, n, name) {
  const P = S.project, M = P.messages || {};
  const sold = S.hasStatus && statusOf(n) === 'sold';
  const b = plot(n)?.bulk;
  if (b && !sold) return clean(fill(M.bulk || 'Hi, is the {title} ({sites}) in {layout} still available?', { ...b, layout: P.name }));
  const tpl = sold ? (name ? M.soldLead : M.soldSkip) : (name ? M.lead : M.skip);
  // no page link in the message: just the plot and the question
  return clean(fill(tpl || 'Hi, is plot {n} in {layout} still available?', { name, n, layout: P.name, link: '', place: P.place || '' }));
}

export function initCard() {
  $('cx').addEventListener('click', () => closeCard());
  addEventListener('keydown', e => { if (e.key === 'Escape' && current && !$('lead').classList.contains('open')) closeCard(); });
  // Enquire on WhatsApp: straight into WhatsApp with the plot's message (no form first); logged as an enquiry
  $('cWa').addEventListener('click', () => {
    const n = cardPlot(); if (n == null) return;
    sendSkip({ plot: n, status: statusOf(n) });
    openWhatsApp(waMessage('skip', n));
  });
  $('cShare').addEventListener('click', async () => {
    const n = cardPlot(); if (n == null) return;
    const P = S.project, u = plotUrl(n), b = $('cShare'), M = P.messages || {};
    const blk = plot(n)?.bulk, vars = { n, ...blk, layout: P.name, place: P.place || '' };
    const title = blk ? '{title} ({sites}) – {layout}' : M.shareTitle, text = blk ? '{title} ({sites}) in {layout}, {place}' : M.shareText;
    try {
      if (navigator.share) { await navigator.share({ title: fill(title || 'Plot No. {n} – {layout}', vars), text: fill(text || 'Plot No. {n} in {layout}', vars), url: u }); return; }
      await navigator.clipboard.writeText(u);
      b.textContent = 'Link copied ✓';
      setTimeout(() => (b.textContent = 'Share this plot'), 2000);
    } catch (e) {
      if (!e || e.name !== 'AbortError') prompt('Copy this link:', u);
    }
  });
  // swipe the card down to close it (phones)
  const g = $('cardGrab'); let y0 = null;
  g.addEventListener('pointerdown', e => { y0 = e.clientY; g.setPointerCapture(e.pointerId); });
  g.addEventListener('pointerup', e => { if (y0 != null && e.clientY - y0 > 40) closeCard(); y0 = null; });
}
