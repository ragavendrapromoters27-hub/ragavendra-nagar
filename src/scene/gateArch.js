// The welcome arch over the road to the site (layout.json "gateArch": at, dir = the way in, w = road width):
// two blue pillars outside the road, a name board readable from both sides and a curved crown. Colours from project.json. Indicative.
import * as THREE from 'three';
import { S } from '../state.js';
import { textTex } from './textures.js';

/** the arch as a group standing on its own origin, turned to face the road (also used on Google's map: map/model.js) */
export function gateArch() {
  const A = S.layout.gateArch, C = S.project.colors || {}, P = S.project;
  const mat = (color, roughness = 0.6) => new THREE.MeshStandardMaterial({ color, roughness });
  const blue = mat(C.gateArch || C.accent || '#5a5f6a'), gold = mat(C.highlight || '#c9ccd2');
  const g = new THREE.Group(), PW = 1.3, px = A.w / 2 + 0.4 + PW / 2, H = 6.2, BH = 2.1;
  const box = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); };
  for (const s of [-1, 1]) {
    box(PW + 0.5, 0.9, PW + 0.5, s * px, 0.45, 0, blue);
    box(PW, H + BH + 0.3, PW, s * px, (H + BH + 0.3) / 2, 0, blue);
    for (const y of [2.4, 4.1]) box(PW + 0.12, 0.28, PW + 0.12, s * px, y, 0, gold);
    box(PW + 0.4, 0.3, PW + 0.4, s * px, H + BH + 0.45, 0, gold);
    const top = new THREE.Mesh(new THREE.ConeGeometry(PW * 0.72, 1.1, 4).rotateY(Math.PI / 4), blue);
    top.position.set(s * px, H + BH + 1.15, 0); g.add(top);
  }
  // the board between the pillars, with gold rails above and below
  const bw = 2 * px - PW;
  const tex = textTex([P.name, P.approvalLine || ''], { w: 1024, h: Math.round((1024 * BH) / bw), bg: C.gateArch || C.accent || '#5a5f6a', fg: '#ffffff', font: 'bold 96px "Segoe UI", Arial, sans-serif', sub: 'bold 44px "Segoe UI", Arial, sans-serif' });
  tex.userData.rawForMap = true;
  const sign = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 });
  box(bw, BH, 0.5, 0, H + BH / 2, 0, [blue, blue, blue, blue, sign, sign]);   // box UVs: reads correctly from both sides
  box(bw, 0.22, 0.75, 0, H, 0, gold);
  box(bw, 0.22, 0.75, 0, H + BH, 0, gold);
  // the curved crown
  const r = bw * 0.36, rise = 1.7, crown = (k, d, m) => {
    const s = new THREE.Shape();
    s.moveTo(-r * k, 0); s.quadraticCurveTo(0, rise * 2 * k, r * k, 0); s.lineTo(-r * k, 0);
    const o = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 20 }).translate(0, H + BH + 0.1, -d / 2), m);
    g.add(o);
  };
  crown(1, 0.4, gold); crown(0.8, 0.56, blue);
  g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  g.rotation.y = Math.atan2(-A.dir[0], -A.dir[1]);   // its front (+z) faces the people coming in
  return g;
}

/** whether it stands right at the site entrance (its name tag then goes above the arch) */
export const archAtEntrance = () => { const A = S.layout.gateArch, E = S.layout.entrance; return !!A && !!E && Math.hypot(A.at[0] - E[0], A.at[1] - E[1]) < 8; };

export function buildGateArch(group) {
  const A = S.layout.gateArch;
  if (!A) return;
  const g = gateArch();
  g.name = 'gateArch';
  g.position.set(A.at[0], 0, A.at[1]);
  group.add(g);
}
