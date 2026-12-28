// "Directions" view: white arrows moving along the road from the main road to the entrance, as in Street View.
// Shown while the Directions chip was the last camera chip chosen.
import * as THREE from 'three';
import { S, on } from '../state.js';
import { root, camera, beforeRender, invalidate } from './renderer.js';
import { CHEVRON, routeArrows } from '../data/route.js';

const GAP = 11, SPEED = 9, Y = 0.7;   // metres between arrows, metres a second, height (clear of the canal bridge)

export function buildDirections() {
  if (!(S.layout.directions?.length > 1)) return;
  const sh = new THREE.Shape(CHEVRON.map(([u, v]) => new THREE.Vector2(u, -v)));
  const geo = new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2);
  const n = routeArrows(GAP).length + 1;
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), n);
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.name = 'directions';
  root.add(mesh);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), size = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  const pose = now => {
    size.setScalar(Math.min(1.9, Math.max(1, camera.position.y / 170)));   // seen from further up (phones): larger
    const A = routeArrows(GAP, ((now / 1000) * SPEED) % GAP);
    A.slice(0, n).forEach((r, i) => mesh.setMatrixAt(i, m.compose(p.set(r.x, Y, r.z), q.setFromAxisAngle(up, Math.atan2(-r.dz, r.dx)), size)));
    mesh.count = Math.min(n, A.length);
    mesh.instanceMatrix.needsUpdate = true;
  };
  pose(0);
  on('camera', v => { mesh.visible = v === 'directions'; invalidate(); });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  beforeRender.add(() => mesh.visible && pose(performance.now()));
  setInterval(() => { if (mesh.visible && !document.hidden && !S.mapOn) invalidate(); }, 40);
}
