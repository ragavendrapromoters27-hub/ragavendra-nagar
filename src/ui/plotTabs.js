// Top menu: Bulk Block | Plots 10 to 15. The same land as one block, or as its separate plots (layout.json: the block's
// `parts`). Works in both the 3D and the satellite view; ?tab=plots in the address opens on the separate plots.
import { S, $, emit } from '../state.js';
import { rebuildPlots } from '../scene/plots.js';

let base = null;   // the plots as in layout.json, with the block in one piece

const indexPlots = () => { S.plotsByN.clear(); S.layout.plots.forEach(p => (p.members || [p.n]).forEach(n => S.plotsByN.set(n, p))); };   // a site of the block leads to the block

function apply(split) {
  S.split = split;
  S.layout.plots = split ? base.flatMap(p => p.parts || [p]) : base;
  indexPlots();
}

/** Before the scene is built: number the plots and pick the tab to open on. */
export function initPlots() {
  base = S.layout.plots;
  S.block = base.find(p => p.parts?.length) || null;
  apply(!!S.block && S.qs.get('tab') === 'plots');
}

/** onSwitch: called before the plots change (closes the card); show(block): brings the block into view */
export function initPlotTabs({ onSwitch, show }) {
  const el = $('plotTabs');
  if (!S.block) return;
  const ns = S.block.members;
  el.querySelector('[data-t=plots]').textContent = `Plots ${ns[0]} to ${ns[ns.length - 1]}`;
  el.hidden = false;
  const mark = () => el.querySelectorAll('button').forEach(b => {
    const on = (b.dataset.t === 'plots') === S.split;
    b.classList.toggle('on', on);
    b.setAttribute('aria-checked', String(on));
  });
  el.addEventListener('click', e => {
    const b = e.target.closest('button[data-t]');
    if (!b) return;
    const split = b.dataset.t === 'plots';
    onSwitch();
    if (split !== S.split) {
      apply(split);
      rebuildPlots();
      mark();
      try { const u = new URL(location.href); split ? u.searchParams.set('tab', 'plots') : u.searchParams.delete('tab'); history.replaceState(null, '', u.href); } catch { /* file:// */ }
      emit('plots');
    }
    show(S.block);
  });
  mark();
}
