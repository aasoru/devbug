import { describe, it, expect } from 'vitest';
import { BOSS_ORDER } from '@/components/SkyRaid/bossDesigns';
import { bossKind } from '@/components/SkyRaid/boss';
import { makeRandom } from '@/components/shooter/random';
import { LEVEL_COUNT } from '@/components/SkyRaid/levels';
import { FOOTPRINT, GROUND, layoutGround, PIECES, TERRAINS } from '@/components/shooter/terrain';
import { onGround, terrainFor } from '@/components/SkyRaid/lands';

const layouts = TERRAINS.map((terrain) => layoutGround(terrain, makeRandom(terrain.seed)));
const reach = (piece) => FOOTPRINT[piece.kind] * piece.size;

describe('Sky Raid ground', () => {
  it('every even level flies over land, the odd ones in space, starting in space', () => {
    expect(onGround(1)).toBe(false);
    for (let level = 1; level <= LEVEL_COUNT; level++) {
      expect(onGround(level), `level ${level}`).toBe(level % 2 === 0);
      expect(terrainFor(level) === null, `level ${level}`).toBe(!onGround(level));
    }
  });

  it('each land level has a land of its own, and lands come round again after the last', () => {
    const lands = [];
    for (let level = 2; level <= LEVEL_COUNT; level += 2) lands.push(terrainFor(level));
    expect(new Set(lands).size).toBe(Math.min(lands.length, TERRAINS.length));
    expect(terrainFor(2 + 2 * TERRAINS.length)).toBe(terrainFor(2));
  });

  it('over a campaign each boss is met once in space and once over land', () => {
    for (const kind of BOSS_ORDER) {
      const levels = Array.from({ length: LEVEL_COUNT }, (_, i) => i + 1).filter((level) => bossKind(level) === kind);
      expect(levels.map(onGround).sort(), kind).toEqual([false, true]);
    }
  });

  it('every land has the colours its pieces need, and only pieces from the kit', () => {
    for (const { name, colors, mix } of TERRAINS) {
      for (const key of ['ground', 'road', 'line', 'trunk', 'crown', 'walls', 'roof', 'barracksWalls', 'barracksRoof', 'rock']) {
        expect(colors[key], `${name}: ${key}`).toMatch(/^#[0-9a-f]{6}$/);
      }
      expect(colors.fields.length, name).toBeGreaterThan(0);
      expect(Object.keys(mix).every((kind) => PIECES.includes(kind)), name).toBe(true);
    }
  });

  it('a land is the same on every visit, and each land is laid out its own way', () => {
    const [farmland] = TERRAINS;
    expect(layoutGround(farmland, makeRandom(farmland.seed))).toEqual(layouts[0]);
    expect(layouts[1].pieces).not.toEqual(layouts[0].pieces);
  });

  it('places nearly all of each land’s mix, every piece on the strip', () => {
    TERRAINS.forEach(({ name, mix }, i) => {
      for (const kind of PIECES) {
        const count = layouts[i].pieces.filter((p) => p.kind === kind).length;
        expect(count, `${name}: ${kind}`).toBeGreaterThanOrEqual(Math.floor(mix[kind] * 0.9));
        expect(count, `${name}: ${kind}`).toBeLessThanOrEqual(mix[kind]);
      }
      for (const piece of layouts[i].pieces) {
        expect(Math.abs(piece.x) + reach(piece), name).toBeLessThanOrEqual(GROUND.width / 2 + 1e-9);
        expect(piece.y - reach(piece), name).toBeGreaterThanOrEqual(-1e-9);
        expect(piece.y + reach(piece), name).toBeLessThanOrEqual(GROUND.height + 1e-9);
      }
    });
  });

  it('nothing stands on a road, and no two pieces overlap, across the wrap too', () => {
    TERRAINS.forEach(({ name }, i) => {
      const { roads, crossings, pieces } = layouts[i];
      for (const piece of pieces) {
        for (const road of roads) expect(Math.abs(piece.x - road.x), name).toBeGreaterThan(road.width / 2 + reach(piece));
        for (const crossing of crossings) expect(Math.abs(piece.y - crossing.y), name).toBeGreaterThan(crossing.width / 2 + reach(piece));
      }
      pieces.forEach((a, j) => pieces.slice(j + 1).forEach((b) => {
        const dy = Math.abs(a.y - b.y);
        expect(Math.hypot(a.x - b.x, Math.min(dy, GROUND.height - dy)) + 1e-9, name).toBeGreaterThanOrEqual(reach(a) + reach(b));
      }));
    });
  });

  it('each land has about its own share of fields', () => {
    const cells = Math.floor(GROUND.width / 3.5) * Math.floor(GROUND.height / 3);
    TERRAINS.forEach(({ name, fields }, i) => {
      expect(layouts[i].fields.length / cells, name).toBeCloseTo(fields, 1);
    });
  });

  it('a road always runs through the field, so the ground is seen to move', () => {
    for (const { roads } of layouts) expect(roads.some((road) => Math.abs(road.x) < 4)).toBe(true);
  });

  it('there is scenery in the field all along the strip, with no long empty stretch', () => {
    TERRAINS.forEach(({ name }, i) => {
      const inField = layouts[i].pieces.filter((p) => Math.abs(p.x) < 5);
      for (let y = 0; y < GROUND.height; y += 5) {
        expect(inField.some((p) => p.y >= y && p.y < y + 5), `${name}: ${y}–${y + 5}`).toBe(true);
      }
    });
  });
});
