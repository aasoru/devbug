'use client';

import { useEffect, useEffectEvent, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { Plane, Raycaster, Vector2, Vector3 } from 'three';

const FINGER_LEAD = 1.4; // a finger flies the plane a little above it, so it isn't hidden
const field = new Plane(new Vector3(0, 0, 1), 0); // the playfield lies on z = 0
const raycaster = new Raycaster();
const ndc = new Vector2();
const hit = new Vector3();

// Where the mouse or a finger points on the playfield: `target`, a ref read every frame (null:
// nowhere), and `forget()` to drop it until the pointer moves again (e.g. when a key is used).
// The mouse is followed over the whole window, not only over the canvas: leaving the playfield
// must not freeze the plane, it heads for the edge nearest the pointer (the engine keeps a
// target off the field on its edge). A finger steers only from a touch that
// began on the game, so touching the rest of the page still scrolls it. Only while `active`:
// the pointer used to press Start or Resume doesn't send the plane there.
export function usePointerTarget(active) {
  const target = useRef(null);
  const camera = useThree((state) => state.camera);
  const canvas = useThree((state) => state.gl.domElement);

  const aim = useEffectEvent((e) => {
    if (!active) {
      target.current = null;
      return;
    }
    const rect = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    // Far beyond the canvas a ray can run parallel to the field: keep the last target then.
    if (raycaster.ray.intersectPlane(field, hit)) {
      target.current = { x: hit.x, y: hit.y + (e.pointerType === 'touch' ? FINGER_LEAD : 0) };
    }
  });

  useEffect(() => {
    let finger = null; // pointerId of the touch (or pen) steering, if any
    const down = (e) => {
      if (e.pointerType === 'mouse') return;
      finger = e.pointerId;
      aim(e);
    };
    const move = (e) => {
      if (e.pointerType === 'mouse' || e.pointerId === finger) aim(e);
    };
    const up = (e) => {
      if (e.pointerId !== finger) return;
      finger = null;
      target.current = null;
    };
    canvas.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      canvas.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [canvas]);

  return { target, forget: () => { target.current = null; } };
}
