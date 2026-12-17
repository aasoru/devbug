// Sky Raid's rules, without React or 3D: a playfield in world units, the player's plane, its
// shots, the enemies and theirs. stepGame advances it by dt seconds; the scene only draws it.
// The game is mutated in place (it steps 60 times a second; new objects every frame would only
// feed the garbage collector), and randomness comes from a seeded generator, so a game can be
// replayed exactly in tests.

export const FIELD = { width: 10, height: 14 }; // x: -5..5, y: -7 (bottom) .. 7 (top)
const HALF_W = FIELD.width / 2;
const HALF_H = FIELD.height / 2;

export const RULES = {
  playerSpeed: 11,
  // A touch of inertia so the plane glides instead of jerking: it takes on a new velocity over
  // about this time (s). Short on purpose: a shoot 'em up needs precise dodging, not drift.
  playerResponse: 0.08,
  // Following a pointer, it slows down within this distance, so it settles on the point instead
  // of stopping dead or overshooting (with playerResponse, this makes the approach ~critically damped).
  playerArrive: 2.5,
  playerRadius: 0.45,
  playerY: -5.5,
  shotEvery: 0.18, // s
  shotSpeed: 16,
  shotRadius: 0.12,
  enemyRadius: 0.5,
  enemySpeed: [2.2, 3.6], // min, max
  enemyFireEvery: [1.4, 2.8], // s, min, max
  enemyShotSpeed: 6,
  spawnEvery: 1.2, // s at the start; it shortens as time goes on
  spawnEveryMin: 0.45,
  lives: 3,
  invulnerableFor: 1.5, // s after a hit
  pointsPerEnemy: 100,
  maxStep: 1 / 30, // longer steps (a slow frame, a background tab) are cut, so nothing tunnels
};

// Small, fast, seeded PRNG (mulberry32): same seed, same game.
export function makeRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createGame(seed = Date.now()) {
  return {
    random: makeRandom(seed),
    time: 0,
    over: false,
    score: 0,
    lives: RULES.lives,
    invulnerable: 0,
    player: { x: 0, y: RULES.playerY, vx: 0, vy: 0 },
    shots: [], // the player's: { x, y }
    enemyShots: [], // { x, y }
    enemies: [], // { x, y, speed, fireIn }
    nextShot: 0,
    nextSpawn: 0.6,
  };
}

const between = (random, [min, max]) => min + random() * (max - min);
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const touching = (a, ra, b, rb) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < (ra + rb) ** 2;

// The velocity the player asks for, written into `wanted` (reused: no object per frame).
// input: { x, y } axes in -1..1 (keyboard) and/or { target: { x, y } } (pointer, finger). Held
// keys win over a target: a mouse resting on the field must not lock the keyboard out.
const wanted = { x: 0, y: 0 };
function wantedVelocity(player, input) {
  const x = input.x ?? 0;
  const y = input.y ?? 0;
  if (x || y || !input.target) {
    const length = Math.max(1, Math.hypot(x, y)); // diagonals aren't faster
    wanted.x = (x / length) * RULES.playerSpeed;
    wanted.y = (y / length) * RULES.playerSpeed;
    return wanted;
  }
  // A target off the field (the mouse outside it) counts as the nearest point on its edge, so
  // the plane still slows down as it arrives there.
  const r = RULES.playerRadius;
  const dx = clamp(input.target.x, -HALF_W + r, HALF_W - r) - player.x;
  const dy = clamp(input.target.y, -HALF_H + r, HALF_H - r) - player.y;
  const distance = Math.hypot(dx, dy);
  // Full speed far away, slower as it arrives (proportional to the distance left).
  const speed = distance > 0 ? RULES.playerSpeed * Math.min(1, distance / RULES.playerArrive) / distance : 0;
  wanted.x = dx * speed;
  wanted.y = dy * speed;
  return wanted;
}

