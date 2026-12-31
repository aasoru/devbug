// Sky Raid's ground, without React or 3D: which levels fly over land (every even one; the odd
// ones stay in space), what each land is like, and where its scenery goes. The scenery is
// decoration only: nothing in it can be shot or hurts (the targets on the ground are enemies,
// enemies.js, and stand on pads of their own). Every land is built from the same few
// pieces (trees, houses, barracks, rocks, roads, fields), each in its own palette and its own
// mix, so five lands cost one kit (models/groundModels.js).
//
// A land is laid out once on a strip GROUND.width × GROUND.height (x centred on 0, y from 0 up)
// that scrolls down under the field and wraps: two copies stacked, like the stars. Roads run the
// whole strip (and so join up across the wrap); nothing stands on a road or on another piece.

export const GROUND = { width: 56, height: 30 };

// How fast the ground passes under the field, in the game's units/s: what stands on it (the
// targets) moves down at this speed, whatever the difficulty, and the land is scrolled to match.
export const GROUND_SPEED = 1.3;

// A piece's footprint: the radius of the circle it stands in, at size 1 (the models are built to it).
export const FOOTPRINT = { tree: 0.3, house: 0.4, barracks: 0.6, rock: 0.25 };
export const PIECES = Object.keys(FOOTPRINT);

const ROAD = 0.7; // wide, the roads along the strip (one inside the field, one off to a side)…
const CROSSING = 0.6; // …and those across it
const MARGIN = 0.1; // kept clear between a piece and a road
const CELL = { width: 3.5, height: 3 }; // the grid fields are laid on (how many of its cells are
// fields is up to each land: a patchwork in farmland, a few in the desert)…
const FIELD_INSET = 0.15; // …and the gap left around each one
const CLUSTER = { trees: 8, spread: 1.6 }; // trees grow in clusters about this big
const COMPOUND = { barracks: 3, gap: 1.25 }; // barracks stand in rows, this far apart
const TRIES = 40; // places tried for a piece (or a cluster, or a compound) before giving up on it
// Most of a strip is outside the field, shaded and often off screen: more than half of the
// scenery goes near the field, where it's seen.
const NEAR = { share: 0.6, half: 7 };

// Colours: the bare ground, its fields (several shades), roads and their markings, and each
// piece's (trunk + crown, walls + roof, stone). Dark and muted, never bright, so the ships, the
// shots and the glows always stand out against it.
// fields: the share of the strip that's fields; mix: how many of each piece a strip has.
// Kept dark enough that every shot stands out at least 3:1 (WCAG 1.4.11), measured on screen.
export const TERRAINS = [
  {
    name: 'farmland',
    seed: 11,
    colors: {
      ground: '#1d3322', fields: ['#26422a', '#344321', '#2c3a26'], road: '#34343b', line: '#6b6b73',
      trunk: '#4a3424', crown: '#1f4d2e', walls: '#7c7262', roof: '#6f2a1c', barracksWalls: '#4f5646', barracksRoof: '#38412f', rock: '#55524c',
    },
    fields: 0.55,
    mix: { tree: 160, house: 24, barracks: 6, rock: 18 },
  },
  {
    name: 'desert',
    seed: 23,
    colors: {
      ground: '#3d3123', fields: ['#463828', '#33291c'], road: '#2c2925', line: '#6e675c',
      trunk: '#4a3828', crown: '#414a22', walls: '#7a694d', roof: '#614a31', barracksWalls: '#5a4f38', barracksRoof: '#463d2c', rock: '#5c4430',
    },
    fields: 0.2,
    mix: { tree: 24, house: 14, barracks: 9, rock: 70 },
  },
  {
    name: 'snow',
    seed: 37,
    colors: {
      ground: '#353e4a', fields: ['#3c4553', '#2e3641'], road: '#252b34', line: '#6b7480',
      trunk: '#3d2e24', crown: '#1a302c', walls: '#5e5246', roof: '#68727f', barracksWalls: '#464d46', barracksRoof: '#5f6976', rock: '#2f353e',
    },
    fields: 0.3,
    mix: { tree: 140, house: 16, barracks: 6, rock: 28 },
  },
  {
    name: 'autumn',
    seed: 41,
    colors: {
      ground: '#33281b', fields: ['#4a331a', '#3d3217', '#36331d'], road: '#33302e', line: '#6e6860',
      trunk: '#3f2c1e', crown: '#6b3410', walls: '#7a6a58', roof: '#5a2a1a', barracksWalls: '#544c3c', barracksRoof: '#3c3426', rock: '#4f4942',
    },
    fields: 0.55,
    mix: { tree: 180, house: 20, barracks: 4, rock: 14 },
  },
  {
    name: 'ash',
    seed: 53,
    colors: {
      ground: '#221d1b', fields: ['#32231e', '#1a1716'], road: '#3a3633', line: '#625b55',
      trunk: '#2a2420', crown: '#37352a', walls: '#4f4a45', roof: '#262220', barracksWalls: '#45413c', barracksRoof: '#2b2724', rock: '#3d3935',
    },
    fields: 0.25,
    mix: { tree: 50, house: 6, barracks: 12, rock: 60 },
  },
];

// Whether `level` flies over land: every even one. The first (where everyone starts) stays in
// space, and as the bosses come round in fives, each is met once in space and once over land.
export const onGround = (level) => level % 2 === 0;

