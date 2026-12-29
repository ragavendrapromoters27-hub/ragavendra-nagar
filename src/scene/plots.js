// All plots as one merged mesh (fast with hundreds of plots): coloured per vertex, picked by triangle.
import * as THREE from 'three';
import { S } from '../state.js';
import { plotColor } from '../data/status.js';
import { root, invalidate, updateShadows, camera, controls, beforeRender } from './renderer.js';
import { textures, stripeTex, canvasTex } from './textures.js';
import { bbox, polyArea } from './util.js';

export const Y0 = 0.08, Y1 = 0.4;   // plots sit 0.32 m above the road surface (kerb height)

let topMesh = null, colorAttr = null;
const ranges = new Map();     // n -> [firstVertex, count]
let triToPlot = null;
let hover = null;

export function buildPlots() {
  const plots = S.layout.plots;
  const pos = [], col = [], uv = [], idx = [];
  const tri = [];
  const side = { pos: [], uv: [], idx: [] };
  const lines = [];

  plots.forEach(p => {
    const P = p.poly, k0 = pos.length / 3;
    P.forEach(([x, z]) => { pos.push(x, Y1, z); col.push(1, 1, 1); uv.push(x / 6, -z / 6); });
    const tris = THREE.ShapeUtils.triangulateShape(P.map(([x, z]) => new THREE.Vector2(x, z)), []);
    tris.forEach(([a, b, c]) => {
      const cr = (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0]);
      cr > 0 ? idx.push(k0 + a, k0 + c, k0 + b) : idx.push(k0 + a, k0 + b, k0 + c);
      tri.push(p.n);
    });
    ranges.set(p.n, [k0, P.length]);

    // kerb sides (outward), u = metres along the edge
    const ccw = polyArea(P) > 0;
    let u = 0;
    for (let i = 0; i < P.length; i++) {
      let a = P[i], b = P[(i + 1) % P.length];
      if (ccw) [a, b] = [b, a];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), s = side.pos.length / 3;
      side.pos.push(a[0], Y0, a[1], b[0], Y0, b[1], b[0], Y1, b[1], a[0], Y1, a[1]);
      side.uv.push(u, 0, u + L, 0, u + L, 1, u, 1);
      side.idx.push(s, s + 1, s + 2, s, s + 2, s + 3);
      u += L;
      lines.push(a[0], Y1 + 0.015, a[1], b[0], Y1 + 0.015, b[1]);
    }
  });

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  colorAttr = new THREE.Float32BufferAttribute(col, 3);
  g.setAttribute('color', colorAttr);
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  triToPlot = Int32Array.from(tri);

  const T = textures();
  topMesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, map: T.soil }));
  topMesh.receiveShadow = true;
  topMesh.name = 'plots';
  root.add(topMesh);

  const kerbCols = S.project.scene?.kerb || ['#f6b80d', '#22252a'];
  const kerbTex = stripeTex(kerbCols[0], kerbCols[1]);
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(side.pos, 3));
  sg.setAttribute('uv', new THREE.Float32BufferAttribute(side.uv, 2));
  sg.setIndex(side.idx);
  sg.computeVertexNormals();
  const sides = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ map: kerbTex, roughness: 0.8 }));
  sides.receiveShadow = true;
  sides.name = 'kerbs';
  root.add(sides);

  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  const outline = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }));
  outline.name = 'plotLines';
  root.add(outline);

  root.add(buildNumbers(plots));
  recolor();
  return topMesh;
}

/** the block and its separate plots swapped (ui/plotTabs.js): the plots drawn again */
export function rebuildPlots() {
  ['plots', 'kerbs', 'plotLines', 'plotNumbers'].forEach(k => { const o = root.getObjectByName(k); if (o) { root.remove(o); o.geometry.dispose(); o.material.dispose(); } });
  ranges.clear();
  hover = null;
  buildPlots();
  updateShadows();
}

/* ---- plot numbers: one mesh of digit quads from a 10-glyph atlas, lying flat on each plot, upright to the north.
   A bulk block (layout.json plots[].bulk) has its name in the lower part of the atlas instead of a number. ---- */
const GW = 96, GH = 128, BH = 416, AH = GH + BH;
let atlas = null;
function digitAtlas() {
  if (atlas) return atlas;
  atlas = canvasTex(GW * 10, AH, (x) => {
    x.clearRect(0, 0, GW * 10, AH);
    x.font = 'bold 112px "Segoe UI", Arial, Helvetica, sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineJoin = 'round';
    for (let d = 0; d < 10; d++) {
      const cx = d * GW + GW / 2, cy = GH / 2 + 6;
      x.lineWidth = 16; x.strokeStyle = 'rgba(255,255,255,0.95)'; x.strokeText(String(d), cx, cy);
      x.fillStyle = '#1d2430'; x.fillText(String(d), cx, cy);
    }
    const p = S.layout.plots.find(q => q.bulk);
    const [t1, t2 = ''] = p ? p.bulk.title.toUpperCase().split(/ (?=OF )/) : [];   // "DTCP Block of 6 Plots" on two lines, so it stays large
    if (p) [[t1, 118, 62], [t2, 118, 180], [p.bulk.sites, 70, 282], [`${p.areaCent} cents`, 78, 362]].forEach(([t, px, y]) => {
      x.font = `bold ${px}px "Segoe UI", Arial, Helvetica, sans-serif`;
      x.lineWidth = 14; x.strokeText(t, GW * 5, GH + y, GW * 10 - 20); x.fillText(t, GW * 5, GH + y, GW * 10 - 20);
    });
  });
  atlas.wrapS = atlas.wrapT = THREE.ClampToEdgeWrapping;
  atlas.generateMipmaps = true;
  return atlas;
}

