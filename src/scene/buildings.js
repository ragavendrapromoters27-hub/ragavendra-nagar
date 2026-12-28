// The real buildings around the site (layout.json "buildings", traced in tools/buildings.mjs): flat-roofed houses with
// parapets, stair rooms, water tanks and windows; sheds; the convention halls; the water tower. Everything is merged into
// one mesh with vertex colours. Shapes are indicative.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { S, statusOf } from '../state.js';
import { textures } from './textures.js';
import { rng, flatPoly, polyDist, inPoly } from './util.js';
import { plant } from './trees.js';

const GLASS = '#3d4a57', TRIM = '#f4f2ec', STOREY = 3.2, RAD = Math.PI / 180;

/** true when the point is on (or within pad metres of) a traced building or its paved / earth ground */
export function onBuilding(x, z, pad = 0) {
  return [...(S.layout.buildings || []), ...(S.layout.landmarkModels || []).filter(b => b.s)].some(b => {
    const a = (b.a || 0) * RAD, dx = x - b.c[0], dz = z - b.c[1];
    const u = dx * Math.cos(a) - dz * Math.sin(a), v = dx * Math.sin(a) + dz * Math.cos(a);
    return Math.abs(u) < b.s[0] / 2 + pad && Math.abs(v) < b.s[1] / 2 + pad;
  }) || (S.layout.grounds || []).some(g => inPoly(x, z, g.poly));
}

/** the area the traced buildings cover: no made-up houses in there */
export function tracedArea() {
  const B = S.layout.buildings || [];
  if (!B.length) return () => false;
  const xs = B.map(b => b.c[0]), zs = B.map(b => b.c[1]), x0 = Math.min(...xs) - 15, x1 = Math.max(...xs) + 15, z0 = Math.min(...zs) - 15, z1 = Math.max(...zs) + 15;
  return (x, z) => x > x0 && x < x1 && z > z0 && z < z1;
}

function paint(g, hex, shade = 1) {
  if (g.index) g = g.toNonIndexed();
  g.deleteAttribute('uv');
  const c = new THREE.Color(hex).multiplyScalar(shade), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
const box = (w, h, d, x, y, z, hex, shade) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), hex, shade);   // y = its underside

/** ridge / arched roof along x, with its end walls. n = 2: a plain ridge; more: an arch */
function vault(w, d, y, rise, roof, wall, n) {
  const at = i => { const t = i / n; return [y + rise * (n === 2 ? 1 - Math.abs(2 * t - 1) : Math.sin(Math.PI * t)), (t - 0.5) * d]; };
  const top = [], ends = [], X = w / 2;
  for (let i = 0; i < n; i++) {
    const [ya, za] = at(i), [yb, zb] = at(i + 1);
    top.push(-X, ya, za, -X, yb, zb, X, yb, zb, -X, ya, za, X, yb, zb, X, ya, za);
    ends.push(X, y, 0, X, ya, za, X, yb, zb, -X, y, 0, -X, yb, zb, -X, ya, za);
  }
  const mk = (p, hex) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return paint(g, hex); };
  return [mk(top, roof), mk(ends, wall)];
}

/** windows on all four sides, floor by floor, with a sunshade above each; a door on the ground floor */
function openings(out, w, d, h, y0, R, door = true) {
  const floors = Math.max(1, Math.round(h / STOREY));
  for (let f = 0; f < floors; f++) {
    const y = y0 + f * STOREY + 1;
    for (const [len, off, alongX] of [[w, d / 2, true], [w, -d / 2, true], [d, w / 2, false], [d, -w / 2, false]]) {
      const n = Math.max(1, Math.floor(len / 3.6));
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n * len - len / 2, isDoor = door && !f && off > 0 && i === (n >> 1);
        if (!isDoor && R() < 0.12) continue;
        const ww = isDoor ? 1.1 : 1.4, hh = isDoor ? 2.2 : 1.3, yy = isDoor ? y0 + 0.05 : y, s = Math.sign(off);
        const put = (a, b, t, yv, hex) => out.push(alongX ? box(a, b, t, u, yv, off, hex) : box(t, b, a, off, yv, u, hex));
        put(ww, hh, 0.1, yy, isDoor ? '#6b4a33' : GLASS);
        out.push(alongX ? box(ww + 0.4, 0.1, 0.5, u, yy + hh + 0.1, off + s * 0.25, TRIM) : box(0.5, 0.1, ww + 0.4, off + s * 0.25, yy + hh + 0.1, u, TRIM));
      }
    }
  }
}

