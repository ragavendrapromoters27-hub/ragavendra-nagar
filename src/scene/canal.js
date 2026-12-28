// The strip between the plots and the highway (layout.json canal, ebLine, trees, scrub; traced in tools/buildings.mjs):
// the small canal with its concrete edges and culvert, the EB line on its poles, trees and bushes. Indicative.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { S } from '../state.js';
import { ribbon } from './roads.js';
import { textures } from './textures.js';
import { rng, inPoly, polyDist, bbox, V3 } from './util.js';
import { plant } from './trees.js';

const EDGE = 0.35;   // width of the concrete edge

/** true when the point is within pad metres of the canal's edge */
export function onCanal(x, z, pad = 0) {
  const c = S.layout.canal;
  return !!c && polyDist(x, z, c.pts, false) < c.w / 2 + EDGE + pad;
}

const shift = (P, d) => P.map((p, i) => {
  const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [p[0] - ((b[1] - a[1]) / l) * d, p[1] + ((b[0] - a[0]) / l) * d];
});
const add = (group, gs, mat, cast) => { if (!gs.length) return; const m = new THREE.Mesh(mergeGeometries(gs), mat); m.castShadow = !!cast; m.receiveShadow = true; group.add(m); return m; };
/** a box from a to b (layout points), hh high */
const bar = (a, b, w, hh, y) => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), g = new THREE.BoxGeometry(L + w * 0.5, hh, w);
  return g.rotateY(-Math.atan2(b[1] - a[1], b[0] - a[0])).translate((a[0] + b[0]) / 2, y + hh / 2, (a[1] + b[1]) / 2);
};

/** the canal's open stretches: its line (west to east) with the culverts cut out, so the road runs over them */
function openParts(c) {
  const at = x => { const i = Math.max(1, c.pts.findIndex(p => p[0] >= x)), a = c.pts[i - 1], b = c.pts[i]; return [x, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])]; };
  const parts = [];
  let from = c.pts[0][0];
  const cut = to => { if (to > from) parts.push([at(from), ...c.pts.filter(p => p[0] > from + 0.1 && p[0] < to - 0.1), at(to)]); };
  [...(c.culverts || [])].sort((a, b) => a.c[0] - b.c[0]).forEach(k => { cut(k.c[0] - k.s[0] / 2 + 0.2); from = k.c[0] + k.s[0] / 2 - 0.2; });
  cut(c.pts[c.pts.length - 1][0]);
  return parts;
}

function buildCanal(group) {
  const c = S.layout.canal;
  if (!c) return;
  const edges = [], T = textures(), parts = openParts(c);
  for (const pts of parts) for (const s of [-1, 1]) { const P = shift(pts, s * (c.w + EDGE) / 2); for (let i = 1; i < P.length; i++) edges.push(bar(P[i - 1], P[i], EDGE, 0.45, -0.05)); }
  (c.culverts || []).forEach(k => edges.push(new THREE.BoxGeometry(k.s[0], 0.55, k.s[1]).translate(k.c[0], 0.22, k.c[1])));
  add(group, parts.map(p => ribbon(p, c.w + 3.6, 0.0, 5)), new THREE.MeshStandardMaterial({ map: T.mud, color: 0xc9a184, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  // the bed: dry cracked silt, or water
  add(group, parts.map(p => ribbon(p, c.w, c.dry ? 0.02 : 0.12, 3)), new THREE.MeshStandardMaterial({ ...(c.dry ? { map: T.mud, color: 0x9c8b78, roughness: 1 } : { color: 0x4db4ea, roughness: 0.25, metalness: 0.05 }), polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -40 }));
  add(group, edges, new THREE.MeshStandardMaterial({ color: 0xb9b4a9, roughness: 0.95 }), true);
}

/** electricity (EB) line: slim poles with two cross-arms, white insulators and sagging wires */
function buildEB(group) {
  const e = S.layout.ebLine;
  if (!e) return;
  const steel = [], pots = [], wires = [], P = e.pts, H = e.h || 9;
  const tips = P.map((p, i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, ang = -Math.atan2(nz, nx), out = [];
    steel.push(new THREE.CylinderGeometry(0.09, 0.15, H, 6).translate(p[0], H / 2, p[1]));
    for (const [y, r] of [[H - 0.35, 1], [H - 1.9, 0.75]]) {
      steel.push(new THREE.BoxGeometry(2 * r + 0.2, 0.12, 0.12).rotateY(ang).translate(p[0], y, p[1]));
      for (const s of [-r, r]) { const x = p[0] + nx * s, z = p[1] + nz * s; pots.push(new THREE.CylinderGeometry(0.07, 0.1, 0.26, 6).translate(x, y + 0.18, z)); out.push(V3(x, y + 0.3, z)); }
    }
    return out;
  });
  for (let i = 1; i < tips.length; i++) tips[i].forEach((b, k) => {
    const a = tips[i - 1][k], sag = 0.9, N = 10, at = t => V3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - 4 * sag * t * (1 - t), a.z + (b.z - a.z) * t);
    for (let s = 0; s < N; s++) wires.push(at(s / N), at((s + 1) / N));
  });
  add(group, steel, new THREE.MeshStandardMaterial({ color: 0x55504b, roughness: 0.7, metalness: 0.3 }), true);
  add(group, pots, new THREE.MeshStandardMaterial({ color: 0xf0eee8, roughness: 0.5 }));
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wires), new THREE.LineBasicMaterial({ color: 0x2b2b2b, transparent: true, opacity: 0.75 })));
}

export function buildCanalStrip(group) {
  buildCanal(group);
  buildEB(group);
  const L = S.layout, R = rng(83), roads = S.nearby?.roads || [];
  const G = L.gateArch;
  const free = (x, z, m) => !(G && Math.hypot(x - G.at[0], z - G.at[1]) < G.w / 2 + 3 + m) && !onCanal(x, z, m * 0.5) && !inPoly(x, z, L.boundary) && !roads.some(r => polyDist(x, z, r.pts, false) < r.w / 2 + 1 + m);
  // a few weeds in the dry bed
  if (L.canal?.dry) for (const p of openParts(L.canal)) for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let s = 3 + R() * 6; s < len - 1; s += 5 + R() * 9) { const t = s / len; plant('bush', a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + (R() - 0.5) * 1.1, 0.16 + R() * 0.16); }
  }
  (L.trees || []).forEach(([k, x, z, s]) => { if (free(x, z, 0.8)) plant(k, x, z, s); });
  for (const { poly, n } of L.scrub || []) {
    const b = bbox(poly);
    for (let i = 0, left = n; left && i < n * 12; i++) {
      const x = b.x0 + R() * b.w, z = b.z0 + R() * b.d;
      if (inPoly(x, z, poly) && free(x, z, 0.9)) { plant('bush', x, z, 0.5 + R() * 0.65); left--; }
    }
  }
}
