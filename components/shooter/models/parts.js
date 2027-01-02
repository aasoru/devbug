import { Color, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry, Shape, SphereGeometry, Vector2 } from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// Building blocks for the game's procedural models (enemies, power-ups): simple pieces, and a way
// to merge many of them, each keeping its own colour, into one geometry, so a whole model draws as
// one instanced mesh (with a material that has vertexColors).

const toNonIndexed = (geometry) => (geometry.index ? geometry.toNonIndexed() : geometry);

// Gives every vertex of `geometry` the same colour (a hex, or a Color), so pieces keep theirs once merged.
function paint(geometry, color) {
  const flat = toNonIndexed(geometry);
  const { r, g, b } = new Color(color);
  const colors = new Float32Array(flat.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) colors.set([r, g, b], i);
  flat.setAttribute('color', new Float32BufferAttribute(colors, 3));
  flat.deleteAttribute('uv'); // nothing here has a texture
  return flat;
}

// pieces: [geometry, colour][] → one geometry. Triangles share the vertices they have in common, so each is
// worked out once, not up to six times.
export const merge = (pieces) => mergeVertices(mergeGeometries(pieces.map(([geometry, color]) => paint(geometry, color))));

export const outline = (points) => {
  const shape = new Shape();
  points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  return shape;
};
// A flat part (wing, fin, plate): an outline (points, or a Shape) extruded `depth` thick, centred on z.
export const plate = (points, depth) =>
  new ExtrudeGeometry(Array.isArray(points) ? outline(points) : points, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2);
// A turned body around the y axis from [radius, y] pairs, flattened a little.
export const lathe = (profile, flatten = 0.75) => new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 14).scale(1, 1, flatten);
export const ball = (radius, x, y, z) => new SphereGeometry(radius, 10, 8).translate(x, y, z);
// Points for the right half of a symmetric outline → the whole outline.
export const mirror = (points) => [...points, ...points.slice().reverse().map(([x, y]) => [-x, y])];