function parapet(out, w, d, y, wall, x = 0, z = 0) {
  const t = 0.2, H = 0.85;
  for (const s of [-1, 1]) out.push(box(w, H, t, x, y, z + s * (d - t) / 2, wall), box(t, H, d - 2 * t, x + s * (w - t) / 2, y, z, wall));
}
const slab = (out, w, d, y, roof, x = 0, z = 0) => out.push(box(w - 0.3, 0.12, d - 0.3, x, y, z, roof));
const tank = (out, x, y, z, R) => out.push(paint(new THREE.CylinderGeometry(0.6, 0.65, 1.3, 10).translate(x, y + 0.75, z), R() < 0.55 ? '#f2f2f0' : R() < 0.5 ? '#2d62b0' : '#24262a'));

const TYPES = {
  house(out, { s: [w, d], h, wall, roof }, R) {
    const deep = d >= w, back = h > 4 && Math.max(w, d) > 9 ? 2.2 : 0;   // the top floor steps back behind an open terrace
    const low = back ? h - STOREY : h, side = R() < 0.5 ? -1 : 1;
    out.push(box(w, low, d, 0, 0, 0, wall));
    openings(out, w, d, low, 0, R);
    let W = w, D = d, x = 0, z = 0;
    if (back) {
      slab(out, w, d, low, '#b5b1a8'); parapet(out, w, d, low, wall);
      if (deep) { D = d - back; z = -back / 2; } else { W = w - back; x = (-side * back) / 2; }
      const top = [box(W, STOREY, D, 0, low, 0, wall, 0.97)];
      openings(top, W, D, STOREY, low, R, false);
      top.forEach(g => out.push(g.translate(x, 0, z)));
    }
    for (let y = STOREY; y < h - 0.1; y += STOREY) out.push(box(w + 0.16, 0.18, d + 0.16, 0, y - 0.18, 0, TRIM));
    out.push(box(W + 0.3, 0.16, D + 0.3, x, h - 0.16, z, TRIM));
    slab(out, W, D, h, roof, x, z); parapet(out, W, D, h, wall, x, z);
    if (Math.min(W, D) < 5) return;
    const sw = 2.6, sd = 3.4, sx = x + side * (W / 2 - sw / 2 - 0.1), sz = z - D / 2 + sd / 2 + 0.1;   // stair room, with the tank on or beside it
    out.push(box(sw, 2.4, sd, sx, h, sz, wall, 0.95), box(sw + 0.4, 0.14, sd + 0.4, sx, h + 2.4, sz, TRIM), box(0.9, 1.9, 0.08, sx, h + 0.1, sz + sd / 2, '#6b4a33'));
    R() < 0.5 ? tank(out, sx, h + 2.5, sz, R) : tank(out, x - side * (W / 2 - 1.2), h, z - D / 2 + 1.2, R);
  },
  block(out, { s: [w, d], h, wall, roof }, R) {
    out.push(box(w, h, d, 0, 0, 0, wall));
    openings(out, w, d, h, 0, R, false);
    for (let y = STOREY; y < h + 0.1; y += STOREY) out.push(box(w + 0.5, 0.2, d + 0.5, 0, y - 0.2, 0, TRIM));
    slab(out, w, d, h, roof); parapet(out, w, d, h, wall);
    for (let z = -d / 2 + 3; z < d / 2 - 2; z += 7) tank(out, 0, h, z, () => 0);
  },
  shed(out, { s: [w, d], h, wall, roof }) {
    const turn = d > w, L = turn ? d : w, W = turn ? w : d, eave = h * 0.82, parts = [box(L, eave, W, 0, 0, 0, wall), ...vault(L + 0.5, W + 0.6, eave, Math.min(h * 0.25, W * 0.16), roof, wall, 2)];
    parts.forEach(g => out.push(turn ? g.rotateY(Math.PI / 2) : g));
  },
  hall(out, { s: [w, d], h, wall, roof }) {
    const eave = h * 0.68, aisle = 3.2, D = d - 2 * aisle;
    out.push(box(w, eave, D, 0, 0, 0, wall), ...vault(w, D + 0.8, eave, h - eave, roof, wall, 10));
    for (const s of [-1, 1]) {
      out.push(box(w * 0.94, eave * 0.62, aisle, -w * 0.02, 0, s * (D + aisle) / 2, wall, 0.94), box(w * 0.95, 0.2, aisle + 0.5, -w * 0.02, eave * 0.62, s * (D + aisle) / 2, roof, 0.92));
      for (let x = -w / 2 + 4; x < w / 2 - 4; x += 5) out.push(box(2, 1.1, 0.1, x, eave * 0.72, s * D / 2, GLASS), box(2.2, 2, 0.1, x, 1, s * (D / 2 + aisle), GLASS));
    }
    // the tall front wall on the highway side
    out.push(box(0.8, eave + 0.6, d + 1.5, w / 2 + 0.4, 0, 0, wall), box(0.8, h - eave + 0.4, d * 0.62, w / 2 + 0.4, eave + 0.6, 0, wall), box(0.12, 3.6, d * 0.4, w / 2 + 0.85, 0.2, 0, GLASS));
  },
  // a sweet shop: counter under a striped awning, and a sign board
  stall(out, { s: [w, d], h, wall, roof }) {
    out.push(box(w, h, d, 0, 0, 0, wall), box(w + 0.6, 0.3, d + 0.6, 0, h, 0, roof), box(w * 0.86, 1.7, 0.3, 0, h + 0.3, d / 2 - 0.2, roof), box(w * 0.7, 0.5, 0.1, 0, h + 0.9, d / 2, '#ffffff'));
    out.push(box(w * 0.8, 1.6, 0.1, 0, 1.4, d / 2 + 0.05, GLASS), box(w * 0.86, 1.1, 1, 0, 0, d / 2 + 0.6, '#b98ad6'));
    const N = 10, sw = (w + 0.4) / N;
    for (let i = 0; i < N; i++) out.push(paint(new THREE.BoxGeometry(sw, 0.12, 2.8).rotateX(0.35).translate(-w / 2 - 0.2 + sw * (i + 0.5), 3.5, d / 2 + 1.2), i % 2 ? '#ffffff' : roof));
  },
  // a bus shelter, open towards the road (+z)
  busstop(out, { s: [w, d], h, wall, roof }) {
    out.push(box(w + 1, 0.15, d + 1, 0, 0, 0, '#c9c6be'), box(w + 0.8, 0.25, d + 0.8, 0, h, 0, roof), box(w, h - 0.8, 0.12, 0, 0.6, -d / 2, '#a9dcf5'), box(0.12, h - 0.8, d * 0.8, -w / 2, 0.6, 0, wall));
    for (const x of [-w / 2, 0, w / 2]) for (const z of [-d / 2, d / 2]) out.push(box(0.18, h, 0.18, x, 0, z, '#2b3038'));
    out.push(box(w * 0.7, 0.2, 0.9, 0, 0.7, -d / 2 + 0.9, '#e8892b'), box(0.16, 4.6, 0.16, w / 2 + 1.4, 0, d / 2, '#2b3038'), box(1.5, 1.5, 0.14, w / 2 + 1.4, 3.4, d / 2 + 0.1, wall));
  },
  tower(out, { s: [w], h, wall, roof }) {
    const r = w / 2, y = h * 0.6;
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; out.push(box(0.4, y, 0.4, Math.cos(a) * r * 0.75, 0, Math.sin(a) * r * 0.75, wall)); }
    const ring = (r0, r1, hh, yy, hex) => out.push(paint(new THREE.CylinderGeometry(r1, r0, hh, 18).translate(0, yy + hh / 2, 0), hex));
    ring(r * 0.85, r, 0.6, y, wall); ring(r, r, 1.4, y + 0.6, wall); ring(r * 1.01, r * 1.01, 1.5, y + 2, roof); ring(r, r, 1, y + 3.5, wall); ring(r, 0.4, 1.1, y + 4.5, wall);
  },
};

