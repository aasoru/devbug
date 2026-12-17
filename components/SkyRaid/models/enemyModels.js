import { Color, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry, Shape, SphereGeometry, Vector2 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// The enemy ships, built from three.js pieces in code (no model files). Each type is two
// geometries: a lit hull and the parts that glow (lights, engines, eyes), every piece painted with
// its colour per vertex and merged. So a whole type is two instanced meshes, one draw each,
// however many are on screen. Nose down the field (-y), top toward the camera (+z); each one is
// about the size of its hitbox (ENEMY_TYPES[type].radius) or a little more.

const toNonIndexed = (geometry) => (geometry.index ? geometry.toNonIndexed() : geometry);

// Gives every vertex of `geometry` the same colour, so pieces keep theirs once merged.
function paint(geometry, hex) {
  const flat = toNonIndexed(geometry);
  const { r, g, b } = new Color(hex);
  const colors = new Float32Array(flat.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) colors.set([r, g, b], i);
  flat.setAttribute('color', new Float32BufferAttribute(colors, 3));
  return flat;
}

const merge = (pieces) => mergeGeometries(pieces.map(([geometry, hex]) => paint(geometry, hex)));

const outline = (points) => {
  const shape = new Shape();
  points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  return shape;
};
// A flat part (wing, fin, plate): an outline extruded `depth` thick, centred on z.
const plate = (points, depth) => new ExtrudeGeometry(outline(points), { depth, bevelEnabled: false }).translate(0, 0, -depth / 2);
// A turned body around the y axis from [radius, y] pairs, flattened a little.
const lathe = (profile, flatten = 0.75) => new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), 14).scale(1, 1, flatten);
const ball = (radius, x, y, z) => new SphereGeometry(radius, 10, 8).translate(x, y, z);
const mirror = (points) => [...points, ...points.slice().reverse().map(([x, y]) => [-x, y])];

// Dart: an arrowhead in red, a delta wing and one hot engine at the back.
function dart() {
  return {
    hull: merge([
      [lathe([[0, -0.5], [0.08, -0.3], [0.13, 0], [0.12, 0.25], [0, 0.32]]), '#dc2626'],
      [plate(mirror([[0.02, -0.18], [0.46, 0.24], [0.4, 0.32], [0.02, 0.2]]), 0.04), '#7f1d1d'],
      [ball(0.06, 0, -0.12, 0.08).scale(1, 1.8, 1), '#1f2937'], // canopy
    ]),
    glow: merge([
      [ball(0.07, 0, 0.32, 0), '#fdba74'],
      [new ConeGeometry(0.05, 0.22, 8).translate(0, 0.43, 0), '#fb923c'],
    ]),
  };
}

// Weaver: a green saucer with a dome and a ring of lights (it spins as it swings).
function weaver() {
  const lights = Array.from({ length: 6 }, (_, i) => {
    const angle = (i / 6) * Math.PI * 2;
    return [ball(0.05, Math.cos(angle) * 0.47, Math.sin(angle) * 0.47, 0), '#a7f3d0'];
  });
  return {
    hull: merge([
      [new CylinderGeometry(0.46, 0.5, 0.1, 20).rotateX(Math.PI / 2), '#065f46'],
      [new CylinderGeometry(0.3, 0.42, 0.08, 20).rotateX(Math.PI / 2).translate(0, 0, -0.08), '#064e3b'],
      [ball(0.22, 0, 0, 0.04).scale(1, 1, 0.65), '#10b981'],
    ]),
    glow: merge([...lights, [ball(0.08, 0, 0, 0.14), '#6ee7b7']]),
  };
}

// Diver: a violet needle with forward-swept fins and a red eye on the nose.
function diver() {
  return {
    hull: merge([
      [lathe([[0, -0.55], [0.07, -0.35], [0.11, 0], [0.09, 0.3], [0, 0.38]], 0.8), '#6b21a8'],
      [plate(mirror([[0.06, 0.12], [0.42, -0.18], [0.46, -0.08], [0.08, 0.32]]), 0.035), '#a855f7'],
      // A dorsal fin: drawn with x as its height (negative, as standing it up turns -x into +z).
      [plate([[0, 0.02], [0, 0.36], [-0.12, 0.3], [-0.14, 0.12]], 0.025).rotateY(Math.PI / 2).translate(0, 0, 0.05), '#581c87'],
    ]),
    glow: merge([
      [ball(0.055, 0, -0.38, 0.05), '#f43f5e'],
      [ball(0.06, 0, 0.38, 0), '#e9d5ff'],
    ]),
  };
}

// Heavy: a wide grey gunship with twin engine pods, an amber turret and glowing exhausts.
function heavy() {
  return {
    hull: merge([
      [plate([[0, -0.62], [0.36, -0.4], [0.42, 0.4], [0.2, 0.56], [-0.2, 0.56], [-0.42, 0.4], [-0.36, -0.4]], 0.24), '#64748b'],
      [plate([[0.3, -0.05], [0.8, 0.05], [0.8, 0.3], [0.3, 0.3], [-0.3, 0.3], [-0.8, 0.3], [-0.8, 0.05], [-0.3, -0.05]], 0.08), '#475569'],
      ...[-1, 1].map((side) => [new CylinderGeometry(0.14, 0.12, 0.8, 12).translate(side * 0.78, 0.12, 0), '#94a3b8']),
      [ball(0.17, 0, -0.12, 0.14), '#d97706'],
      [new CylinderGeometry(0.035, 0.035, 0.36, 8).translate(0, -0.36, 0.16), '#1e293b'],
    ]),
    glow: merge([
      ...[-1, 1].map((side) => [ball(0.1, side * 0.78, 0.54, 0), '#fbbf24']),
      ...[-0.2, 0, 0.2].map((x) => [ball(0.035, x, 0.3, 0.13), '#fde68a']), // bridge windows
    ]),
  };
}

export const makeEnemyModels = () => ({ dart: dart(), weaver: weaver(), diver: diver(), heavy: heavy() });