// The index of `level`'s land in TERRAINS (round again after the last), or null in space.
export const terrainFor = (level) => (onGround(level) ? (level / 2 - 1) % TERRAINS.length : null);

const between = (random, low, high) => low + random() * (high - low);

// Where `terrain`'s scenery goes, from `random` (seeded: the same land every visit) →
// { roads: [{ x, width }] (along the strip), crossings: [{ y, width }] (across it),
//   fields: [{ x, y, width, height, shade }] (centres; shade indexes colors.fields),
//   pieces: [{ kind, x, y, angle, size }] }.
export function layoutGround({ fields: fieldShare, mix, colors }, random) {
  const { width, height } = GROUND;
  const half = width / 2;
  const side = random() < 0.5 ? -1 : 1;
  const roads = [
    { x: between(random, -3.5, 3.5), width: ROAD }, // one through the field, always seen
    { x: side * between(random, 8, 20), width: ROAD },
  ];
  const crossings = [
    { y: between(random, 4, 12), width: CROSSING },
    { y: between(random, 18, 26), width: CROSSING },
  ];

  const fields = [];
  for (let col = 0; col < Math.floor(width / CELL.width); col++) {
    for (let row = 0; row < Math.floor(height / CELL.height); row++) {
      if (random() >= fieldShare) continue;
      fields.push({
        x: -half + (col + 0.5) * CELL.width,
        y: (row + 0.5) * CELL.height,
        width: CELL.width - 2 * FIELD_INSET,
        height: CELL.height - 2 * FIELD_INSET,
        shade: Math.floor(random() * colors.fields.length),
      });
    }
  }

  const pieces = [];
  // Whether a piece of radius r fits at x, y: on the strip, off the roads, clear of the rest
  // (across the wrap too: the strip's top meets the next copy's bottom).
  const fits = (x, y, r) => Math.abs(x) <= half - r && y >= r && y <= height - r
    && roads.every((road) => Math.abs(x - road.x) >= road.width / 2 + r + MARGIN)
    && crossings.every((crossing) => Math.abs(y - crossing.y) >= crossing.width / 2 + r + MARGIN)
    && pieces.every((other) => {
      const dy = Math.abs(y - other.y);
      return Math.hypot(x - other.x, Math.min(dy, height - dy)) >= r + FOOTPRINT[other.kind] * other.size;
    });
  // Tries to place a group of pieces, laid out by `group` (random → [{ kind, x, y, angle, size }]);
  // all of them or none. How many were placed.
  const place = (group) => {
    for (let attempt = 0; attempt < TRIES; attempt++) {
      const candidates = group();
      const placed = [];
      for (const piece of candidates) {
        if (!fits(piece.x, piece.y, FOOTPRINT[piece.kind] * piece.size)) break;
        pieces.push(piece);
        placed.push(piece);
      }
      if (placed.length === candidates.length) return placed.length;
      pieces.splice(pieces.length - placed.length, placed.length);
    }
    return 0;
  };
  const anywhere = () => {
    const reach = random() < NEAR.share ? NEAR.half : half;
    return { x: between(random, -reach, reach), y: between(random, 0, height) };
  };
  const size = () => between(random, 0.85, 1.15);

  // Barracks first (they need the most room), in rows; then houses, along a road, facing it;
  // then trees, in clusters; rocks fill in.
  for (let left = mix.barracks; left > 0;) {
    const count = Math.min(left, COMPOUND.barracks);
    const placed = place(() => {
      const { x, y } = anywhere();
      return Array.from({ length: count }, (_, i) => ({ kind: 'barracks', x, y: y + i * COMPOUND.gap, angle: 0, size: 1 }));
    });
    left -= placed || count; // a compound that never fits is skipped, not tried forever
  }
  for (let i = 0; i < mix.house; i++) {
    place(() => {
      const along = random() < 0.5;
      const s = size();
      const off = (along ? ROAD : CROSSING) / 2 + FOOTPRINT.house * s + MARGIN + 0.05;
      const facing = random() < 0.5 ? -1 : 1;
      if (along) {
        const road = roads[Math.floor(random() * roads.length)];
        return [{ kind: 'house', x: road.x + facing * off, y: between(random, 0, height), angle: Math.PI / 2, size: s }];
      }
      const crossing = crossings[Math.floor(random() * crossings.length)];
      return [{ kind: 'house', x: between(random, -half, half), y: crossing.y + facing * off, angle: 0, size: s }];
    });
  }
  for (let left = mix.tree; left > 0; left -= CLUSTER.trees) {
    const { x: cx, y: cy } = anywhere();
    for (let i = 0; i < Math.min(left, CLUSTER.trees); i++) {
      place(() => [{
        kind: 'tree',
        x: cx + between(random, -CLUSTER.spread, CLUSTER.spread),
        y: cy + between(random, -CLUSTER.spread, CLUSTER.spread),
        angle: between(random, 0, 2 * Math.PI),
        size: size(),
      }]);
    }
  }
  for (let i = 0; i < mix.rock; i++) {
    place(() => [{ kind: 'rock', ...anywhere(), angle: between(random, 0, 2 * Math.PI), size: size() }]);
  }

  return { roads, crossings, fields, pieces };
}
