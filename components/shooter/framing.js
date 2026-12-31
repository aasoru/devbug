// Where the camera stands to see the field, without React or three.js, by the frame's shape:
//   tall — a frame taller than wide: the field's width is what limits it, and the HUD sits over
//          the top
//   wide — the HUD sits beside the field, so the field takes the whole height but a thin strip
//          at the top, where enemies are seen coming in

// From behind and above: tilted enough to look 3D (the far end of the field is about 80% as wide
// as the near one) and back just enough for the whole field to fit. In a tall frame it starts below
// the boss's bar (82% of the height); in a wide one it takes 91%.
export const TILTED = {
  tall: { position: [0, -6, 19], target: [0, 0, 0] },
  wide: { position: [0, -5.5, 17], target: [0, -0.5, 0] },
};

// Where the camera goes to see `field` (field.js) by a framing ({ position, target }) in a frame `width`
// by `height`: another { position, target }. The framings are made for a frame at least as wide for its
// height as the field; in a narrower one (a phone held upright, in
// full screen) it steps back as far as it takes for the field's whole width to fit.
export function cameraFor({ position, target }, field, width, height) {
  const back = Math.max(1, field.width / field.height / (width / height));
  return { position: position.map((at, axis) => target[axis] + (at - target[axis]) * back), target };
}
