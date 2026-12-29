// Google 3D satellite map: the layout model (GLB) placed at its GPS position, plus labels.
import { S, plot, statusOf, emit, on } from '../state.js';
import { plotColor } from '../data/status.js';
import { inPoly } from '../scene/util.js';
import { modelURL, soldOpacity, selectionURL, selectionOrigin, numbersURL, balloonURL, gateArchURL, origin } from './model.js';
import { groundAt, flat, setSeaLevel, atSeaLevel } from './ground.js';
import { CAL, centre, entrance, svgLabel, labelList, areaBox, startLL, isTall, homeRange, siteSpan } from './shared.js';
import { DG } from './geo.js';
import { routeArrows, routes, chevronAt } from '../data/route.js';
import { bigness } from '../scene/cameras.js';
import { makePointers, safeRect } from '../scene/pointers.js';

// The map opens 740 m out (startRange), with the whole layout and its surroundings in view.
// Landmarks that are off screen get an arrow at the screen edge. Zooming out goes to about farRange(), where the
// villages, highway and railway are in view and the layout is picked out by its yellow boundary and a big name tag.
// Park / temple / road labels only appear when zoomed in (closer than DETAIL_R).
const START_TILT = 40;
/** how much further out to stand so the site fits the free area instead of the whole screen */
const fitFree = (w = innerWidth, h = innerHeight) => { const R = safeRect(); return Math.min(1.8, Math.max(1, h / (R.b - R.t), w / (R.r - R.l))); };
const startRange = () => 740;   // metres from the site, on every screen (the balloons beside the bypass are in view; keep below DETAIL_R)
const farRange = () => Math.max(3500, homeRange()) * (isTall() ? 1.25 : 1);
const DETAIL_R = 800;

/** The site's name banner (an SVG picture: Google's 3D markers take SVG, not HTML). */
function banner(P) {
  const e = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const acc = P.colors?.accent || '#8c141e', title = P.name || 'Our layout';
  const sub = P.nameLocal || P.place || '';
  const W = Math.round(Math.max(190, 62 + Math.max(title.length * 12.2, sub.length * 8) + 18)), H = 60, cx = W / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H + 14}" viewBox="0 0 ${W} ${H + 14}">