/* The numbers are drawn upright for a view looking north. When the camera looks south (the Entrance view, or
   after turning the view round) every number is turned half round about its own plot centre, so it never reads
   upside down. One shared switch for all number meshes, flipped in the vertex shader (nothing is rebuilt). */
const numberFlip = { value: 0 };
beforeRender.add(() => {
  const dx = controls.target.x - camera.position.x, dz = controls.target.z - camera.position.z, k = dz / (Math.hypot(dx, dz) || 1);
  if (!numberFlip.value && k > 0.2) numberFlip.value = 1;          // looking south (+z): turn round
  else if (numberFlip.value && k < -0.2) numberFlip.value = 0;     // looking north again (a margin, so east / west views do not flicker)
});
function flippable(mat) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uFlip = numberFlip;
    sh.vertexShader = 'attribute vec2 aCenter;\nuniform float uFlip;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nif (uFlip > 0.5) { transformed.x = 2.0 * aCenter.x - transformed.x; transformed.z = 2.0 * aCenter.y - transformed.z; }');
  };
  return mat;
}

export function numberQuads(list, y, sizeOf) {
  const pos = [], uv = [], idx = [], cen = [], side = [];   // side: scale when turned sideways on the map (map/model.js)
  list.forEach(({ text, c, h, w, sideways = 1 }) => {
    if (w) {   // the name of a bulk block, w metres wide
      const k = pos.length / 3, a = w / 2, b = (w * BH) / (GW * 10) / 2, v = BH / AH;
      pos.push(c[0] - a, y, c[1] + b, c[0] + a, y, c[1] + b, c[0] + a, y, c[1] - b, c[0] - a, y, c[1] - b);
      uv.push(0, 0, 1, 0, 1, v, 0, v);
      for (let i = 0; i < 4; i++) { cen.push(c[0], c[1]); side.push(sideways); }
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
      return;
    }
    const s = String(text), cw = h * (GW / GH) * 0.62, total = cw * s.length;
    let x = c[0] - total / 2;
    for (const ch of s) {
      const d = ch.charCodeAt(0) - 48;
      if (d < 0 || d > 9) { x += cw; continue; }
      const k = pos.length / 3, gw = h * (GW / GH), gx = x + cw / 2 - gw / 2;
      // north (-z) is "up" for the text
      pos.push(gx, y, c[1] + h / 2, gx + gw, y, c[1] + h / 2, gx + gw, y, c[1] - h / 2, gx, y, c[1] - h / 2);
      const u0 = d / 10, u1 = (d + 1) / 10;
      uv.push(u0, BH / AH, u1, BH / AH, u1, 1, u0, 1);
      side.push(1, 1, 1, 1);
      cen.push(c[0], c[1], c[0], c[1], c[0], c[1], c[0], c[1]);
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
      x += cw;
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aCenter', new THREE.Float32BufferAttribute(cen, 2));
  g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, flippable(new THREE.MeshBasicMaterial({ map: digitAtlas(), transparent: true, alphaTest: 0.25, depthWrite: false, side: THREE.DoubleSide })));
  m.renderOrder = 2;
  m.userData.flatText = true;   // the satellite-view model lifts flat text clear of the sloping surface under it
  return m;
}

export const numberHeight = p => { const b = bbox(p.poly); return Math.max(1.4, Math.min(3.2, Math.min(b.w, b.d) * 0.3)); };

/** what numberQuads draws on plot p: its number, or the name of a bulk block (smaller where it has to run along the short side) */
export function numberItem(p) {
  if (!p.bulk) return { text: p.n, c: p.c, h: numberHeight(p) };
  const zs = p.poly.map(q => q[1]).sort((a, b) => a - b), w = Math.min(30, bbox(p.poly).w * 0.55), short = zs[zs.length - 1] - zs[2];
  return { c: p.c, w, sideways: Math.min(1, (short * 0.86) / w) };
}

function buildNumbers(plots) {
  const m = numberQuads(plots.map(numberItem), Y1 + 0.03);
  m.name = 'plotNumbers';
  return m;
}

/* ---- colours ---- */
const tmp = new THREE.Color();
function paint(n, css, lift = 0) {
  const r = ranges.get(n); if (!r) return;
  tmp.set(css);
  if (lift) tmp.lerp(new THREE.Color(0xffffff), lift);
  for (let i = r[0]; i < r[0] + r[1]; i++) colorAttr.setXYZ(i, tmp.r, tmp.g, tmp.b);
}

export function recolor() {
  if (!colorAttr) return;
  S.layout.plots.forEach(p => paint(p.n, plotColor(p), p.n === hover ? 0.35 : 0));
  colorAttr.needsUpdate = true;
  invalidate();
}

export function setHover(n) {
  if (n === hover) return;
  const old = hover; hover = n;
  const P = S.plotsByN;
  if (old != null) paint(old, plotColor(P.get(old)));
  if (n != null) paint(n, plotColor(P.get(n)), 0.35);
  colorAttr.needsUpdate = true;
  invalidate();
}

/* ---- picking ---- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
export function pickPlot(clientX, clientY, camera, dom, extra = []) {
  const r = dom.getBoundingClientRect();
  ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObjects([topMesh, ...extra], false);
  const h = hits[0];
  if (!h) return null;
  if (h.object === topMesh) return { plot: triToPlot[h.faceIndex] };
  return { object: h.object };
}
