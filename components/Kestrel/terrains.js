// The land Kestrel flies over (as shooter/terrain.js describes one), without React or 3D: a green
// coast, busier with barracks than Sky Raid's lands. Dark enough that every shot stands out.
export const TERRAINS = [
  {
    name: 'coast',
    seed: 71,
    colors: {
      ground: '#22331f', fields: ['#2c3d24', '#37402a', '#1c2b1c'], road: '#34343b', line: '#6b6b73',
      trunk: '#4a3424', crown: '#1c4a2a', walls: '#6d6557', roof: '#4b3a2c', barracksWalls: '#4a5243', barracksRoof: '#343d2e', rock: '#55524c',
    },
    fields: 0.35,
    mix: { tree: 230, house: 16, barracks: 18, rock: 44 },
    near: 13, // the field is wide
  },
];
