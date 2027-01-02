// The backdrop's stars, without three.js: positions for one layer, seeded so the sky is the same
// on every visit, and the wrap that lets two stacked copies of a layer scroll forever.

// `count` stars spread over a `width` × `height` area (x centred on 0, y from 0 up, z 0), as the
// flat x, y, z array a BufferGeometry takes.
export function makeStars(count, { width, height }, random) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (random() - 0.5) * width;
    positions[i * 3 + 1] = random() * height;
  }
  return positions;
}

// How far into its cycle a layer is after scrolling `distance`: 0 up to `height`, never negative.
export const wrap = (distance, height) => ((distance % height) + height) % height;
