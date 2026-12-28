// The promoter's landmarks as small models (layout.json "landmarkModels", tools/landmarks.mjs): schools, halls, the sweet
// shop, the bus stop and the balloons of the festival ground. Their names are in layout.json "surroundings". Indicative.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { S } from '../state.js';
import { place } from './buildings.js';
import { rng } from './util.js';

/** a hot-air balloon: striped envelope, tapering to the basket; y = height of the basket above the ground */
export function balloon({ c: [x, z], y, r, colors }) {
  const GORES = 16, g = new THREE.SphereGeometry(r, GORES * 2, 18).toNonIndexed(), P = g.attributes.position, n = P.count;
  const col = new Float32Array(n * 3), C = colors.map(h => new THREE.Color(h));
  for (let i = 0; i < n; i += 3) {
    // the stripe of the whole triangle, from its middle
    const mx = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, mz = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3;
    const k = Math.floor(((Math.atan2(mz, mx) / (Math.PI * 2) + 1) % 1) * GORES) % C.length;
    for (let j = i; j < i + 3; j++) {
      col.set([C[k].r, C[k].g, C[k].b], j * 3);
      const t = Math.max(0, -P.getY(j) / r);                 // lower half: drawn in towards the mouth
      P.setXYZ(j, P.getX(j) * (1 - 0.25 * t), P.getY(j) * (1 + 0.35 * t), P.getZ(j) * (1 - 0.25 * t));
    }
  }
  g.deleteAttribute('uv');
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  g.translate(x, y + r * 1.75, z);
  const paint = (q, hex) => { q = q.toNonIndexed(); q.deleteAttribute('uv'); const h = new THREE.Color(hex), m = q.attributes.position.count, a = new Float32Array(m * 3); for (let i = 0; i < m; i++) a.set([h.r, h.g, h.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q; };
  const b = r * 0.24, out = [g, paint(new THREE.BoxGeometry(b, b * 0.8, b).translate(x, y + b * 0.4, z), '#7a4a25')];
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) out.push(paint(new THREE.CylinderGeometry(0.05, 0.05, r * 0.45, 4).translate(x + sx * b * 0.45, y + b * 0.8 + r * 0.2, z + sz * b * 0.45), '#3a3a3a'));
  return out;
}

export function buildLandmarks(group) {
  const L = S.layout.landmarkModels;
  if (!L?.length) return;
  const out = [], R = rng(61);
  L.forEach(b => (b.t === 'balloon' ? out.push(...balloon(b)) : place(out, b, R)));
  const m = new THREE.Mesh(mergeGeometries(out), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }));
  m.castShadow = m.receiveShadow = true;
  m.name = 'landmarks';
  group.add(m);
}
