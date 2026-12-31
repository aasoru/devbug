// How each of Kestrel's explosions looks (shooter/Explosions.js).
export const BLAST_LOOKS = {
  scout: { color: '#fb923c', size: 0.8, sparks: 8 },
  fighter: { color: '#fb923c', size: 0.95, sparks: 10 },
  hunter: { color: '#c084fc', size: 0.85, sparks: 8 },
  bomber: { color: '#fbbf24', size: 1.6, sparks: 16 },
  boat: { color: '#fbbf24', size: 1.1, sparks: 10 },
  tank: { color: '#fb923c', size: 0.85, sparks: 8 },
  flak: { color: '#fb923c', size: 1, sparks: 10 },
  silo: { color: '#f97316', size: 1.6, sparks: 16 }, // fuel
  hangar: { color: '#f97316', size: 1.5, sparks: 14 },
  boss: { color: '#f87171', size: 2.4, sparks: 16 },
  player: { color: '#fdba74', size: 1.8, sparks: 16 },
  // It reaches everything in sight, so it looks it, but as a dim swell that fades: never a flash
  // across the view (WCAG 2.3.1).
  bomb: { color: '#f59e0b', size: 6, sparks: 16, heat: 0.3 },
};
