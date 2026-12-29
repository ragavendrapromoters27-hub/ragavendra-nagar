// npm run layout: review/plot-sheet-confirmed.csv (the client's figures) + the outlines traced from review/plan.pdf
// -> public/data/layout.json and public/data/plot-status.json (status only when that file does not exist yet).
// The signed DTCP plan is NOT a source here (SPEC.md, "Data source rule").
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildings, grounds, treeLines, plotHouses, canal, ebLine, trees, scrub, px } from './buildings.mjs';
import { landmarkModels, landmarkNames } from './landmarks.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const F = 0.3048, O = [126, 29];                                  // feet -> metres; origin = middle of the site
const r2 = v => Math.round(v * 100) / 100;
const m = ([x, y]) => [r2((x - O[0]) * F), r2(-(y - O[1]) * F)];   // plan feet (x east, y north) -> layout metres (z south)

// Outlines in plan feet, origin = north-west corner of plot 1. Side order: west, north, east, (splay,) south.
const DRAWN = {
  1: [[-4, -50], [0, 0], [31.25, 0], [31.25, -50]], 2: [[31.25, -50], [31.25, 0], [61.25, 0], [61.25, -50]],
  3: [[61.25, -50], [61.25, 0], [91.25, 0], [91.25, -50]], 4: [[91.25, -50], [91.25, 0], [129.25, 0], [129.25, -50]],
  5: [[129.25, -50], [129.25, 0], [167.25, 0], [167.25, -50]], 6: [[167.25, -50], [167.25, 0], [215.5, 0], [215.5, -50]],
  7: [[215.5, -50], [215.5, 0], [252.25, 0], [248.25, -50]], 8: [[216.25, 23], [216.25, 56], [257.13, 56], [254.26, 23]],
  9: [[216.25, 56], [216.25, 86], [259.75, 86], [257.13, 56]], 10: [[134.25, 56], [134.25, 86], [186.25, 86], [186.25, 56]],
  11: [[134.25, 23], [134.25, 56], [186.25, 56], [186.25, 28], [181.25, 23]], 12: [[104.25, 23], [104.25, 86], [134.25, 86], [134.25, 23]],
  13: [[74.25, 23], [74.25, 86], [104.25, 86], [104.25, 23]], 14: [[44.25, 23], [44.25, 86], [74.25, 86], [74.25, 23]],
  15: [[1.5, 23], [5, 108.68], [44.25, 107], [44.25, 23]],
};
// The client's sides laid on the outline (same side order as above; null = the corner cut, which the sheet does not list).
const EDGES = {
  1: [50, 31.25, 50, 35.25], 2: [50, 30, 50, 30], 3: [50, 30, 50, 30], 4: [50, 38, 50, 38], 5: [50, 38, 50, 38], 6: [50, 48.25, 50, 48.25],
  7: [51.25, 36.25, 53.5, 30.75], 8: [33, 41.25, 32.75, 38.5], 9: [30.25, 43.5, 30.75, 41.25], 10: [30, 52, 30, 52], 11: [33, 52, 30, null, 47],
  12: [63, 30, 63, 30], 13: [63, 30, 63, 30], 14: [63, 30, 63, 30], 15: [85.75, 39.25, 84, 42.75],
};
const SIDE = { West: 0, North: 1, East: 2 };                       // South = last side
// Corrections from the client's PDF (December 2026) over the confirmed sheet: sides from the sale deed (7) and the plan (8),
// in the sheet's order; the areas stay as in the sheet. Plot 8 counts as West facing.
const FIX = { 7: { dims: '36.25/53.50/30.75/51.25' }, 8: { dims: '41.25/32.75/38.50/33', facing: 'West & South' } };

const rows = fs.readFileSync(root + 'review/plot-sheet-confirmed.csv', 'utf8').trim().split(/\r?\n/).slice(1)
  .map(l => [...l.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)].map(x => x[2] ?? x[1]));
const ftIn = t => { const [a, b] = t.split('.'); return b?.length === 1 ? +a + +b / 12 : +t; };   // 31.3 = 31 ft 3 in; 39.25 = decimal feet
const txt = v => String(+v.toFixed(2)), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const area = P => Math.abs(P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const centroid = P => { let a = 0, x = 0, y = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length], c = p[0] * q[1] - q[0] * p[1]; a += c; x += (p[0] + q[0]) * c; y += (p[1] + q[1]) * c; }); return [x / (3 * a), y / (3 * a)]; };