export function place(out, b, R) {
  const parts = [], m = new THREE.Matrix4().makeRotationY((b.a || 0) * RAD).setPosition(b.c[0], 0, b.c[1]);
  (TYPES[b.t] || TYPES.house)(parts, b, R);
  parts.forEach(g => out.push(g.applyMatrix4(m)));
}

/** small trees in the front yard of a sold plot, between the house and the road (wider plots get two) */
function frontTrees(b) {
  const a = (b.a || 0) * RAD, [w, d] = b.s, side = b.plot % 2 ? -1 : 1;
  for (const s of w > 9 ? [-1, 1] : [side]) {
    const u = s * (w / 2 - 0.5), v = d / 2 + 0.85;   // the door is in the middle: keep it clear
    plant('broad', b.c[0] + u * Math.cos(a) + v * Math.sin(a), b.c[1] - u * Math.sin(a) + v * Math.cos(a), 0.42 + ((b.plot * 7) % 5) * 0.03);
  }
}

/** the houses on the sold plots (layout.json "plotHouses"), see-through so the plot number and colour still show.
 *  A plot that is not sold stays empty. */
function buildPlotHouses(group) {
  const R = rng(5), out = [];
  for (const b of S.layout.plotHouses || []) { const one = []; place(one, b, R); if (statusOf(b.plot) === 'sold') { out.push(...one); frontTrees(b); } }
  if (!out.length) return;
  const g = mergeGeometries(out);
  // the depth first, then the colour: only the outside of a house shows, not every wall and floor behind it
  const depth = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true }));
  const skin = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, transparent: true, opacity: 0.42, depthWrite: false }));
  depth.renderOrder = 20; skin.renderOrder = 21; skin.name = 'plot houses';
  group.add(depth, skin);
}

