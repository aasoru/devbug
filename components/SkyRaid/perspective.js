// Drawing something deeper than the plane the game is played on (z 0), without three.js. The
// ground lies well below the ships, so a target on it can't just be drawn at its place in the
// game: seen in perspective, it would show somewhere else than where the shots hit it. The two
// planes are parallel, so every line of sight from the camera meets both, and moving a thing along
// its own keeps it at the very same spot on screen, only deeper.

// How much bigger things at depth `z` must be drawn to look the same size as at 0, seen from a
// camera `height` above it. The same factor holds for distances, and so for speeds.
export const depthScale = (height, z) => (height - z) / height;

// Where to draw, at depth `z`, what the game has at x, y, for `camera` (its position), written
// into `out`: { x, y, scale }.
export function sink(x, y, z, camera, out) {
  const scale = depthScale(camera.z, z);
  out.x = camera.x + (x - camera.x) * scale;
  out.y = camera.y + (y - camera.y) * scale;
  out.scale = scale;
  return out;
}
