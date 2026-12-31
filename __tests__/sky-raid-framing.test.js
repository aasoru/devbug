import { describe, expect, it } from 'vitest';
import { FIELD } from '@/components/SkyRaid/field';
import { cameraFor, FRAMINGS } from '@/components/SkyRaid/framing';

const HALF_FOV = (45 / 2) * (Math.PI / 180); // rad, the camera's (vertical)

describe('Sky Raid camera', () => {
  it('stands where the framing says when the frame is as wide as the field or wider', () => {
    expect(cameraFor(FRAMINGS.tall, 500, 700)).toEqual(FRAMINGS.tall);
    expect(cameraFor(FRAMINGS.wide, 1920, 1080)).toEqual(FRAMINGS.wide);
  });

  // The near edge is the widest thing on screen: if its corners are in sight, the whole field is.
  it.each([[500, 700], [390, 844], [360, 840], [768, 1024]])('sees the whole width of the field at %i×%i', (width, height) => {
    const { position: [, y, z], target } = cameraFor(FRAMINGS.tall, width, height);
    const away = Math.hypot(target[1] - y, z);
    const forward = [(target[1] - y) / away, -z / away]; // where it looks, up the field and down to it
    const depth = (-FIELD.height / 2 - y) * forward[0] - z * forward[1]; // of the near edge, along that
    expect(2 * depth * Math.tan(HALF_FOV) * (width / height)).toBeGreaterThanOrEqual(FIELD.width);
  });
});
