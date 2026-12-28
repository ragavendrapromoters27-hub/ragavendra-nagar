// The way from the main road to the site (layout.json "directions"): evenly spaced arrows along it, for both views.
import { S } from '../state.js';

/** the arrow shape, pointing along +u (u = forwards, v = to the right), about 5 m across */
export const CHEVRON = [[-1.6, -2.4], [0.2, -2.4], [2, 0], [0.2, 2.4], [-1.6, 2.4], [0.2, 0]];

/** [{ x, z, dx, dz }] every `gap` metres along the route, the first one `from` metres in */
export function routeArrows(gap, from = 0) {
  const P = S.layout.directions || [], out = [];
  let next = from, done = 0;
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len;
    for (; next <= done + len; next += gap) out.push({ x: a[0] + dx * (next - done), z: a[1] + dz * (next - done), dx, dz });
    done += len;
  }
  return out;
}
/** the outline of one arrow in layout metres, k times the normal size */
export const chevronAt = (r, k = 1) => CHEVRON.map(([u, v]) => [r.x + (r.dx * u - r.dz * v) * k, r.z + (r.dz * u + r.dx * v) * k]);
