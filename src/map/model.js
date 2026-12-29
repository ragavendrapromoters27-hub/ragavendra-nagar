// The layout's own 3D model (plots in their current colours, roads, wall, arch, common use, trees inside the
// site) packed as a GLB data URL for Google 3D Maps. Anchored at the layout centre: Google only starts
// loading a model once its anchor is on screen, and the centre is in every opening view (the entrance is not, on phones).
import * as THREE from 'three';
import { S, plot, statusOf } from '../state.js';
import { root, scene } from '../scene/renderer.js';
import { surroundGroup } from '../scene/surroundings.js';
import { inPoly } from '../scene/util.js';
import { gateArch } from '../scene/gateArch.js';
import { balloon } from '../scene/landmarks.js';
import { plotColor } from '../data/status.js';
import { sideText } from '../data/sides.js';
import { canvasTex } from '../scene/textures.js';
import { writeGLB, glbDataURL } from './glb.js';
import { centre } from './shared.js';
import { lift, atSeaLevel } from './ground.js';

export const origin = () => { const [cx, cz] = centre(); return [cx, 0, cz]; };

let cache = { key: null, url: null };
const selCache = new Map();
const unit = new THREE.BoxGeometry(1, 1, 1);

function edgeBoxes(polys, y, color, w) {
  const ms = [], q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  polys.forEach(P => P.forEach((a, k) => {
    const b = P[(k + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    if (len < 0.05) return;
    q.setFromAxisAngle(up, -Math.atan2(dz, dx));
    ms.push(new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2), q.clone(), new THREE.Vector3(len + w, 0.05, w)));
  }));
  return { mesh: new THREE.Mesh(unit, new THREE.MeshStandardMaterial({ color })), matrices: ms };
}

/** earth-coloured skirt under the boundary so the model meets uneven ground without a visible gap */
function plinth() {
  const B = S.layout.boundary, ms = [], q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  B.forEach((a, k) => {
    const b = B[(k + 1) % B.length], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    q.setFromAxisAngle(up, -Math.atan2(dz, dx));
    ms.push(new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, -1.45, (a[1] + b[1]) / 2), q.clone(), new THREE.Vector3(len + 0.3, 3, 0.3)));
  });
  return { mesh: new THREE.Mesh(unit, new THREE.MeshStandardMaterial({ color: 0x8c7a5c, roughness: 1 })), matrices: ms };
}

// Plot numbers and side lengths lie a few cm above their plot. Once the model is bent to follow Google's sloping
// ground (ground.js), a big plot face can end up as much as 0.3 m off the bilinear surface its small number follows,
// which hides the number. On the map they are lifted 0.4 m: invisible from above, and clear of the face.
const TEXT_LIFT = new THREE.Matrix4().makeTranslation(0, 0.4, 0);
const raised = o => (o.userData.flatText ? TEXT_LIFT.clone().multiply(o.matrixWorld) : o.matrixWorld);

const modelKey = () => S.split + '|' + atSeaLevel() + '|' + S.mode + '|' + JSON.stringify(S.status);

/* Plot numbers read upright from one side only. On the map they are not part of the main model: they are a small
   model of their own (numbersURL), drawn turned by `turn` quarter turns so they read upright for the way the map
   is facing, and redrawn when the map is turned past the next quarter (map3d.js). */
const isNumbers = o => !!o.geometry?.attributes?.aCenter;   // digit quads (scene/plots.js numberQuads)
function turned(o, turn) {
  const g = o.geometry.clone(), P = g.attributes.position, C = o.geometry.attributes.aCenter, K = o.geometry.attributes.aSide;
  const a = (turn * Math.PI) / 2, co = Math.round(Math.cos(a)), si = Math.round(Math.sin(a));
  for (let i = 0; i < P.count; i++) {
    const k = turn % 2 && K ? K.getX(i) : 1, cx = C.getX(i), cz = C.getY(i), dx = (P.getX(i) - cx) * k, dz = (P.getZ(i) - cz) * k;
    P.setX(i, cx + dx * co - dz * si); P.setZ(i, cz + dx * si + dz * co);   // a quarter turn clockwise seen from above, per step
  }
  const m = new THREE.Mesh(g, o.material);
  m.userData.flatText = true;
  m.matrixWorld.copy(o.matrixWorld);
  return m;
}
const numCache = new Map();
export function numbersURL(turn = 0) {
  const key = turn + '|' + atSeaLevel() + '|' + S.split;
  if (numCache.has(key)) return numCache.get(key);
  scene.updateMatrixWorld(true);
  const o = root.getObjectByName('plotNumbers');
  if (!o) return null;
  const url = glbDataURL(writeGLB([turned(o, turn), ...roadNames(turn)].map(t => ({ mesh: t, matrices: [raised(t)] })), origin(), lift));
  numCache.set(key, url);
  return url;
}

