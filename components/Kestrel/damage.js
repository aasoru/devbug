// What a hit does in Kestrel, to an enemy or to the plane, without React or 3D: energy lost, what
// goes down and what it leaves behind. All of it changes the game (engine.js) in place.

import { HALF_H, HALF_W } from '@/components/shooter/field';
import { ENEMIES, FLASH } from './enemies';
import { takeDamage } from './shield';

const DROPS = { fighter: 0.08, hunter: 0.1, bomber: 1, boat: 0.25, flak: 0.2, silo: 0.25, hangar: 0.5 }; // the chance of leaving something…
const LOOT = [['energy', 4], ['credits', 4], ['bomb', 1]]; // …and what, by weight
const ENDS_IN = { down: 1.4, won: 3.2 }; // s from the last blow to the end: it's seen, not cut short

const BLAST_LIFE = { player: 1.3, boss: 1.4, bomb: 0.9 }; // s
export const blastLife = (kind) => BLAST_LIFE[kind] ?? 0.6;

export const onField = ({ x, y }) => Math.abs(x) < HALF_W && Math.abs(y) < HALF_H;

export function blowUp(game, { x, y }, kind) {
  game.blasts.push({ x, y, kind, age: 0 });
  game.events.push({ type: 'blast', kind });
}

function pickLoot(random) {
  let roll = random() * LOOT.reduce((sum, [, weight]) => sum + weight, 0);
  for (const [kind, weight] of LOOT) {
    roll -= weight;
    if (roll < 0) return kind;
  }
  return LOOT[0][0];
}

function end(game, stage) {
  game.stage = stage;
  game.ending = ENDS_IN[stage];
  game.beam = 0;
}

export function hurtEnemy(game, enemy, damage) {
  enemy.hp -= damage;
  enemy.flash = FLASH;
  if (enemy.hp > 0) return;
  enemy.down = true;
  game.earned += ENEMIES[enemy.type].pay;
  blowUp(game, enemy, enemy.type);
  if (enemy.type === 'boss') {
    end(game, 'won');
    game.enemyShots.length = 0; // nothing left in the air can spoil it
    game.events.push({ type: 'won' });
  } else if (game.random() < (DROPS[enemy.type] ?? 0)) {
    game.pickups.push({ x: enemy.x, y: enemy.y, kind: pickLoot(game.random), age: 0 });
  }
}

// `hit`: a blow, rather than the constant wear of grinding against something, which makes no
// noise of its own and breaks nothing.
export function hurtPlayer(game, damage, hit) {
  const lost = takeDamage(game, damage, hit);
  if (game.energy <= 0) {
    end(game, 'down');
    blowUp(game, game.player, 'player');
    return;
  }
  if (hit) game.events.push({ type: 'hit' });
  if (!lost) return;
  game.lost = { weapon: lost, at: game.time };
  game.events.push({ type: 'weaponLost' });
}
