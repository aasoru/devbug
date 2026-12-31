'use client';

import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { BackSide, Mesh, MeshBasicMaterial, PlaneGeometry, PMREMGenerator, Scene, SphereGeometry } from 'three';

// Where the light comes from, seen from the field (x across, y up it, z toward the camera): the
// lights and the glows the metal reflects agree, so a highlight sits where its light is.
const KEY = { color: '#fff4e0', position: [3, -4, 8] }; // a warm sun, over the player's shoulder
const RIM = { color: '#93c5fd', position: [-2, 9, -4] }; // a cold glow beyond the far end, for edges
const NEBULA = { color: '#a78bfa', position: [0, 0, -9] }; // the backdrop's colour, from below

// A small dark room of glowing panels for the metal to reflect (three.js's RoomEnvironment is a
// bright grey studio: reflections in space should be mostly black, with a few bright, coloured
// sources). Brighter than white on purpose: it's turned into an HDR environment map.
function spaceRoom() {
  const room = new Scene();
  room.add(new Mesh(new SphereGeometry(12, 24, 12), new MeshBasicMaterial({ color: '#05070f', side: BackSide })));
  const panel = ({ color, position }, size, strength) => {
    const glow = new Mesh(new PlaneGeometry(size, size), new MeshBasicMaterial({ color }));
    glow.material.color.multiplyScalar(strength);
    glow.position.set(...position);
    glow.lookAt(0, 0, 0);
    room.add(glow);
  };
  panel(KEY, 5, 8);
  panel(RIM, 7, 4);
  panel(NEBULA, 10, 1.2);
  return room;
}

const dispose = (scene) =>
  scene.traverse((object) => {
    object.geometry?.dispose();
    object.material?.dispose();
  });

// The scene's lighting: a soft fill, the sun, a cold rim from beyond the field, and the space
// room above as the environment every metal surface reflects. That's set on the three.js scene,
// which lives outside React (read with `get`, as R3F has it for effects), and taken off again on
// the way out.
export function Lighting() {
  const get = useThree((state) => state.get);

  useEffect(() => {
    const { gl, scene } = get();
    const generator = new PMREMGenerator(gl);
    const room = spaceRoom();
    const environment = generator.fromScene(room, 0.04).texture;
    dispose(room);
    generator.dispose();
    scene.environment = environment;
    scene.environmentIntensity = 0.9;
    return () => {
      scene.environment = null;
      environment.dispose();
    };
  }, [get]);

  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight color={KEY.color} position={KEY.position} intensity={1.5} />
      <directionalLight color={RIM.color} position={RIM.position} intensity={1.2} />
    </>
  );
}
