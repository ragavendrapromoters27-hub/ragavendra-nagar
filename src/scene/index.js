// Builds the 3D scene from layout.json and wires pointer picking.
import { S, emit } from '../state.js';
import { initRenderer, renderer, camera, updateShadows, invalidate, beforeRender } from './renderer.js';
import { buildPlots, pickPlot, setHover, recolor } from './plots.js';
import { buildRoads } from './roads.js';
import { buildCommonUse, pickables } from './commonUse.js';
import { buildSurroundings, surroundGroup } from './surroundings.js';
import { buildBuildings } from './buildings.js';
import { buildLandmarks } from './landmarks.js';
import { buildGateArch } from './gateArch.js';
import { buildCanalStrip } from './canal.js';
import { buildNeighbourhood } from './neighbourhood.js';
import { buildDirections } from './directions.js';
import { buildEntrance } from './entrance.js';
import { buildFences } from './fence.js';
import { buildLabels } from './labels.js';
import { flushTrees } from './trees.js';
import { stopOrbit, heading, jump } from './cameras.js';
import { bbox } from './util.js';

export function siteInfo() {
  const b = bbox(S.layout.boundary);
  const size = Math.hypot(b.w, b.d) / 2;
  // a very small layout still gets a full-size world around it (layout.json worldRadius): sky, haze, zoom limits
  return { cx: b.cx, cz: b.cz, size, radius: Math.max(size, +S.layout.worldRadius || 0) };
}

export function buildScene(el) {
  const site = siteInfo();
  initRenderer(el, site);
  buildRoads();
  buildPlots();
  buildCommonUse();
  buildEntrance();
  buildFences();
  buildDirections();
  buildSurroundings(site);
  buildBuildings(surroundGroup);
  buildLandmarks(surroundGroup);
  buildGateArch(surroundGroup);
  buildCanalStrip(surroundGroup);
  buildNeighbourhood(site);
  flushTrees();
  buildLabels(site);
  jump('aerial');
  updateShadows();
  wirePointer();
  beforeRender.add(() => emit('heading', heading()));
  return site;
}

function wirePointer() {
  const dom = renderer.domElement;
  let down = null;
  dom.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || down) return;
    const h = pickPlot(e.clientX, e.clientY, camera, dom);
    setHover(h && h.plot != null ? h.plot : null);
    dom.style.cursor = h ? 'pointer' : 'grab';
  });
  dom.addEventListener('pointerleave', () => setHover(null));
  dom.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; stopOrbit(); emit('interact'); });
  dom.addEventListener('pointerup', e => {
    if (!down) return;
    const moved = Math.hypot(e.clientX - down[0], e.clientY - down[1]);
    down = null;
    if (moved > 6) return;
    const h = pickPlot(e.clientX, e.clientY, camera, dom, pickables);
    if (h && h.plot != null) emit('tapPlot', h.plot);
    else if (h && h.object?.userData.cu) emit('tapCommon', h.object.userData.cu);
    else emit('tapEmpty');
  });
  dom.addEventListener('pointercancel', () => { down = null; });
}

export { recolor, invalidate };
