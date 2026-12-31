// Turns a mover's velocity toward `target` by at most `maxTurn` radians, keeping its speed: how
// a diver chases the plane (enemies.js) and a homing shot its enemy (weapons.js).
export function steer(mover, target, maxTurn) {
  const heading = Math.atan2(mover.vy, mover.vx);
  const wanted = Math.atan2(target.y - mover.y, target.x - mover.x);
  // The difference wrapped to -π..π, so it turns the short way round.
  const difference = Math.atan2(Math.sin(wanted - heading), Math.cos(wanted - heading));
  const turned = heading + Math.max(-maxTurn, Math.min(maxTurn, difference));
  const speed = Math.hypot(mover.vx, mover.vy);
  mover.vx = Math.cos(turned) * speed;
  mover.vy = Math.sin(turned) * speed;
}