/** The names of the layout's own roads ("24 ft Road") painted along them, upright for the way the map is facing.
    A plain patch in the road's colour under each keeps the centre line from running through the letters. */
function roadNames(turn = 0) {
  const a = (turn * Math.PI) / 2, Ux = Math.round(Math.sin(a)), Uz = -Math.round(Math.cos(a));   // "up" on the screen, in layout x / z
  const FONT = 'bold 100px "Segoe UI", Arial, sans-serif', H = 112, out = [];
  (S.layout.roads || []).forEach(r => {
    let A = null, B = null, L = 0;   // the longest straight piece
    r.pts.forEach((b, i) => { const p = r.pts[i - 1], l = p ? Math.hypot(b[0] - p[0], b[1] - p[1]) : 0; if (l > L) { L = l; A = p; B = b; } });
    if (!r.name || L < 10) return;
    let W = 0;
    canvasTex(8, 8, x => { x.font = FONT; W = Math.ceil(x.measureText(r.name).width) + 24; });
    const tex = canvasTex(W, H, x => { x.font = FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffffff'; x.fillText(r.name, W / 2, H / 2 + 4); });
    tex.userData.rawForMap = true;
    let rx = (B[0] - A[0]) / L, rz = (B[1] - A[1]) / L;
    const d = rz * Ux - rx * Uz;
    if (d < -1e-3 || (Math.abs(d) <= 1e-3 && rx * Ux + rz * Uz < 0)) { rx = -rx; rz = -rz; }
    const hh = Math.min(r.w * 0.42, (L * 0.45 * H) / W), hw = (hh * W) / H, mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2;
    const flat = (y, material) => {
      const g = new THREE.BufferGeometry(), at = (u, v) => [mx + rx * hw * u + rz * hh * v, y, mz + rz * hw * u - rx * hh * v];
      g.setAttribute('position', new THREE.Float32BufferAttribute([...at(-1, -1), ...at(1, -1), ...at(1, 1), ...at(-1, 1)], 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, material);
      m.userData.flatText = true;
      out.push(m);
    };
    flat(0.2, new THREE.MeshStandardMaterial({ color: S.project.colors?.roadMap || '#2b3038', roughness: 1, side: THREE.DoubleSide }));
    flat(0.4, new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, transparent: true, side: THREE.DoubleSide }));
  });
  return out;
}

/** sold plots are see-through on the map: the photo or road map under them shows, with a light tint of their colour */
export const soldOpacity = () => S.project.colors?.soldOpacityMap ?? 1;
const seeThrough = p => soldOpacity() < 1 && statusOf(p.n) === 'sold';

/** The plot faces as the map draws them: sold ones apart, in a see-through material. Google's lighting turns gold
    into orange, so a bulk block for sale gets project.json colors.bulkMap instead. */
function mapPlots(o) {
  const C = S.project.colors || {}, g = o.geometry.clone(), col = g.attributes.color, idx = o.geometry.index.array, c = new THREE.Color(C.bulkMap || '#ffffff');
  const clear = [];   // per corner; the corners follow each other plot by plot (scene/plots.js)
  S.layout.plots.forEach(p => { const gold = C.bulkMap && S.mode === 'status' && p.bulk && plotColor(p) === C.bulk; for (const _ of p.poly) { if (gold) col.setXYZ(clear.length, c.r, c.g, c.b); clear.push(seeThrough(p)); } });
  const tint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, transparent: true, opacity: soldOpacity() });
  return [[o.material, false], [tint, true]].map(([mat, want]) => {
    const h = g.clone(), I = [];
    for (let t = 0; t < idx.length; t += 3) if (clear[idx[t]] === want) I.push(idx[t], idx[t + 1], idx[t + 2]);
    h.setIndex(I);
    const m = new THREE.Mesh(h, mat);
    m.matrixWorld.copy(o.matrixWorld);
    return I.length ? m : null;
  }).filter(Boolean);
}

/** The site slab lies under the plots too: cut out under the see-through ones. Cut into strips between all corner
    depths (z); in a strip no side starts or ends, so what is left of it is a row of trapezoids. */
