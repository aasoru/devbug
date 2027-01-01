import { describe, expect, it } from 'vitest';
import { BoxGeometry, Color, InstancedMesh, PlaneGeometry } from 'three';

import { showInstances } from '@/components/shooter/instances';
import { litFlat } from '@/components/shooter/models/flatLight';
import { merge } from '@/components/shooter/models/parts';

describe('showInstances', () => {
  const sent = (attribute) => attribute.updateRanges.map(({ start, count }) => [start, count]);

  it('sends only the instances shown, whatever was shown before', () => {
    const mesh = new InstancedMesh(new BoxGeometry(), undefined, 10);
    mesh.setColorAt(0, new Color());
    showInstances(mesh, 7);
    showInstances(mesh, 2);
    expect(mesh.count).toBe(2);
    expect(sent(mesh.instanceMatrix)).toEqual([[0, 2 * 16]]);
    expect(sent(mesh.instanceColor)).toEqual([[0, 2 * 3]]);
  });

  it('sends nothing when there are none', () => {
    const mesh = new InstancedMesh(new BoxGeometry(), undefined, 10);
    const { version } = mesh.instanceMatrix;
    showInstances(mesh, 0);
    expect(mesh.count).toBe(0);
    expect(mesh.instanceMatrix.version).toBe(version);
  });
});

describe('litFlat', () => {
  it('keeps the order of light and dark, is never quite black, and shines more with more gloss', () => {
    const [black, grey, white] = ['#000000', '#808080', '#ffffff'].map((hex) => litFlat(hex));
    expect(black.g).toBeGreaterThan(0);
    expect(grey.g).toBeGreaterThan(black.g);
    expect(white.g).toBeGreaterThan(grey.g);
    expect(litFlat('#000000', 2).g).toBeCloseTo(black.g * 2);
  });
});

describe('merge', () => {
  it('shares the vertices triangles have in common, but not between colours', () => {
    const square = () => new PlaneGeometry(1, 1);
    expect(merge([[square(), '#ff0000']]).attributes.position.count).toBe(4); // two triangles, not six corners
    const two = merge([[square(), '#ff0000'], [square(), '#00ff00']]);
    expect(two.attributes.position.count).toBe(8);
    expect(two.index.count).toBe(12);
  });
});
