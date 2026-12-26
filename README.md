# Sri Ragavendra Nagar: 3D site map

Vite + Three.js. All client content is in `public/data/`; `src/` has no client text. Full spec: `SPEC.md`.

| Task | How |
|---|---|
| Run locally | `npm install`, then `npm run dev` |
| Mark a plot booked or sold | edit `public/data/plot-status.json` (e.g. `"12": "booked"`), `npm run validate`, deploy |
| Change texts, contact, amenities | `public/data/project.json` (also update "Plots available now" in `tabs` when a plot sells) |
| Change plot sizes | `review/plot-sheet-confirmed.csv` and `EDGES` in `tools/build-layout.mjs`, then `npm run layout` |
| Change the real buildings around the site | `tools/buildings.mjs` (traced from the drone photos), then `npm run layout` |
| Refresh the surroundings | `node tools/surroundings/osm.mjs` (OpenStreetMap) |
| Turn on Map View | set `VITE_GMAPS_KEY`, then check the position with `?calibrate`. The ground heights in `map.json` (`groundAltitudeM`, `ground`) were sampled from Google's 3D map |
| Build | `npm run build` -> `dist/` |

`review/` holds client documents and is not committed. `localRoads` in `tools/build-layout.mjs` (the small streets beside
the site) were read off the drone photos and are indicative; so are the houses and trees.