function mapSlab(o) {
  const holes = S.layout.plots.filter(seeThrough).map(p => p.poly);
  const black = S.project.colors?.roadMap;   // plain colour: Google's lighting turns the asphalt picture light grey
  const mat = black ? new THREE.MeshStandardMaterial({ color: black, roughness: 1 }) : o.material;
  if (!holes.length) { const m = new THREE.Mesh(o.geometry, mat); m.matrixWorld.copy(o.matrixWorld); return m; }
  const polys = [S.layout.boundary, ...holes], y = o.geometry.attributes.position.getY(0), pos = [], uv = [], idx = [];
  const zs = [...new Set(polys.flat().map(q => q[1]))].sort((a, b) => a - b);
  for (let i = 1; i < zs.length; i++) {
    const z0 = zs[i - 1], z1 = zs[i], zm = (z0 + z1) / 2;
    if (z1 - z0 < 0.005) continue;
    const cuts = [];
    polys.forEach(P => P.forEach((a, k) => {
      const b = P[(k + 1) % P.length];
      if ((a[1] > zm) === (b[1] > zm)) return;
      const at = z => a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]);
      cuts.push([at(zm), at(z0), at(z1)]);
    }));
    cuts.sort((a, b) => a[0] - b[0]);
    for (let k = 1; k < cuts.length; k++) {
      const [l, l0, l1] = cuts[k - 1], [r, r0, r1] = cuts[k], xm = (l + r) / 2;
      if (r - l < 0.02 || !inPoly(xm, zm, polys[0]) || holes.some(h => inPoly(xm, zm, h))) continue;
      const q = pos.length / 3;
      [[l0, z0], [r0, z0], [r1, z1], [l1, z1]].forEach(([x, z]) => { pos.push(x, y, z); uv.push(x / 6, -z / 6); });
      idx.push(q, q + 2, q + 1, q, q + 3, q + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.matrixWorld.copy(o.matrixWorld);
  return m;
}
/** The white centre lines are 15 cm wide, less than a pixel from where the map looks: drawn wider, a little higher */
function mapLines(o) {
  const g = o.geometry.clone(), P = g.attributes.position, K = 1.4;   // each end of a dash is a pair of corners (scene/roads.js ribbon)
  for (let i = 0; i + 1 < P.count; i += 2) {
    const dx = (P.getX(i + 1) - P.getX(i)) / 2, dz = (P.getZ(i + 1) - P.getZ(i)) / 2, y = P.getY(i) + 0.1;
    P.setXYZ(i, P.getX(i) - dx * K, y, P.getZ(i) - dz * K); P.setXYZ(i + 1, P.getX(i + 1) + dx * K, y, P.getZ(i + 1) + dz * K);
  }
  const m = new THREE.Mesh(g, o.material);
  m.matrixWorld.copy(o.matrixWorld);
  return m;
}
const forMap = o => (o.name === 'roadLines' ? [mapLines(o)] : o.name === 'plots' ? mapPlots(o) : o.name === 'roads' ? [mapSlab(o)] : [o]);

export function modelURL() {
  const key = modelKey();
  if (cache.key === key) return cache.url;
  scene.updateMatrixWorld(true);
  const B = S.layout.boundary, parts = [];
  const visible = o => { for (let a = o; a && a !== scene; a = a.parent) if (!a.visible) return false; return true; };
  const skip = o => { for (let a = o; a && a !== root; a = a.parent) if (a === surroundGroup || a.name === 'selection') return true; return false; };
  const m = new THREE.Matrix4(), c = new THREE.Color(), p = new THREE.Vector3();
  root.traverse(o => {
    if (!o.isMesh || skip(o) || !visible(o) || o.name === 'ground' || isNumbers(o)) return;
    if (o.isInstancedMesh) {
      const ms = [], cs = o.instanceColor ? [] : null;
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m);
        p.setFromMatrixPosition(m).applyMatrix4(o.matrixWorld);
        if (o.userData.trees && !inPoly(p.x, p.z, B)) continue;
        ms.push(o.matrixWorld.clone().multiply(m));
        if (cs) { o.getColorAt(i, c); cs.push(c.clone()); }
      }
      ms.length && parts.push({ mesh: o, matrices: ms, colors: cs });
    } else if (o.geometry.attributes.position.count) {
      forMap(o).forEach(mesh => parts.push({ mesh, matrices: [raised(o)] }));
    }
  });
  parts.push(edgeBoxes(S.layout.plots.map(q => q.poly), 0.42, 0xffffff, 0.14));
  parts.push(plinth());
  cache = { key, url: glbDataURL(writeGLB(parts, origin(), lift)) };
  return cache.url;
}

/** The selected plot as its own small model: raised yellow slab, orange edge, side lengths painted on top.
    Anchored at the plot's own centre (selectionOrigin), so Google loads it as soon as the plot is on screen. */
