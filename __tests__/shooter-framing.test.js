import { describe, expect, it } from 'vitest';
import { FIELD } from '@/components/shooter/field';
import { cameraFor, OVERHEAD, TILTED } from '@/components/shooter/framing';

const FOV = 45; // degrees, the games' cameras' (vertical)

describe('the camera', () => {
  it('stands where the framing says when the frame is as wide as the field or wider', () => {
    expect(cameraFor(TILTED.tall, 500, 700)).toEqual(TILTED.tall);
    expect(cameraFor(TILTED.wide, 1920, 1080)).toEqual(TILTED.wide);
  });

  it.each([[500, 700], [390, 844], [360, 840], [768, 1024]])('sees the whole width of the field at %i×%i', (width, height) => {
    const { position, target } = cameraFor(OVERHEAD.tall, width, height);
    const seen = 2 * (position[2] - target[2]) * Math.tan((FOV / 2) * (Math.PI / 180)) * (width / height);
    expect(seen).toBeGreaterThanOrEqual(FIELD.width);
  });
});
