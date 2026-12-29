// Fences inside the site (layout.json "fences": [{ pts: [[x, z], …], h }]): concrete posts, steel rails and crossed wire.
// Part of the site itself, so the satellite-view model has them too (map/model.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { S } from '../state.js';
import { root } from './renderer.js';
import { Y0 } from './plots.js';

export function buildFences() {
  const posts = [], steel = [];
  // a bar from a to b (both [x, y, z]), t thick
  const bar = (a, b, t) => {
    const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), L = D.length();
    const g = new THREE.BoxGeometry(t, t, L);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), D.normalize()));
    return g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  };
  for (const { pts, h = 1.8 } of S.layout.fences || []) for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.8));
    const at = (k, y) => [a[0] + ((b[0] - a[0]) * k) / n, Y0 + y, a[1] + ((b[1] - a[1]) * k) / n];
    for (let k = 0; k <= n; k++) posts.push(bar(at(k, 0), at(k, h + 0.15), 0.18));
    for (const y of [0.2, h / 2, h]) steel.push(bar(at(0, y), at(n, y), 0.07));
    for (let k = 0; k < n; k++) steel.push(bar(at(k, 0.2), at(k + 1, h), 0.04), bar(at(k, h), at(k + 1, 0.2), 0.04));
  }
  if (!posts.length) return;
  for (const [gs, color, name] of [[posts, 0xf4f1ea, 'fence posts'], [steel, 0x8a949c, 'fence']]) {
    const m = new THREE.Mesh(mergeGeometries(gs), new THREE.MeshStandardMaterial({ color, roughness: 0.7 }));
    m.castShadow = m.receiveShadow = true;
    m.name = name;
    root.add(m);
  }
}