export const selectionOrigin = n => { const P = plot(n); return P ? [P.c[0], 0, P.c[1]] : origin(); };
export function selectionURL(n, turn = 0) {
  const sold = S.hasStatus && statusOf(n) === 'sold', k = n + '|' + plotColor(plot(n)) + '|' + turn + '|' + atSeaLevel() + '|' + sold + '|' + S.split;
  if (selCache.has(k)) return selCache.get(k);
  const P = plot(n);
  if (!P) return null;
  scene.updateMatrixWorld(true);
  const sel = root.getObjectByName('selection');
  const parts = [];
  sel && sel.traverse(o => { if (!o.isMesh) return; const t = isNumbers(o) ? turned(o, turn) : o; parts.push({ mesh: t, matrices: [raised(t)] }); });
  parts.push(edgeBoxes([P.poly], 0.8, 0xff7a00, 0.3));
  if (!sold) {   // a sold plot shows no dimensions
    const sl = sideLengthQuads(P, turn);
    parts.push({ mesh: sl.mesh, matrices: sl.matrices.map(m => TEXT_LIFT.clone().multiply(m)) });
  }
  // the whole slab stands a little higher than in the 3D view, so the plot's own number (lifted, see TEXT_LIFT) is under it
  const up = new THREE.Matrix4().makeTranslation(0, 0.35, 0);
  parts.forEach(q => { q.matrices = q.matrices.map(m => up.clone().multiply(m)); });
  const url = glbDataURL(writeGLB(parts, selectionOrigin(n), lift));
  selCache.set(k, url);
  return url;
}

/** One balloon of the festival ground (layout.json "landmarkModels"), standing on its own anchor: the map places it.
    A model each, as Google only loads a model while its anchor is on screen. */
const balloonCache = new Map();
export function balloonURL(b) {
  if (!balloonCache.has(b)) {
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), at = [new THREE.Matrix4()];
    balloonCache.set(b, glbDataURL(writeGLB(balloon({ ...b, c: [0, 0], y: 0 }).map(geometry => ({ mesh: { geometry, material }, matrices: at })), [0, 0, 0])));
  }
  return balloonCache.get(b);
}

/** the welcome arch, standing on its own anchor */
let archURL = null;
export function gateArchURL() {
  if (!archURL) {
    const g = gateArch(), parts = [];
    g.updateMatrixWorld(true);
    g.traverse(o => o.isMesh && parts.push({ mesh: o, matrices: [o.matrixWorld] }));
    archURL = glbDataURL(writeGLB(parts, [0, 0, 0]));
  }
  return archURL;
}

function sideLengthQuads(p, turn = 0) {
  // "up" on the screen, in layout x / z: north, turned clockwise by the quarter turns
  const a = (turn * Math.PI) / 2, Ux = Math.round(Math.sin(a)), Uz = -Math.round(Math.cos(a));
  const E = [];
  p.poly.forEach((a, k) => { const b = p.poly[(k + 1) % p.poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); L >= 3 && E.push({ a, b, L, t: sideText(p, k) }); });
  const RW = 280, RH = 72;
  const tex = canvasTex(RW, RH * E.length, x => {
    x.font = 'bold 58px "Segoe UI", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    E.forEach((e, i) => { const t = `${e.t} ft`, cy = i * RH + RH / 2 + 3; x.lineWidth = 10; x.strokeStyle = '#fff'; x.strokeText(t, RW / 2, cy); x.fillStyle = '#7a2e00'; x.fillText(t, RW / 2, cy); });
  });
  tex.userData.rawForMap = true;
  const pos = [], uv = [], idx = [], y = 0.82, [cx, cz] = p.c;
  E.forEach(({ a, b, L }, i) => {
    // text runs along the edge and reads upright for the way the map is facing
    let rx = (b[0] - a[0]) / L, rz = (b[1] - a[1]) / L;
    const d = rz * Ux - rx * Uz;   // its "up" (rz, -rx) against the screen's up
    if (d < -1e-3 || (Math.abs(d) <= 1e-3 && rx * Ux + rz * Uz < 0)) { rx = -rx; rz = -rz; }
    const ux = rz, uz = -rx, hw = Math.min(p.bulk ? 6 : 3.6, L * 0.42), hh = (hw * RH) / RW;
    let mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    const ix = cx - mx, iz = cz - mz, id = Math.hypot(ix, iz) || 1;
    mx += (ix / id) * (hh + 0.55); mz += (iz / id) * (hh + 0.55);
    const q = pos.length / 3;
    pos.push(mx - rx * hw - ux * hh, y, mz - rz * hw - uz * hh, mx + rx * hw - ux * hh, y, mz + rz * hw - uz * hh, mx + rx * hw + ux * hh, y, mz + rz * hw + uz * hh, mx - rx * hw + ux * hh, y, mz - rz * hw + uz * hh);
    const v1 = 1 - i / E.length, v0 = v1 - 1 / E.length;
    uv.push(0, v0, 1, v0, 1, v1, 0, v1);
    idx.push(q, q + 2, q + 1, q, q + 3, q + 2);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, transparent: true, side: THREE.DoubleSide }));
  mesh.userData.flatText = true;
  mesh.updateMatrixWorld(true);
  return { mesh, matrices: [mesh.matrixWorld] };
}