const P0 = (x, y) => m([x, y]);
const status = {}, plots = rows.map(([n, dims, sqft, cent, facing, corner, road, st]) => {
  n = +n;
  dims = FIX[n]?.dims || dims; facing = FIX[n]?.facing || facing;
  const D = DRAWN[n], face = facing.split(' & '), k = f => SIDE[f] ?? D.length - 1;
  const list = dims.split('/').map(ftIn), E = EDGES[n];
  // every figure in the sheet must sit on the outline
  const a = [...list].sort((x, y) => x - y), b = E.filter(Boolean).sort((x, y) => x - y);
  if (a.length !== b.length || a.some((v, i) => Math.abs(v - b[i]) > 0.02)) throw new Error(`plot ${n}: sheet sides ${dims} do not match EDGES ${E}`);
  if (st !== 'Available') status[n] = st.toLowerCase();
  // the road the main side faces
  const ns = face[0] === 'East' || face[0] === 'West';
  return {
    n, poly: D.map(m), area: r2(area(D) * F * F), c: m(centroid(D)),
    facing: face, front: face.map(f => r2(dist(D[k(f)], D[(k(f) + 1) % D.length]) * F)),
    road: ns ? 'r30' : 'r23', roadFt: ns ? 30 : 24, corner: corner === 'YES',
    areaSqft: +sqft.replace(/,/g, ''), areaCent: +cent,
    sheetLabels: list.map(txt), planSides: E, sheetEdgeLabels: E.map(v => (v ? txt(v) : null)),
  };
}).sort((a, b) => a.n - b.n);
if (plots.length !== 15) throw new Error('expected 15 plots, got ' + plots.length);

// Plots 10 to 15 are sold as one bulk block (client's poster, December 2026): one plot, numbered 10, with its sites in `members`
// and the six separate plots in `parts` (the site's top menu switches between the two).
// Its sides are the outer sides of the six plots on the sheet: west 85.75 (15), north 39.25 (15), the step 84 - 63 = 21,
// north 30 + 30 + 30 + 52 = 142 (14, 13, 12, 10), east 58 (30 of 10 + 28 of 11 up to the 5 x 5 ft corner cut),
// south 42.75 + 30 + 30 + 30 + 47 = 179.75, given as 180 on the poster.
{
  const D = [[1.5, 23], [5, 108.68], [44.25, 107], [44.25, 86], [186.25, 86], [186.25, 28], [181.25, 23]];
  const parts = plots.filter(p => p.n >= 10), sum = parts.reduce((s, p) => s + p.areaSqft, 0), a = r2(area(D) * F * F);
  if (Math.abs(sum - 12102) > 1) throw new Error('bulk block: the sheet areas add up to ' + sum);
  if (Math.abs(a - parts.reduce((s, p) => s + p.area, 0)) > 0.1) throw new Error('bulk block: the outline does not match its plots');
  const labels = ['85.75', '39.25', '21', '142', '58', null, '180'];
  plots.splice(plots.findIndex(p => p.n === 10), 6, {
    n: 10, members: parts.map(p => p.n), parts, poly: D.map(m), area: a, c: P0(44.25 + 48, 54.5),
    facing: ['South', 'East'], front: [r2(179.75 * F), r2(58 * F)], road: 'r23', roadFt: 24, corner: true,
    areaSqft: 12102, areaCent: 27.79, sheetLabels: labels.filter(Boolean), planSides: labels.map(v => (v ? +v : null)), sheetEdgeLabels: labels,
    bulk: {
      title: 'DTCP Block of 6 Plots', sites: 'Sites 10 to 15',
      rows: [['South frontage', '180 ft · 24 ft Road'], ['East frontage', '58 ft · 30 ft Road'],
        ['West side', '85.75 ft'], ['North side', '39.25 + 142 ft'],
        ['Entrances', '2 (East & South)'], ['Ideal for', 'Gated layout / Apartments / Villas']],
    },
  });
}

