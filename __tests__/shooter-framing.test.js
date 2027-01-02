import { describe, expect, it } from 'vitest';
import { FIELD as WIDE } from '@/components/Kestrel/field';
import { OVERHEAD } from '@/components/Kestrel/framing';
import { FIELD as TALL } from '@/components/SkyRaid/field';
import { cameraFor, TILTED } from '@/components/shooter/framing';

const FOV = 45; // degrees, the games' cameras' (vertical)

describe('the camera', () => {
  it('stands where the framing says when the frame is as wide as the field or wider', () => {
    expect(cameraFor(TILTED.tall, TALL, 500, 700)).toEqual(TILTED.tall);
    expect(cameraFor(TILTED.wide, TALL, 1920, 1080)).toEqual(TILTED.wide);
    expect(cameraFor(OVERHEAD, WIDE, 1920, 1080)).toEqual(OVERHEAD);
  });

  // The near edge is the widest thing on screen: if its corners are in sight, the whole field is.
  it.each([
    ['tall', TILTED.tall, TALL, 500, 700],
    ['tall', TILTED.tall, TALL, 390, 844],
    ['wide', OVERHEAD, WIDE, 1920, 1080],
    ['wide', OVERHEAD, WIDE, 844, 390],
    ['wide', OVERHEAD, WIDE, 1024, 768],
    ['wide', OVERHEAD, WIDE, 390, 844],
  ])('sees the whole of a %s field at any shape', (_, framing, field, width, height) => {
    const { position: [, y, z], target } = cameraFor(framing, field, width, height);
    const away = Math.hypot(target[1] - y, z);
    const forward = [(target[1] - y) / away, -z / away]; // where it looks, up the field and down to it
    const depth = (-field.height / 2 - y) * forward[0] - z * forward[1]; // of the near edge, along that
    const seen = 2 * depth * Math.tan((FOV / 2) * (Math.PI / 180));
    expect(seen).toBeGreaterThanOrEqual(framing === OVERHEAD ? field.height : 0);
    expect(seen * (width / height)).toBeGreaterThanOrEqual(field.width);
  });
});
