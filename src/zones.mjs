// Département -> zone climatique 3CL (ids enum_zone_climatique_id : 1=h1a ... 8=h3).
// Source : table RT2012 des zones par département (hellowatt.fr, recoupée avec des DPE ADEME réels).
const Z = {
  1: '02 14 27 28 59 60 61 62 75 76 77 78 80 91 92 93 94 95',
  2: '08 10 45 51 52 54 55 57 58 67 68 70 88 89 90',
  3: '01 03 05 15 19 21 23 25 38 39 42 43 63 69 71 73 74 87',
  4: '22 29 35 50 56',
  5: '16 17 18 36 37 41 44 49 53 72 79 85 86',
  6: '07 09 12 24 31 32 33 40 46 47 64 65 81 82',
  7: '04 26 48 84',
  8: '06 11 13 2A 2B 30 34 66 83'
};
export const ZONE_LABEL = { 1: 'H1a', 2: 'H1b', 3: 'H1c', 4: 'H2a', 5: 'H2b', 6: 'H2c', 7: 'H2d', 8: 'H3' };
export const DEPT_ZONE = {};
for (const [z, list] of Object.entries(Z)) for (const d of list.split(' ')) DEPT_ZONE[d] = Number(z);

/**
 * Classes d'altitude (1 : < 400 m, 2 : 400-800 m, 3 : > 800 m) que la méthode 3CL sait calculer selon la zone.
 * Au-dessus de 800 m, les tables ne prévoient pas les zones H1a, H2a et H2b (mesuré avec le moteur Open3CL : test/altitude.test.mjs).
 */
export const ZONES_SANS_ALTITUDE_ELEVEE = [1, 4, 5];
export function altitudesPossibles(zone) {
  return ZONES_SANS_ALTITUDE_ELEVEE.includes(Number(zone)) ? [1, 2] : [1, 2, 3];
}

/** code postal ("22210", "20000"…) ou numéro de département -> id de zone, ou null */
export function zoneFromCode(code) {
  let s = String(code).trim().toUpperCase();
  if (/^(2A|2B)$/.test(s)) return DEPT_ZONE[s];
  if (s.length >= 5 && s.startsWith('20')) return DEPT_ZONE[Number(s.slice(0, 3)) < 202 ? '2A' : '2B'];
  s = s.length >= 5 ? s.slice(0, 2) : s.padStart(2, '0');
  return DEPT_ZONE[s] ?? null;
}
