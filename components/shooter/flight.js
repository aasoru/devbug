// How the player's plane flies, without React or 3D: toward what the keys or the pointer ask, with
// a touch of inertia, and never off the field.

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

// The velocity the player asks for, written into `wanted` (reused: no object per frame).
// input: { x, y } axes in -1..1 (keyboard) and/or { target: { x, y } } (pointer, finger). Held
// keys win over a target: a mouse resting on the field must not lock the keyboard out.
const wanted = { x: 0, y: 0 };
function wantedVelocity(player, input, { speed: full, arrive, radius: r, field: { halfW, halfH } }) {
  const x = input.x ?? 0;
  const y = input.y ?? 0;
  if (x || y || !input.target) {
    const length = Math.max(1, Math.hypot(x, y)); // diagonals aren't faster
    wanted.x = (x / length) * full;
    wanted.y = (y / length) * full;
    return wanted;
  }
  // A target off the field (the mouse outside it) counts as the nearest point on its edge, so
  // the plane still slows down as it arrives there.
  const dx = clamp(input.target.x, -halfW + r, halfW - r) - player.x;
  const dy = clamp(input.target.y, -halfH + r, halfH - r) - player.y;
  const distance = Math.hypot(dx, dy);
  // Full speed far away, slower as it arrives (proportional to the distance left).
  const speed = distance > 0 ? full * Math.min(1, distance / arrive) / distance : 0;
  wanted.x = dx * speed;
  wanted.y = dy * speed;
  return wanted;
}

// Moves the player: its velocity eases toward the wanted one (frame-rate independent), then it
// moves and stays on the field. Against an edge, that velocity is dropped, so leaving it is
// immediate rather than having to cancel a push into the wall first.
//   player — { x, y, vx, vy }, changed in place
//   plane  — how it flies: its top speed (units/s), response (s to take on a new velocity), arrive
//            (it slows down within this distance of a pointer's target), radius and field (field.js)
export function movePlayer(player, input, dt, plane) {
  const { x, y } = wantedVelocity(player, input, plane);
  const ease = 1 - Math.exp(-dt / plane.response);
  player.vx += (x - player.vx) * ease;
  player.vy += (y - player.vy) * ease;
  const { radius: r, field: { halfW, halfH } } = plane;
  const nx = clamp(player.x + player.vx * dt, -halfW + r, halfW - r);
  const ny = clamp(player.y + player.vy * dt, -halfH + r, halfH - r);
  if (nx !== player.x + player.vx * dt) player.vx = 0;
  if (ny !== player.y + player.vy * dt) player.vy = 0;
  player.x = nx;
  player.y = ny;
}