// Moves the player: its velocity eases toward the wanted one (frame-rate independent), then it
// moves and stays on the field. Against an edge, that velocity is dropped, so leaving it is
// immediate rather than having to cancel a push into the wall first.
function movePlayer(game, input, dt) {
  const { player } = game;
  const { x, y } = wantedVelocity(player, input);
  const ease = 1 - Math.exp(-dt / RULES.playerResponse);
  player.vx += (x - player.vx) * ease;
  player.vy += (y - player.vy) * ease;
  const r = RULES.playerRadius;
  const nx = clamp(player.x + player.vx * dt, -HALF_W + r, HALF_W - r);
  const ny = clamp(player.y + player.vy * dt, -HALF_H + r, HALF_H - r);
  if (nx !== player.x + player.vx * dt) player.vx = 0;
  if (ny !== player.y + player.vy * dt) player.vy = 0;
  player.x = nx;
  player.y = ny;
}

// Removes, in place, the items `keep` rejects (no new arrays every frame).
function prune(list, keep) {
  let n = 0;
  for (const item of list) if (keep(item)) list[n++] = item;
  list.length = n;
}

export function stepGame(game, input = {}, rawDt = 0) {
  if (game.over) return game;
  const dt = Math.min(rawDt, RULES.maxStep);
  const { random, player } = game;
  game.time += dt;
  game.invulnerable = Math.max(0, game.invulnerable - dt);

  movePlayer(game, input, dt);

  // The player fires on its own.
  game.nextShot -= dt;
  if (game.nextShot <= 0) {
    game.shots.push({ x: player.x, y: player.y + RULES.playerRadius });
    game.nextShot += RULES.shotEvery;
  }

  // Enemies come in from the top, more often as time goes on.
  game.nextSpawn -= dt;
  if (game.nextSpawn <= 0) {
    const r = RULES.enemyRadius;
    game.enemies.push({
      x: -HALF_W + r + random() * (FIELD.width - 2 * r),
      y: HALF_H + r,
      speed: between(random, RULES.enemySpeed),
      fireIn: between(random, RULES.enemyFireEvery),
    });
    game.nextSpawn += Math.max(RULES.spawnEveryMin, RULES.spawnEvery - game.time * 0.01);
  }

  for (const shot of game.shots) shot.y += RULES.shotSpeed * dt;
  for (const shot of game.enemyShots) shot.y -= RULES.enemyShotSpeed * dt;
  for (const enemy of game.enemies) {
    enemy.y -= enemy.speed * dt;
    enemy.fireIn -= dt;
    if (enemy.fireIn <= 0 && enemy.y < HALF_H) {
      game.enemyShots.push({ x: enemy.x, y: enemy.y - RULES.enemyRadius });
      enemy.fireIn += between(random, RULES.enemyFireEvery);
    }
  }

  // Shots against enemies: both go, and it scores.
  for (const enemy of game.enemies) {
    for (const shot of game.shots) {
      if (!shot.spent && touching(shot, RULES.shotRadius, enemy, RULES.enemyRadius)) {
        shot.spent = true;
        enemy.down = true;
        game.score += RULES.pointsPerEnemy;
        break;
      }
    }
  }

  // The player hit by a shot or rammed by an enemy: a life goes, then a moment of safety.
  if (game.invulnerable === 0) {
    const shot = game.enemyShots.find((s) => touching(s, RULES.shotRadius, player, RULES.playerRadius));
    const enemy = game.enemies.find((e) => !e.down && touching(e, RULES.enemyRadius, player, RULES.playerRadius));
    if (shot || enemy) {
      if (shot) shot.spent = true;
      if (enemy) enemy.down = true;
      game.lives -= 1;
      game.invulnerable = RULES.invulnerableFor;
      if (game.lives <= 0) game.over = true;
    }
  }

  // Off the field, spent or shot down: gone.
  const margin = 1;
  prune(game.shots, (s) => !s.spent && s.y < HALF_H + margin);
  prune(game.enemyShots, (s) => !s.spent && s.y > -HALF_H - margin);
  prune(game.enemies, (e) => !e.down && e.y > -HALF_H - margin);
  return game;
}
