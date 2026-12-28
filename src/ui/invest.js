// Value for Investment: the rising-chart button in the footer opens what is expected around the site in the coming years
// (project.json "investment": { button, title, intro, items: [{ icon, from, to, tag }], note }). No items: no button.
import { S, $, on, esc } from '../state.js';
import { showDialog, hideDialog } from './dialogs.js';

const ICONS = {
  // town growing: low to tall buildings
  city: '<path fill="currentColor" fill-rule="evenodd" d="M2 21V12h5v9zM8.5 21V7.5h6V21zM16 21V3h6v18zM3.8 14v1.6h1.4V14zm0 3v1.6h1.4V17zM10.7 10v1.6h1.6V10zm0 3.4V15h1.6v-1.6zm0 3.4v1.6h1.6v-1.6zM18.2 5.6v1.6h1.6V5.6zm0 3.6v1.6h1.6V9.2zm0 3.6v1.6h1.6v-1.6zm0 3.6V18h1.6v-1.6z"/>',
  // civic building: roof, pillars, steps
  civic: '<g fill="currentColor"><path d="M12 2 2.5 7.5v1.6h19V7.5z"/><rect x="4.4" y="10.4" width="2.4" height="7.2"/><rect x="8.7" y="10.4" width="2.4" height="7.2"/><rect x="12.9" y="10.4" width="2.4" height="7.2"/><rect x="17.2" y="10.4" width="2.4" height="7.2"/><rect x="2.5" y="18.8" width="19" height="2.4"/></g>',
  // lorry: industrial corridor
  truck: '<path fill="currentColor" fill-rule="evenodd" d="M1.5 5h12.5v11h-4.1a2.7 2.7 0 0 0-5.3 0H1.5zM15.4 8.5h3.9l3.2 4V16h-1.2a2.7 2.7 0 0 0-5.3 0h-.6zM17 10v2.6h3.7L18.6 10zM7.2 14.7a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8zM18.6 14.7a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8z"/>',
  // road in perspective
  road: '<g fill="currentColor"><path d="M9.6 2.5h1.5L9.9 21.5H2.6z"/><path d="M12.9 2.5h1.5l7 19h-7.3z"/><path d="M11.6 3h.8v2.6h-.8zM11.5 7.6h1v3.6h-1zM11.3 13.2h1.4v3.8h-1.4zM11.1 18.8h1.8v2.7h-1.8z"/></g>',
  // IT park / hospital: a tower with a cross beside an office block
  campus: '<path fill="currentColor" fill-rule="evenodd" d="M2 21V9h8v12zM11.5 21V3H22v18zM4 11.2v1.6h1.5v-1.6zm2.6 0v1.6h1.5v-1.6zM4 14.6v1.6h1.5v-1.6zm2.6 0v1.6h1.5v-1.6zM15.9 6v2h-2v1.8h2v2h1.8v-2h2V8h-2V6zM15.3 16v5h3v-5z"/>',
};

export function initInvest() {
  const V = S.project.investment || {}, items = (V.items || []).filter(i => i && i.from);
  if (!items.length) return;
  $('invBtn').hidden = false;
  $('invLbl').textContent = V.button || 'Investment';
  $('invBtn').setAttribute('aria-label', $('invLbl').textContent);   // phones show only the icon
  $('invTitle').textContent = V.title || $('invLbl').textContent;
  $('invBody').innerHTML = (V.intro ? `<p class="invintro">${esc(V.intro)}</p>` : '')
    + `<ol class="invlist">${items.map(i => `<li><span class="ic"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[i.icon] || ICONS.city}</svg></span>`
      + `<div><span>${esc(i.from)}</span>${i.to ? `<b><i aria-hidden="true">➜</i> ${esc(i.to)}</b>` : ''}${i.tag ? `<em>${esc(i.tag)}</em>` : ''}</div></li>`).join('')}</ol>`
    + (V.note ? `<div class="note">${esc(V.note)}</div>` : '');
  const box = $('inv'), isOpen = () => box.classList.contains('open'), close = () => hideDialog('inv');
  $('invBtn').addEventListener('click', () => { showDialog('inv'); box.querySelector('.body').scrollTop = 0; });
  $('invX').addEventListener('click', close);
  addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) close(); });
  // a tap on the dimmed view around the dialog closes it
  addEventListener('pointerdown', e => { if (isOpen() && !e.target.closest('#inv, #invBtn')) close(); }, true);
  on('closePopups', () => { if (isOpen()) close(); });
}
