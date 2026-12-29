// 2D satellite map (fallback when 3D Maps is not available): plot polygons in their colours.
import { S, plot, statusOf, emit } from '../state.js';
import { plotColor } from '../data/status.js';
import { routes } from '../data/route.js';
import { CAL, centre, svgLabel, labelList, areaBox, startLL, roadQuads } from './shared.js';

/** sold plots are see-through, as on the 3D map (project.json colors.soldOpacityMap) */
const fill = p => (statusOf(p.n) === 'sold' ? S.project.colors?.soldOpacityMap ?? 0.88 : 0.88);

export async function build2D(el, ctx) {
  const { Map: GMap, Polygon, Polyline } = await google.maps.importLibrary('maps');
  const { Marker } = await google.maps.importLibrary('marker');
  const d = document.createElement('div');
  d.className = 'g2d';
  el.appendChild(d);
  let geo = ctx.geo();
  const ar = areaBox(geo);
  const map = new GMap(d, {
    center: startLL(geo), zoom: 19, mapTypeId: S.map.mapType.toLowerCase(), tilt: 0, gestureHandling: 'greedy',
    streetViewControl: false, fullscreenControl: false, mapTypeControl: false, clickableIcons: false,
    ...(ar ? { restriction: { latLngBounds: { north: ar.north, south: ar.south, east: ar.east, west: ar.west }, strictBounds: false }, minZoom: 14 } : {}),
  });
  map.addListener('click', e => CAL && ctx.calClick(e.latLng.lat(), e.latLng.lng()));
  let items = [], polys = {}, plotMarkers = [], sel = null, pin = null;
  const add = x => { items.push(x); return x; };
  const P = pts => pts.map(([x, z]) => geo.ll(x, z));
  // plot numbers only when zoomed in (hundreds of markers would cover the map)
  // (opens close in on the layout; park / temple / road labels only from zoom 16 in)
  let otherMarkers = [];
  const showNums = () => { const z = map.getZoom(); plotMarkers.forEach(m => m.setVisible(z >= 18)); otherMarkers.forEach(m => m.setVisible(z >= 16)); };
  map.addListener('zoom_changed', showNums);

  map.addListener('heading_changed', () => emit('mapHeading', map.getHeading?.() || 0));
  // the Fit button turns into "Back to site" once the view has wandered off the site
  map.addListener('idle', () => {
    if (!geo) return;
    const c = map.getCenter(), [cx, cz] = centre(), [x, z] = geo.loc(c.lat(), c.lng());
    emit('mapAway', map.getZoom() < 14.5 || Math.hypot(x - cx, z - cz) > 900);
  });

  let route = null;
  const G = {
    kind: '2d',
    directions(v) {
      (route || []).forEach(l => l.setMap(null)); route = null;
      if (!v || !geo) return;
      route = routes().map(R => new Polyline({ map, path: P(R), strokeColor: '#1a73e8', strokeOpacity: 0.35, strokeWeight: 8, clickable: false, zIndex: 4, icons: [{ icon: { path: google.maps.SymbolPath.FORWARD_OPEN_ARROW, strokeColor: '#ffffff', strokeOpacity: 1, strokeWeight: 3, scale: 2.4 }, offset: '10px', repeat: '26px' }] }));
      const b = new google.maps.LatLngBounds(); P(routes().flat()).forEach(p => b.extend(p)); map.fitBounds(b, 60);
    },
    heading: () => map.getHeading?.() || 0,
    northUp() { map.setHeading?.(0); },
    draw() {
      geo = ctx.geo();
      items.forEach(x => x.setMap(null)); items = []; polys = {}; plotMarkers = []; otherMarkers = [];
      if (!geo) return;
      (S.layout.roads || []).forEach(r => roadQuads(r).forEach(q => add(new Polygon({ map, paths: P(q), fillColor: S.project.colors?.roadMap || '#4b5058', fillOpacity: 0.9, strokeWeight: 0, clickable: false, zIndex: 1 }))));
      S.layout.plots.forEach(p => {
        const pg = add(new Polygon({ map, paths: P(p.poly), fillColor: plotColor(p), fillOpacity: fill(p), strokeColor: '#ffffff', strokeWeight: 1, clickable: !CAL, zIndex: 2 }));
        CAL || pg.addListener('click', () => ctx.onPlot(p.n, true));
        polys[p.n] = pg;
      });
      (S.layout.commonUse || []).forEach(c => {
        const pg = add(new Polygon({ map, paths: P(c.poly), fillColor: '#5fae4f', fillOpacity: 0.8, strokeColor: '#2e6b2a', strokeWeight: 1, clickable: !CAL, zIndex: 2 }));
        CAL || pg.addListener('click', () => ctx.onCommon(c.id));
      });
      add(new Polyline({ map, path: P(S.layout.boundary.concat([S.layout.boundary[0]])), strokeColor: '#f5c518', strokeWeight: 3, clickable: false, zIndex: 3 }));
      labelList(true).forEach(l => {
        const { s, w, h } = svgLabel(l.t, l.o);
        const m = add(new Marker({ map, position: geo.ll(l.x, l.z), clickable: !!((l.plot || l.cu) && !CAL), zIndex: l.plot ? 5 : 4, icon: { url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(s), anchor: new google.maps.Point(w / 2, h / 2) } }));
        if ((l.plot || l.cu) && !CAL) m.addListener('click', () => (l.plot ? ctx.onPlot(l.plot, false) : ctx.onCommon(l.cu)));
        (l.plot ? plotMarkers : otherMarkers).push(m);
      });
      showNums();
      G.recolor();
    },
    recolor() { S.layout.plots.forEach(p => { const pg = polys[p.n]; if (!pg) return; const s = sel === p.n; pg.setOptions({ fillColor: s ? '#ffd54a' : plotColor(p), fillOpacity: s ? 0.88 : fill(p), strokeColor: s ? '#ff7a00' : '#ffffff', strokeWeight: s ? 3 : 1, zIndex: s ? 3 : 2 }); }); },
    select(n) { sel = n; G.recolor(); },
    flyPlot(n) { const p = n?.poly ? n : plot(n); if (p && geo) { map.panTo(geo.ll(p.c[0], p.c[1])); map.setZoom(20); } },
    jumpPlot(n) { G.flyPlot(n); },
    home() { if (geo) { const [cx, cz] = centre(); map.panTo(geo.ll(cx, cz)); map.setZoom(19); } },
    top() { if (geo) { const [cx, cz] = centre(); map.panTo(geo.ll(cx, cz)); map.setZoom(19); } },
    goTo(lat, lng) { map.panTo({ lat, lng }); map.setZoom(17); },
    setType(t) { map.setMapTypeId(t.toLowerCase()); },
    pin(lat, lng) { pin && pin.setMap(null); pin = new Marker({ map, position: { lat, lng }, zIndex: 9 }); },
  };
  return G;
}