export function buildBuildings(group) {
  const L = S.layout, R = rng(47), T = textures(), out = [];
  for (const b of L.buildings || []) place(out, b, R);
  if (out.length) {
    const m = new THREE.Mesh(mergeGeometries(out), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 }));
    m.castShadow = m.receiveShadow = true; m.name = 'buildings';
    group.add(m);
  }
  buildPlotHouses(group);
  for (const k of ['tar', 'earth']) {
    const gs = (L.grounds || []).filter(g => g.k === k).map(g => flatPoly(g.poly, 0.01, 8));
    if (!gs.length) continue;
    const m = new THREE.Mesh(mergeGeometries(gs), new THREE.MeshStandardMaterial({ map: k === 'tar' ? T.asphalt : T.earth, color: k === 'tar' ? 0xffffff : 0xffd9bd, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    m.receiveShadow = true; group.add(m);
  }
  const roads = (S.nearby?.roads || []);
  for (const { k, step, pts } of L.treeLines || []) for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], n = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / step);
    for (let j = 0; j < n; j++) {
      const t = (j + R() * 0.5) / n, w = k === 'palm' ? 1 : 5, x = a[0] + (b[0] - a[0]) * t + (R() - 0.5) * w, z = a[1] + (b[1] - a[1]) * t + (R() - 0.5) * w;
      if (!roads.some(r => polyDist(x, z, r.pts, false) < r.w / 2 + 2)) plant(k, x, z, 0.75 + R() * 0.45);
    }
  }
}