<defs><linearGradient id="bn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${acc}"/><stop offset="1" stop-color="#2a0a0e"/></linearGradient></defs>
<path d="M${cx - 10} ${H - 1} L${cx} ${H + 12} L${cx + 10} ${H - 1} Z" fill="#f5c518"/>
<rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="16" fill="url(#bn)" fill-opacity="0.82" stroke="#f5c518" stroke-width="2.5"/>
<circle cx="31" cy="${H / 2}" r="17" fill="#f5c518"/>
<path d="M31 ${H / 2 - 10} l-11 9 h3.5 v10 h5.5 v-6 h4 v6 h5.5 v-10 h3.5 z" fill="${acc}"/>
<text x="58" y="${H / 2 - 2}" font-family="Segoe UI,Arial,Helvetica,sans-serif" font-size="20" font-weight="800" fill="#ffffff">${e(title)}</text>
<text x="58" y="${H / 2 + 16}" font-family="Segoe UI,Nirmala UI,Latha,Arial,sans-serif" font-size="12" font-weight="600" fill="#ffe7a3">${e(sub)}</text>
</svg>`;
}

const grow = (b, m) => {
  const dl = m / 111320, dg = m / (111320 * Math.cos(((b.north + b.south) / 2) * DG));
  return { north: b.north + dl, south: b.south - dl, east: b.east + dg, west: b.west - dg };
};

export async function build3D(el, ctx) {
  const lib = await google.maps.importLibrary('maps3d');
  if (!lib || !lib.Map3DElement) throw new Error('3D Maps not available');
  const { Map3DElement, Polygon3DElement, Polyline3DElement, Marker3DElement, Marker3DInteractiveElement, Model3DElement } = lib;
  const LM = S.map;
  setSeaLevel(LM.mapType === 'ROADMAP');
  let GA = flat();   // changes with the map type (setType)
  let geo = ctx.geo();
  const home = () => { const [cx, cz] = centre(), E = entrance(); return geo.ll(cx + (E[0] - cx) * 0.15, cz + (E[1] - cz) * 0.15); };
  const ar = areaBox(geo);
  const map = new Map3DElement({
    center: { ...startLL(geo), altitude: GA }, range: geo ? startRange() : 1500, tilt: geo ? START_TILT : 0, heading: geo ? geo.view : 0, mode: LM.mapType,
    // Google keeps the camera itself (not the spot it looks at) inside the bounds, and from far out the camera
    // stands a couple of km back from the site: the box allows for that.
    ...(ar ? { bounds: grow(ar, farRange() * 1.35 * 0.8), maxAltitude: GA + farRange() * 1.4 } : {}),
  });
  // Google's own buttons (compass, full screen) would sit under ours; the page has its own compass, Fit / Top / Rotate.
  // The Google logo and terms stay, as Google requires.
  try { map.defaultUIHidden = true; } catch { /* older API: keep Google's buttons */ }
  // One finger moves the map, as in the 3D view (Google's default on phones asks for two fingers).
  // The map fills the screen and the page never scrolls, so there is nothing for one finger to scroll instead.
  try { map.gestureHandling = (lib.GestureHandling && lib.GestureHandling.GREEDY) || 'GREEDY'; } catch { /* older API: keep Google's default */ }
  el.appendChild(map);
  map.addEventListener('gmp-error', () => ctx.msg('<h3>Google 3D map error</h3>The 3D map could not start on this device. Try another browser, or set <code>"renderer": "2d"</code> in map.json.'));
  map.addEventListener('gmp-click', e => { const p = e.position; CAL && p && ctx.calClick(p.lat, p.lng, p.altitude); });

  let items = [], sel = null, selEl = null, mdl = null, numEl = null, turn = 0, pin = null, useModel = !!Model3DElement, orbitT = null, orbitOn = false, rotH = 0, rotT = 0;
  const add = x => { map.appendChild(x); items.push(x); return x; };
  // for things only shown from far out: put on the map by setDetail (Google leaves the banner's line behind when a
  // marker is added and taken off again straight away)
  const addLater = x => { items.push(x); return x; };
  // The model is anchored at GA + 0.6 m and bent to follow map.json "ground" (see ground.js); labels and the
  // boundary line sit the same 0.6 m above the ground at their own spot.
  const AB = (x, z, h) => ({ ...geo.ll(x, z), altitude: groundAt(x, z) + 0.6 + h });
  const A = (x, z, h) => ({ ...geo.ll(x, z), altitude: h });
  // Seen from far out, Google draws a rougher ground that can stand a few metres above the real one and would
  // swallow parts of the layout; the layout (and its boundary line) is lifted by `lift` metres then — too little
  // to notice from that far — and set back down when zoomed in.
  let lift = 0, bLine = null, glowLine = null;
  const liftFor = r => (r < 900 ? 0 : r < 1800 ? 6 : r < 3000 ? 14 : 24);
  const bPath = () => S.layout.boundary.concat([S.layout.boundary[0]]).map(([x, z]) => ({ ...AB(x, z, 0.55), altitude: AB(x, z, 0.55).altitude + lift }));
  const gPath = () => S.layout.boundary.concat([S.layout.boundary[0]]).map(([x, z]) => A(x, z, 2 + lift));
  const setLift = v => {
    if (v === lift) return;
    lift = v;
    const pos = ORI().position;
    try { if (mdl) mdl.position = pos; if (numEl) numEl.position = pos; if (selEl && sel != null) selEl.position = ORI(selectionOrigin(sel)).position; if (bLine) bLine.path = bPath(); if (glowLine) glowLine.path = gPath(); } catch (e) { console.warn('[map] lift:', e); }
  };
  // Quarter turns for the plot numbers: the map's heading against the layout's north, to the nearest quarter, but
  // only changed once the heading is well past the halfway point (no flipping back and forth near 45°).
  const turnFor = (h, cur) => {
    const th = (((h - geo.north) % 360) + 360) % 360, t = Math.round(th / 90) % 4;
    if (cur < 0) return t;
    const off = Math.abs(((th - cur * 90 + 540) % 360) - 180);
    return off > 55 ? t : cur;
  };
  const turnNumbers = () => {
    if (!numEl) return;
    const t = turnFor(+map.heading || 0, turn);
    if (t === turn) return;
    turn = t;
    try { numEl.src = numbersURL(turn); } catch (e) { console.warn('[map] numbers:', e); }
    if (sel != null) G.select(sel);
  };
  const ORI = (o = origin()) => { return { position: { ...geo.ll(o[0], o[2]), altitude: GA + 0.6 + lift }, orientation: { heading: geo.north, tilt: 0, roll: 0 }, altitudeMode: 'ABSOLUTE' }; };
  const stopOrbit = () => { clearTimeout(orbitT); if (orbitOn) { orbitOn = false; try { map.stopCameraAnimation(); } catch { /* none */ } } };
  const cam = (c, range, tilt, heading) => { stopOrbit(); keep = null; aimLeft = 0; map.flyCameraTo({ endCamera: { center: { ...c, altitude: GA }, range, tilt, heading }, durationMillis: 1300 }); };
  ['pointerdown', 'wheel'].forEach(ev => map.addEventListener(ev, () => orbitOn && stopOrbit(), { passive: true }));
  const setCam = V => { map.center = { ...V.center, altitude: GA }; map.range = V.range; map.tilt = V.tilt; map.heading = V.heading; };
  // close view of a plot, with the plot in the middle of what the panels and the plot card leave free
  const plotView = (n, h) => {
    const p = n?.poly ? n : plot(n); if (!p || !geo) return null;   // a plot number, or a plot (the block)
    const V = { center: { ...geo.ll(p.c[0], p.c[1]), altitude: GA }, range: (isTall() ? 120 : 90) * bigness(p), tilt: 40, heading: h };
    const R = safeRect(), card = document.getElementById('card');
    if (document.body.classList.contains('card-open') && card) {
      if (innerWidth >= 900) R.r = Math.min(R.r, innerWidth - card.offsetWidth - 18);   // card on the right
      else R.b = Math.min(R.b, innerHeight - card.offsetHeight - 6);                      // card at the bottom
    }
    for (let i = 0; i < 4; i++) aim(V, p.c, R);
    return V;
  };

  // Google reports a click on the model at the wrong height (near the top of the model, ~10 m up), though on the
  // right line of sight: in a tilted view that lands one or two plots towards the camera. Follow the line from the
  // camera through the reported point down to the plot surface (ground + 0.6 m anchor + 0.4 m plot top) instead.
  const onSurface = p => {
    const c = map.center, R = 6378137, k = Math.cos(c.lat * DG);
    const t = (+map.tilt || 0) * DG, h = (+map.heading || 0) * DG, r = +map.range || 0;
    const cam = [-r * Math.sin(t) * Math.sin(h), -r * Math.sin(t) * Math.cos(h), (c.altitude || 0) + r * Math.cos(t)];   // east, north, alt
    const pt = [(p.lng - c.lng) * DG * R * k, (p.lat - c.lat) * DG * R, p.altitude || 0];
    const at = s => [cam[0] + (pt[0] - cam[0]) * s, cam[1] + (pt[1] - cam[1]) * s, cam[2] + (pt[2] - cam[2]) * s];
    const ll = q => ({ lat: c.lat + q[1] / R / DG, lng: c.lng + q[0] / (R * k) / DG });
    const surf = q => { const L = ll(q), [x, z] = geo.loc(L.lat, L.lng); return groundAt(x, z) + 1 + lift; };
    if (!(cam[2] - pt[2] > 0.5) || !isFinite(p.altitude)) return geo.loc(p.lat, p.lng);
    let s = 1;
    for (let i = 0; i < 4; i++) s = (cam[2] - surf(at(s))) / (cam[2] - pt[2]);   // ground changes slowly: a few steps settle
    if (!(s > 0 && s < 5)) return geo.loc(p.lat, p.lng);
    const L = ll(at(s));
    return geo.loc(L.lat, L.lng);
  };

  map.addEventListener('gmp-headingchange', () => emit('mapHeading', +map.heading || 0));

  // Zooming out is capped a little beyond the area box (Google would go out to the whole globe, and coming back
  // from there takes ages). The view may wander up to areaRadiusM from the site; past that it eases back once the
  // finger or mouse lets go (never during a drag: holding the map in place mid-drag felt stuck). Away from the
  // site, a "Back to site" button shows (index.js).
  let watchF = 0, ready = false, easing = false, keep = null, keepT = 0;   // keep: the view held while the map type changes
  ['pointerdown', 'wheel'].forEach(ev => map.addEventListener(ev, () => { keep = null; }, { passive: true, capture: true }));
  map.addEventListener('gmp-steadychange', e => {
    if (!e.isSteady) return;
    if (!ready) { ready = true; watch(); return; }
    if (keep) return;
    if (easing) { easing = false; return; }
    pullBack();
  });
  setTimeout(() => { ready = true; }, 6000);
  const maxRange = () => farRange() * 1.35;
  // the ground spot the camera looks at (Google sometimes reports a far view as "range 0, centre lifted up into
  // the air": then the spot is worked out from the height and the tilt)
  const lookAt = () => {
    const c = map.center; if (!c) return null;
    const r = +map.range || 0, up = (+c.altitude || GA) - GA;
    if (!(up > 30 && r < 1)) return { lat: c.lat, lng: c.lng, r, lifted: false };
    const t = Math.min((+map.tilt || 0) * DG, 80 * DG), h = (+map.heading || 0) * DG, d = up * Math.tan(t);
    return { lat: c.lat + (d * Math.cos(h)) / 111320, lng: c.lng + (d * Math.sin(h)) / (111320 * Math.cos(c.lat * DG)), r: up / Math.cos(t), lifted: true };
  };
  const fromSite = L => { const [sx, sz] = centre(), [x, z] = geo.loc(L.lat, L.lng); return { d: Math.hypot(x - sx, z - sz), x, z, sx, sz }; };
  const pullBack = () => {
    if (!geo || !ar || CAL) return;
    const L = lookAt(); if (!L) return;
    const f = fromSite(L), maxR = maxRange();
    if (f.d <= ar.r && L.r <= maxR * 1.02 && !L.lifted) return;
    const k = Math.min(1, ar.r / (f.d || 1)), c = geo.ll(f.sx + (f.x - f.sx) * k, f.sz + (f.z - f.sz) * k);
    easing = true;
    map.flyCameraTo({ endCamera: { center: { ...c, altitude: GA }, range: Math.min(L.r, maxR), tilt: +map.tilt || 0, heading: +map.heading || 0 }, durationMillis: 700 });
  };
  let arrows = [], wave = 0, wayRange = 0;   // Directions; wayRange: how far out its view stands (0 = off)
  const watch = () => {
    if (watchF || !geo) return;
    watchF = requestAnimationFrame(() => {
      watchF = 0;
      if (keep) {
        const c = map.center;
        if (!c || Math.abs(c.lat - keep.center.lat) > 2e-4 || Math.abs(c.lng - keep.center.lng) > 2e-4 || Math.abs((+map.range || 0) - keep.range) > 30 || Math.abs((+c.altitude || 0) - GA) > 20) setCam(keep);   // (Google may also drop it hundreds of metres below the ground)
      }
      if (!ready) { ptr && ptr.update(); return; }   // still settling on the opening view: leave Google's numbers alone
      const L = lookAt(); if (!L) return;
      const maxR = maxRange();
      if (!L.lifted && L.r > maxR) map.range = maxR;   // a wall when zooming out
      const rr = Math.min(L.r, maxR), { d } = fromSite(L);
      const away = !(rr < wayRange * 1.15) && (rr > DETAIL_R || d > Math.max(siteSpan() * 1.6, rr * 0.45));   // (no name banner over the arrows)
      emit('mapAway', away);
      setDetail(rr < DETAIL_R, away);
      if (useModel) { setLift(liftFor(rr)); turnNumbers(); }
      moveBanner();
      ptr && ptr.update();
    });
  };
  ['gmp-rangechange', 'gmp-centerchange', 'gmp-tiltchange', 'gmp-headingchange'].forEach(ev => map.addEventListener(ev, watch));
  addEventListener('resize', watch);
  on('mapMode', watch);

  // where the name banner stands: just beyond the side of the layout that is furthest from the camera
  let nameMk = null, nameH = null;
  const BANNER_UP = 140;   // metres above the ground
  const bannerAt = hd => {
    const [cx, cz] = centre(), h = hd * DG, fx = Math.sin(h), fz = -Math.cos(h);   // looking direction in layout x / z
    let far = 0;
    S.layout.boundary.forEach(([x, z]) => { far = Math.max(far, (x - cx) * fx + (z - cz) * fz); });
    nameH = hd;
    return A(cx + fx * far, cz + fz * far, BANNER_UP);
  };
  const moveBanner = () => {
    const hd = +map.heading || 0;
    if (nameMk && nameH != null && Math.abs(((hd - nameH + 540) % 360) - 180) > 20) nameMk.position = bannerAt(hd);
  };

  // zoomed out (or wandered off): the site's name banner; zoomed in: the park / temple / road … labels
  let detail = [], farOnly = [], detailOn = null, farOn = null;
  const show = (list, v) => list.forEach(m => (v ? m.isConnected || map.appendChild(m) : m.remove()));
  const setDetail = (near, far) => {
    if (near !== detailOn) { detailOn = near; show(detail, near); }
    if (far !== farOn) { farOn = far; show(farOnly, far); }
  };

  // Where a spot lands on the screen, from the camera numbers (Google gives no projection for the 3D map).
  // the map element's size (on phones it stops at the footer bar, so it is shorter than the window)
  const vw = () => map.clientWidth || innerWidth, vh = () => map.clientHeight || innerHeight;
  const FOV = 35 * DG;   // Google's vertical field of view (checked against the drawn boundary)
  const camNow = () => ({ center: map.center, tilt: map.tilt, heading: map.heading, range: map.range });
  const project = (x, z, V = camNow()) => {
    const c = V.center; if (!c) return null;
    const R = 6378137, k = Math.cos(c.lat * DG), t = (+V.tilt || 0) * DG, h = (+V.heading || 0) * DG, r = +V.range || 0;
    const up0 = (+c.altitude || GA) - GA;
    const cam = [-r * Math.sin(t) * Math.sin(h), -r * Math.sin(t) * Math.cos(h), up0 + r * Math.cos(t)];
    const L = geo.ll(x, z), d = [(L.lng - c.lng) * DG * R * k - cam[0], (L.lat - c.lat) * DG * R - cam[1], -cam[2]];
    const f = [Math.sin(t) * Math.sin(h), Math.sin(t) * Math.cos(h), -Math.cos(t)];
    const rt = [Math.cos(h), -Math.sin(h), 0];
    const u = [rt[1] * f[2] - rt[2] * f[1], rt[2] * f[0] - rt[0] * f[2], rt[0] * f[1] - rt[1] * f[0]];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const zf = dot(d, f), F = vh() / 2 / Math.tan(FOV / 2), zz = Math.abs(zf) || 1e-6;
    return { x: vw() / 2 + (dot(d, rt) / zz) * F, y: vh() / 2 - (dot(d, u) / zz) * F, behind: zf <= 0 };
  };
  const ptr = geo && !CAL ? makePointers({
    id: 'lmkMap', changed: () => watch(),
    // the landmarks, and the site itself (its pointer shows while the site is off screen; a tap goes back to it)
    marks: [...(S.landmarks || []), { text: S.project.name || 'Site', short: '◎ ' + (S.project.name || 'Site'), cls: 'site', x: centre()[0], z: centre()[1], onTap: () => G.home() }],
    near: () => (+map.range || 0) < startRange() * 0.6,
    project: it => project(it.x, it.z),
    // a landmark counts as seen only inside the free area, as in the 3D view: a label under the buttons, the footer or
    // the side panel gets its arrow too. (Desktop: down to the map buttons; the contact buttons on the right are a
    // narrow column, not a whole band.)
    // A label is drawn centred on its point, so one whose point is just right of the side panel is half hidden by it:
    // its arrow shows until the point is clear of the panel by half a label.
    onScreen: R => {
      const mb = document.getElementById('mapbar')?.getBoundingClientRect();
      if (!(innerWidth >= 900 && mb?.height)) return R;
      const tr = document.getElementById('tr')?.getBoundingClientRect();   // a label stands ~25 px above its point: one behind the legend is not seen either
      return { ...R, t: Math.max(R.t, (tr?.bottom || 0) + 36), l: R.l > 100 ? R.l + 140 : R.l, b: Math.max(R.b, mb.top - 8) };
    },
  }) : null;
  // the opening camera, nudged so the site sits in the middle of the part of the screen not under the panels
  // Slide camera V sideways (same height, angle and zoom) so the site's centre lands at the middle of the free area.
  // Returns the pixel error left before the slide.
  const aim = (V, [cx, cz] = centre(), R = safeRect()) => {
    const tx = (R.l + R.r) / 2, ty = (R.t + R.b) / 2;
    const p = project(cx, cz, V); if (!p || p.behind) return 0;
    const t = (+V.tilt || 0) * DG, h = (+V.heading || 0) * DG;
    const m = (+V.range || ((+V.center.altitude || GA) - GA) / Math.max(0.2, Math.cos(t))) / (vh() / 2 / Math.tan(FOV / 2));
    const rgt = -(tx - p.x) * m, fwd = ((ty - p.y) * m) / Math.max(0.3, Math.cos(t));
    const e = rgt * Math.cos(h) + fwd * Math.sin(h), n = -rgt * Math.sin(h) + fwd * Math.cos(h), c = V.center;
    V.center = { lat: c.lat + n / 111320, lng: c.lng + e / (111320 * Math.cos(c.lat * DG)), altitude: c.altitude ?? GA };
    return Math.hypot(tx - p.x, ty - p.y);
  };
  // On phones the opening view looks a little to the side of the site, towards the balloons, so both are on the narrow screen.
  const startSpot = () => {
    const c = centre(), B = isTall() ? (S.layout.landmarkModels || []).filter(b => b.t === 'balloon') : [];
    if (!B.length) return c;
    const mid = k => B.reduce((s, b) => s + b.c[k], 0) / B.length;
    return [0, 1].map(k => c[k] + (mid(k) - c[k]) * 0.34);
  };
  const startCam = () => {
    const [cx, cz] = startSpot(), V = { center: { ...geo.ll(cx, cz), altitude: GA }, range: startRange(), tilt: START_TILT, heading: geo.view };
    for (let i = 0; i < 4; i++) aim(V, [cx, cz]);
    return V;
  };
  // Google shifts the opening camera a little on its own; once the map has settled, slide it back onto the site.
  let aimLeft = geo && !CAL ? 3 : 0;
  map.addEventListener('gmp-steadychange', e => {
    if (!e.isSteady || !aimLeft) return;
    aimLeft--;
    if (sel != null) {   // opened on a plot (a shared link): onto that plot, clear of its card
      const P = plotView(sel, geo.view), c = map.center;
      if (P && c && Math.hypot((P.center.lat - c.lat) * 111320, (P.center.lng - c.lng) * 111320 * Math.cos(c.lat * DG)) > 2) setCam(P); else aimLeft = 0;
      return;
    }
    const V = camNow(), err = aim(V, startSpot());
    if (err > 12) map.center = V.center; else aimLeft = 0;
  });
  if (import.meta.env.DEV) window.__mapDbg = { project, S, map };   // for checking the arrows by hand

  const G = {
    kind: '3d',
    /** arrows on the roads from the main road to the entrances, lighting up one after the other */
    directions(v) {
      clearInterval(wave);
      arrows.forEach(a => a.remove()); arrows = []; wayRange = 0;
      if (!v || !geo) return;
      const LIT = '#ffffff', DIM = '#1a73e8';
      const way = routeArrows(16, 4);
      arrows = way.map(r => new Polygon3DElement({ path: chevronAt(r, 1.7).map(([x, z]) => A(x, z, 1.5)), altitudeMode: 'RELATIVE_TO_GROUND', fillColor: DIM, strokeColor: '#ffffff', strokeWidth: 2, drawsOccludedSegments: true }));
      arrows.forEach(a => map.appendChild(a));
      let k = 0;
      wave = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : setInterval(() => {
        if (!S.mapOn || document.hidden) return;
        k = (k + 1) % 6;
        arrows.forEach((a, i) => { const lit = way[i].i % 6 === k; if (lit !== !!a.lit) { a.lit = lit; a.fillColor = lit ? LIT : DIM; a.strokeColor = lit ? DIM : '#ffffff'; } });
      }, 220);
      // both ways, as large as fits between the panels and buttons
      const P = routes().flat(), mid = [0, 1].map(k => (Math.min(...P.map(p => p[k])) + Math.max(...P.map(p => p[k]))) / 2), R = safeRect();
      const box = id => { const b = document.getElementById(id)?.getBoundingClientRect(); return b?.width ? b : null; }, act = box('actions'), bar = box('mapbar');
      if (!isTall() && act && bar) { R.r = Math.min(R.r, act.left - 14); R.b = bar.top - 14; }   // wide screens: beside the contact buttons, not above them
      const V = { center: { ...geo.ll(...mid), altitude: GA }, range: 700, tilt: 35, heading: isTall() ? geo.view : geo.north };
      for (let i = 0; i < 8; i++) {
        const Q = P.map(p => project(...p, V)), x = Q.map(q => q.x), y = Q.map(q => q.y), x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y);
        V.range *= Math.min(1.5, Math.max(0.6, 1.08 * Math.max((x1 - x0) / (R.r - R.l), (y1 - y0) / (R.b - R.t))));
        const m = project(...mid, V), ox = m.x - (x0 + x1) / 2, oy = m.y - (y0 + y1) / 2;   // the ways' middle on the screen, not on the ground
        aim(V, mid, { l: R.l + ox, r: R.r + ox, t: R.t + oy, b: R.b + oy });
      }
      V.range = Math.min(V.range, maxRange());
      wayRange = V.range;
      cam(V.center, V.range, V.tilt, V.heading);
    },
    heading: () => +map.heading || 0,
    project: (x, z) => project(x, z),
    northUp() { stopOrbit(); map.flyCameraTo({ endCamera: { center: map.center, range: map.range, tilt: map.tilt, heading: 0 }, durationMillis: 700 }); },
    draw() {
      geo = ctx.geo();
      items.forEach(x => { try { x.remove(); } catch { /* gone */ } });
      items = []; mdl = null; numEl = null; selEl && selEl.remove(); selEl = null;
      if (!geo) return;
      if (useModel) {
        try {
          const M = (!CAL && lib.Model3DInteractiveElement) || Model3DElement;
          mdl = add(new M({ src: modelURL(), ...ORI() }));
          const onTap = e => {
            const p = e && e.position; if (!p) return;
            const [x, z] = onSurface(p);
            const hit = S.layout.plots.find(q => inPoly(x, z, q.poly));
            if (hit) return ctx.onPlot(hit.n, true);
            const cu = (S.layout.commonUse || []).find(c => inPoly(x, z, c.poly));
            cu && ctx.onCommon(cu.id);
          };
          if (!CAL) mdl.addEventListener('gmp-click', onTap);
          // the plot numbers, turned to read upright for the way the map faces (a tap on a number picks its plot)
          turn = turnFor(+map.heading || geo.view, -1);
          const nu = numbersURL(turn);
          if (nu) { numEl = add(new M({ src: nu, ...ORI() })); if (!CAL) numEl.addEventListener('gmp-click', onTap); }
        } catch (e) { useModel = false; mdl = null; console.warn('[map] 3D model:', e); }
      }
      // the balloons of the festival ground and the welcome arch, as in the 3D view
      if (useModel && !CAL) {
        try {
          (S.layout.landmarkModels || []).filter(b => b.t === 'balloon').forEach(b => add(new Model3DElement({ src: balloonURL(b), position: A(b.c[0], b.c[1], b.y), altitudeMode: 'RELATIVE_TO_GROUND', orientation: { heading: geo.north, tilt: 0, roll: 0 } })));
          const G1 = S.layout.gateArch;
          G1 && add(new Model3DElement({ src: gateArchURL(), position: A(G1.at[0], G1.at[1], 0), altitudeMode: 'RELATIVE_TO_GROUND', orientation: { heading: geo.north, tilt: 0, roll: 0 } }));
        } catch (e) { console.warn('[map] balloons, arch:', e); }
      }
      if (!useModel) {
        S.layout.plots.forEach(p => add(new Polygon3DElement({ path: p.poly.map(([x, z]) => A(x, z, 0.8)), altitudeMode: 'RELATIVE_TO_GROUND', extruded: true, fillColor: plotColor(p) + (statusOf(p.n) === 'sold' && soldOpacity() < 1 ? Math.round(soldOpacity() * 255).toString(16).padStart(2, '0') : 'e6'), strokeColor: '#ffffff', strokeWidth: 1.5, drawsOccludedSegments: true })));
      }
      // The road map draws Google's own grey building blocks, which would stand on top of the plots: cleared inside the site.
      if (atSeaLevel() && lib.FlattenerElement) {
        try { add(new lib.FlattenerElement({ path: S.layout.boundary.concat([S.layout.boundary[0]]).map(([x, z]) => A(x, z, 0)) })); } catch (e) { console.warn('[map] flattener:', e); }
      }
      const b = S.layout.boundary.concat([S.layout.boundary[0]]);
      bLine = add(new Polyline3DElement({ path: useModel ? bPath() : b.map(([x, z]) => A(x, z, 1.2)), altitudeMode: useModel ? 'ABSOLUTE' : 'RELATIVE_TO_GROUND', strokeColor: '#f5c518', strokeWidth: 6, outerColor: '#3a2c00', outerWidth: 0.3, drawsOccludedSegments: true }));
      detail = []; farOnly = []; detailOn = null;
      labelList(!useModel).filter(l => !(useModel && l.road)).forEach(l => {
        const ia = (l.plot || l.cu) && !CAL;
        const m = add(new (ia ? Marker3DInteractiveElement : Marker3DElement)({ position: useModel ? AB(l.x, l.z, l.y || (l.cu ? 11 : 8)) : A(l.x, l.z, l.y || (l.plot ? 6 : 7)), altitudeMode: useModel ? 'ABSOLUTE' : 'RELATIVE_TO_GROUND', drawsWhenOccluded: true }));
        const tp = document.createElement('template');
        tp.innerHTML = svgLabel(l.t, l.o).s;
        m.appendChild(tp);
        ia && m.addEventListener('gmp-click', () => (l.plot ? ctx.onPlot(l.plot, false) : ctx.onCommon(l.cu)));
        CAL || detail.push(m);
      });
      if (!CAL) {
        // the site's name on a banner floating above the far edge of the layout, on a thin line down to it,
        // so it never covers the plots (seen from far out)
        // (a tap on it goes back to the opening view)
        nameMk = addLater(new (Marker3DInteractiveElement || Marker3DElement)({ position: bannerAt(+map.heading || geo.view), altitudeMode: 'RELATIVE_TO_GROUND', extruded: true, drawsWhenOccluded: true }));
        Marker3DInteractiveElement && nameMk.addEventListener('gmp-click', () => G.home());
        const tp = document.createElement('template');
        tp.innerHTML = banner(S.project);
        nameMk.appendChild(tp);
        farOnly.push(nameMk);
        // a wide soft glow along the boundary, so the layout stands out from far out
        farOnly.push(glowLine = addLater(new Polyline3DElement({ path: gPath(), altitudeMode: 'RELATIVE_TO_GROUND', strokeColor: 'rgba(255, 214, 40, 0.45)', strokeWidth: isTall() ? 9 : 14, drawsOccludedSegments: true })));
        // villages, highway, railway around the site, with their distance (as in the 3D view)
        (S.landmarks || []).forEach(l => {
          const road = /\broad\b/.test(l.cls), vil = /village/.test(l.cls), major = /\bmajor\b/.test(l.cls), col = /\bcollege\b/.test(l.cls);
          const m = add(new Marker3DElement({ position: A(l.x, l.z, 25), altitudeMode: 'RELATIVE_TO_GROUND', drawsWhenOccluded: true }));
          const t2 = document.createElement('template');
          t2.innerHTML = svgLabel(l.text, major ? { bg: col ? '#5b3fb5' : '#1a5fb4', fg: '#ffffff', fs: 14, op: 0.95 } : road ? { bg: '#14161a', fg: '#ffffff', fs: 13, op: 0.9 } : { fs: vil ? 14 : 12, op: 0.92 }).s;
          m.appendChild(t2);
        });
        detailOn = farOn = null;
        setDetail((+map.range || 0) < DETAIL_R, (+map.range || 0) >= DETAIL_R);
      }
      G.select(sel);
    },
    recolor() { if (useModel) { if (mdl) try { mdl.src = modelURL(); } catch (e) { console.warn(e); } } else G.draw(); },
    select(n) {
      sel = n;
      const u = n != null && geo && useModel ? selectionURL(n, turn) : null;
      if (!u) { selEl && selEl.remove(); selEl = null; return; }
      // anchored at the plot itself (Google only loads a model while its anchor is on screen)
      selEl && selEl.remove();
      selEl = new Model3DElement({ src: u, ...ORI(selectionOrigin(n)) }); map.appendChild(selEl);
    },
    flyPlot(n) { const V = plotView(n, +map.heading || geo.view); V && cam(V.center, V.range, V.tilt, V.heading); },
    jumpPlot(n) { const V = plotView(n, geo ? geo.view : 0); V && setCam(V); },
    /** straight back to the opening view, with no flight (used when switching between 3D View and Map View) */
    reset() { if (geo) { stopOrbit(); try { map.stopCameraAnimation(); } catch { /* none */ } setCam(startCam()); } },
    home() { if (geo) { const V = startCam(); cam(V.center, V.range, V.tilt, V.heading); } },
    top() { if (geo) { const V = { center: { ...home(), altitude: GA }, range: siteSpan() * (isTall() ? 3.6 : 2.6) * fitFree(vw(), vh()), tilt: 0, heading: geo.north }; for (let i = 0; i < 3; i++) aim(V); cam(V.center, V.range, 0, geo.north); } },
    orbit() {
      if (!geo) return;
      if (orbitOn) return stopOrbit();
      const [cx, cz] = centre(), c = { ...geo.ll(cx, cz), altitude: GA }, r = homeRange(), h = map.heading || geo.view;
      cam(geo.ll(cx, cz), r, 60, h);
      orbitOn = true;
      orbitT = setTimeout(() => { orbitOn && map.flyCameraAround({ camera: { center: c, range: r, tilt: 60, heading: h }, durationMillis: 60000, repeatCount: 50 }); }, 1450);
    },
    stopOrbit,
    rotate(d) {
      stopOrbit();
      const now = Date.now(), h0 = now - rotT < 650 ? rotH : map.heading || 0;
      rotH = (h0 + d + 360) % 360; rotT = now;
      map.flyCameraTo({ endCamera: { center: map.center, range: map.range, tilt: map.tilt, heading: rotH }, durationMillis: 550 });
    },
    goTo(lat, lng) { cam({ lat, lng }, 800, 0, 0); },
    /** another map type, same view: the ground height changes with it, so everything is placed again */
    setType(t) {
      stopOrbit();
      const L = geo && lookAt(), V = L && { center: { lat: L.lat, lng: L.lng }, range: Math.min(L.r, maxRange()), tilt: +map.tilt || 0, heading: +map.heading || 0 };
      setSeaLevel(t === 'ROADMAP');
      GA = flat();
      map.mode = t;
      if (ar) map.maxAltitude = GA + farRange() * 1.4;
      G.draw();
      if (!V) return;
      // Google moves the camera on its own while it loads the other map: hold it in place until that settles
      keep = V; easing = false;
      setCam(V);
      clearTimeout(keepT);
      keepT = setTimeout(() => { keep = null; }, 5000);
    },
    pin(lat, lng) { pin && pin.remove(); pin = new Marker3DElement({ position: { lat, lng, altitude: 2 }, altitudeMode: 'RELATIVE_TO_GROUND' }); map.appendChild(pin); },
    element: map,
  };
  return G;
}