const P = (x, y) => m([x, y]);
const cam = (label, target, off, ty = 0) => { const t = m(target); return { label, pos: [r2(t[0] + off[0]), off[1], r2(t[1] + off[2])], target: [t[0], ty, t[1]] }; };
const layout = {
  units: 'm',
  source: 'Outlines from the site plan supplied by the promoter; plot figures from the promoter\'s confirmed plot sheet.',
  worldRadius: 300,
  boundary: [[-4, -50], [0, 0], [1.5, 23], [5, 108.68], [44.25, 107], [44.25, 86], [186.25, 86], [216.25, 86], [259.75, 86], [254.26, 23], [252.25, 0], [248.25, -50]].map(m),
  entrance: P(0.75, 11.5), entranceWidth: r2(23 * F), entranceDir: [1, 0],
  plots,
  roads: [
    // shown as 24 ft on the client's instruction; drawn 23 ft wide, as on the plan
    { id: 'r23', name: '24 ft Road', w: r2(23 * F), wft: 24, pts: [P(0.75, 11.5), P(253.2, 11.5)] },
    { id: 'r30', name: '30 ft Road', w: r2(30 * F), wft: 30, pts: [P(201.25, 86), P(201.25, 23)] },
  ],
  northEntrance: P(201.25, 86),
  // closes the east end of the 24 ft road, towards the convention centre (client, December 2026); just inside the boundary
  fences: [{ pts: [P(253.3, 22.6), P(251.4, 0.4)], h: 1.8 }],
  extRoads: [],
  // streets right around the site that OpenStreetMap does not have, read off the drone photos (layout metres, indicative)
  localRoads: [
    { k: 'residential', w: 6.5, pts: [[-38.2, 5.3], [-65, 5.3]] },
    { k: 'residential', w: 9.1, pts: [[-62, 57.5], [-65, 26], [-65, 5.3], px(500, 520)] },   // 30 ft road from the Western Bypass
    { k: 'residential', w: 6.5, pts: [px(500, 520), px(498, 375), px(496, 245)] },
    // roads A, B (west, to the playground) and C (east, to NH 83) from the client's PDF
    { k: 'residential', w: 5.5, pts: [px(500, 520), [-129, -35]] },
    { k: 'residential', w: 6.5, pts: [[-65, 5.3], [-129, 5.3]] },   // B: straight across from the entrance road
    { k: 'residential', w: 5, pts: [px(1170, 100), [176, -180.6], [294, -181]] },
    { k: 'residential', w: 8, pts: [[22.92, -17.4], [22.92, -88], px(758, 100)] },
    { k: 'residential', w: 5.5, pts: [px(498, 375), px(763, 368)] },
    { k: 'residential', w: 5, pts: [px(763, 389), px(950, 387)] },
    { k: 'residential', w: 5, pts: [px(500, 520), px(630, 514), px(630, 370)] },
    { k: 'residential', w: 4, pts: [px(630, 514), px(629, 560)] },
    { k: 'residential', w: 5, pts: [px(763, 511), px(954, 510)] },
    { k: 'residential', w: 5, pts: [px(496, 246), px(760, 244)] },
    { k: 'residential', w: 5, pts: [px(758, 106), px(1170, 100)] },
    { k: 'residential', w: 5, pts: [px(640, 2), px(1170, -16)] },
    { k: 'residential', w: 5, pts: [px(860, 104), px(857, -85)] },
  ],
  // roads OpenStreetMap has without a name or as a minor road: `at` = a point on the road (layout metres)
  // label: false = drawn as a main road, but no name over it in the views (client, December 2026)
  mainRoads: [{ at: [14, 70.7], name: 'Pollachi Western Bypass – NH', dist: '70 m', k: 'primary', w: 9, label: false }],
  buildings, grounds, treeLines, canal, ebLine, trees, scrub,
  // Directions (layout metres): from the NH 83 junction along the Western Bypass and the 30 ft road to the west entrance,
  // and from NH 83 further north along road C and the 30 ft road to the north entrance (client, December 2026)
  directions: [[[205, 73.5], [196.4, 77.2], [93.7, 82.9], [14, 70.7], [-62, 57.2], [-65, 26], [-65, 5.3], [-37, 5.3]],
    [[292, -181], [176, -180.6], px(1170, 100), px(758, 106), [22.92, -88], [22.92, -14]]],
  commonUse: [],
  surroundings: [{ label: 'PAP Canal', p: px(800, 723), wide: true }, { label: 'Sakthi Convention Centre', p: px(1080, 446), wide: true },
    // read off the promoter's marked drone photo (tools/buildings.mjs; indicative). wide: also shown in the wide views
    { label: 'Turf', p: px(890, 478), wide: true }, { label: 'Park', p: px(425, 250), wide: true },
    { label: 'Subhash College Playground', p: px(215, 540), wide: true },
    { label: '30 ft Road', p: [-64.6, -22], wide: true, road: true }, ...landmarkNames],
  landmarkModels,
  // the welcome arch over the 30 ft road, just after the PAP Canal bridge when coming from the bypass, away from the plots;
  // dir: the way in (client, December 2026)
  gateArch: { at: [-64.8, 27.5], dir: [-0.095, -0.995], w: 9.1 },
  cameras: {
    // opening view: the site low and left of centre, with the convention centre and the highway in view (layout metres)
    aerial: { label: 'Aerial 3D', pos: [-40.8, 166.9, 102.2], target: [53.8, 0, -52.1],
      landscape: { pos: [-71, 189, 143.6], target: [25, 0, -12] } },   // wide screens: the site clear of the bottom buttons
    directions: { label: 'Directions', pos: [-90, 290, -50], target: [95, 0, -50],   // phones: looking east, both ways in view
      landscape: { pos: [85, 330, 240], target: [85, 0, -45] } },
    top: cam('Top plan', [126, 27], [0, 114, 0.1]),
    available: cam('DTCP Block of 6 Plots', [92, 55], [-8, 52, 50]),
    entrance: cam('Entrance', [60, 14], [-42, 13, 3], 1),
    north: cam('From north', [126, 29], [0, 76, -62]),
    side: cam('From east', [126, 29], [82, 42, 0]),
    wide: cam('Neighbourhood', [126, 29], [-190, 210, 300]),
  },
};
// a traced building must never stand on the site itself
const inside = ([x, z], Q) => Q.reduce((s, [xi, zi], i) => { const [xj, zj] = Q[(i + Q.length - 1) % Q.length]; return (zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi ? !s : s; }, false);
buildings.forEach(b => [-0.5, 0, 0.5].forEach(i => [-0.5, 0, 0.5].forEach(j => { if (layout.plots.some(p => inside([b.c[0] + i * b.s[0], b.c[1] + j * b.s[1]], p.poly))) throw new Error('building on a plot: ' + JSON.stringify(b)); })));
// the houses on the plots: the largest upright rectangle of the plot, 0.8 m in from its sides, 1.5 m from front and back
layout.plotHouses = Object.entries(plotHouses).map(([n, [wall, roof, door]]) => {
  const Q = layout.plots.find(p => p.n === +n).poly, mid = i => Q.map(p => p[i]).sort((a, b) => a - b).slice(1, 3);
  const [x0, x1] = mid(0), [z0, z1] = mid(1), W = door === 'W', w = x1 - x0 - (W ? 3 : 1.6), d = z1 - z0 - (W ? 1.6 : 3);
  return { plot: +n, t: 'house', c: [r2((x0 + x1) / 2), r2((z0 + z1) / 2)], s: (W ? [d, w] : [w, d]).map(r2), a: W ? -90 : 180, h: 6.4, wall, roof };
});
const json = JSON.stringify(layout, null, 1).replace(/\[\s+([^[\]{}]+?)\s+\]/g, (_, s) => '[' + s.replace(/\s*\n\s*/g, ' ') + ']');
fs.writeFileSync(root + 'public/data/layout.json', json + '\n');
const sf = root + 'public/data/plot-status.json';
if (!fs.existsSync(sf)) fs.writeFileSync(sf, JSON.stringify({ _help: 'plot number: available, booked or sold. A plot that is not listed is available.', ...status }, null, 2) + '\n');
console.log(`layout.json: ${plots.length} plots; sold: ${Object.keys(status).join(', ')}`);
