// The waves' side entries, without React or 3D: the curves a wave can fly in on from the side of
// the field instead of the top (waves.js). Each ship in it flies the same curve, one behind
// another, at its type's cruising speed; at the end of the curve it goes back to its own way of
// flying (enemies.js): a diver starts chasing. A weaver swings all along, to either side of it.
//   hook  — in from the side near the top, curving round to fly down the field at x
//   sweep — in from one side, across the field in a dip down to `low`, and out by the other
//   loop  — in from the side, once round a loop near the top, then down the field
// A path is a polyline sampled finely enough to look smooth, with the distance along it at each
// point, so ships move along it at an even speed whatever the curve.

const OUT = 2; // how far off the field, to the side, a ship starts (and a sweep leaves)
const BELOW_TOP = 2; // how far down from the field's top a ship comes in, unless the wave says otherwise
const HOOK_DROP = 2.5; // how far a hook falls while it turns down
const LOOP_RADIUS = 1.6;
// Points per curve. Fine enough that the heading turns by a degree or two at each: a weaver swings
// square to it, so a coarse one would make it jerk.
const SAMPLES = 256;
// A short straight piece at the end of a curve that turns down: the last chord of a sampled
// curve is a few degrees off its true heading, and a ship flies on the way the path last went.
const TAIL = 0.5;
const tail = (points) => [...points, [points.at(-1)[0], points.at(-1)[1] - TAIL]];

const cubic = (a, b, c, d, t) => {
  const u = 1 - t;
  return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
};

// The points of a cubic Bézier curve from p0 to p3 (p0 itself left out: the previous piece ends there).
function bezier(p0, p1, p2, p3) {
  return Array.from({ length: SAMPLES }, (_, i) => {
    const t = (i + 1) / SAMPLES;
    return [cubic(p0[0], p1[0], p2[0], p3[0], t), cubic(p0[1], p1[1], p2[1], p3[1], t)];
  });
}

// Each kind, drawn for a ship coming in from the left; one from the right is its mirror image.
// `x` is where (in the mirrored frame) it ends up flying down; `y` the height it comes in at,
// `start` how far to the side it starts.
const SHAPES = {
  hook: ({ x, y, start }) => tail([[-start, y], ...bezier([-start, y], [x - 1, y], [x, y], [x, y - HOOK_DROP])]),
  sweep: ({ y, low, start }) => {
    // A symmetric dip whose lowest point (halfway, where the curve is at ¼ y + ¾ the handles' height) is `low`.
    const handles = (low - y / 4) / 0.75;
    return [[-start, y], ...bezier([-start, y], [-start / 2, handles], [start / 2, handles], [start, y])];
  },
  loop: ({ x, y, start }) => {
    // Straight in to the top of the loop, then clockwise round it one and a quarter times: it
    // leaves from the loop's right side, heading down.
    const turns = 1.25;
    const steps = SAMPLES * 2;
    const round = Array.from({ length: steps }, (_, i) => {
      const angle = Math.PI / 2 - ((i + 1) / steps) * turns * 2 * Math.PI;
      return [x + LOOP_RADIUS * Math.cos(angle), y - LOOP_RADIUS + LOOP_RADIUS * Math.sin(angle)];
    });
    return tail([[-start, y], [x, y], ...round]);
  },
};

export const PATHS = Object.keys(SHAPES);

// The path a wave flies: `kind` one of PATHS, `from` 'left' or 'right', `x` where a hook or a loop
// turns down (for a loop, the loop's centre), `y` the height it comes in at, `low` the bottom of a
// sweep's dip; `field` the game's (field.js). → { kind, points: [[x, y]…], distances (along it, at each point), length }.
export function makePath(kind, { from = 'left', x = 0, y, low = 1 }, field) {
  const side = from === 'left' ? 1 : -1;
  const points = SHAPES[kind]({ x: x * side, y: y ?? field.halfH - BELOW_TOP, low, start: field.halfW + OUT }).map(([px, py]) => [px * side, py]);
  const distances = [0];
  for (let i = 1; i < points.length; i++) {
    distances.push(distances[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  }
  return { kind, points, distances, length: distances.at(-1) };
}

// Where `distance` along `path` is: writes x, y and the unit heading (dx, dy) into `out`, and
// returns it. Past the end it's the end, heading the way the last piece does.
export function pathPoint(path, distance, out) {
  const { points, distances } = path;
  const d = Math.min(Math.max(distance, 0), path.length);
  let low = 0;
  let high = points.length - 1;
  while (high - low > 1) { // the piece d falls on: distances[low] <= d <= distances[high]
    const middle = (low + high) >> 1;
    if (distances[middle] <= d) low = middle;
    else high = middle;
  }
  const [ax, ay] = points[low];
  const [bx, by] = points[high];
  const piece = distances[high] - distances[low] || 1;
  const t = (d - distances[low]) / piece;
  out.x = ax + (bx - ax) * t;
  out.y = ay + (by - ay) * t;
  out.dx = (bx - ax) / piece;
  out.dy = (by - ay) / piece;
  return out;
}
