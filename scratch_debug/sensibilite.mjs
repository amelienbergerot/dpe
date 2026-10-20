// T-0008 : sensibilité de l'EP (kWh/m²/an) de la maison d'exemple à chaque champ du formulaire (un champ à la fois).
// node scratch_debug/sensibilite.mjs
import { SAMPLE, toEngine } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';

const ep = (S) => { const { result } = compute(toEngine(S)); return { ep: result.energie.kwhEpM2, cl: result.energie.classe }; };
const base = ep(SAMPLE());
const iso = (mode, extra = {}) => ({ mode, type: 3, epaisseur: 6, resistance: 2, periode: 3, ...extra });
const tousMurs = (f) => (S) => S.murs.forEach(f);

// [groupe, champ, libellé de la variante, mutation]
const V = [];
const add = (champ, groupe, variantes) => variantes.forEach(([lib, fn]) => V.push([groupe, champ, lib, fn]));

add('Code postal (zone climatique)', 'Logement', [['67000 (H1b)', (S) => (S.cp = '67000')], ['13001 (H3)', (S) => (S.cp = '13001')], ['06000 (H3)', (S) => (S.cp = '06000')]]);
add('Altitude', 'Logement', [['400-800 m', (S) => (S.alt = 2)], ['> 800 m', (S) => (S.alt = 3)]]);
add('Année de construction', 'Logement', [['1950', (S) => (S.annee = 1950)], ['2000', (S) => (S.annee = 2000)], ['2015', (S) => (S.annee = 2015)]]);
add('Surface habitable', 'Logement', [['80 m²', (S) => (S.sh = 80)], ['150 m²', (S) => (S.sh = 150)]]);
add('Niveaux', 'Logement', [['1 niveau', (S) => (S.niveaux = 1)], ['3 niveaux', (S) => (S.niveaux = 3)]]);
add('Hauteur sous plafond', 'Logement', [['2,2 m', (S) => (S.hsp = 2.2)], ['3 m', (S) => (S.hsp = 3)]]);

add('Matériau des murs', 'Murs', [['briques pleines', tousMurs((m) => (m.materiau = 8))], ['pierre', tousMurs((m) => (m.materiau = 2))], ['béton cellulaire ≥ 2013', tousMurs((m) => (m.materiau = 17))], ['inconnu', tousMurs((m) => (m.materiau = 1))]]);
add('Épaisseur des murs', 'Murs', [['15 cm', tousMurs((m) => (m.epaisseur = 15))], ['40 cm', tousMurs((m) => (m.epaisseur = 40))]]);
add('Doublage intérieur', 'Murs', [['aucun', tousMurs((m) => (m.doublage = 2))], ['connu', tousMurs((m) => (m.doublage = 5))]]);
add('Isolation des murs', 'Murs', [['non isolés', tousMurs((m) => (m.iso = iso('aucune')))], ['10 cm', tousMurs((m) => (m.iso = iso('epaisseur', { epaisseur: 10 })))], ['15 cm', tousMurs((m) => (m.iso = iso('epaisseur', { epaisseur: 15 })))], ['inconnue', tousMurs((m) => (m.iso = iso('inconnue')))], ['selon année (1975)', tousMurs((m) => (m.iso = iso('construction')))], ['ITE 10 cm', tousMurs((m) => (m.iso = iso('epaisseur', { type: 4, epaisseur: 10 })))]]);
add('Longueur/hauteur des murs (surface)', 'Murs', [['+20 %', tousMurs((m) => { m.longueur *= 1.2; })], ['-20 %', tousMurs((m) => { m.longueur *= 0.8; })]]);

add('Isolation du plancher bas', 'Planchers/toiture', [['aucune', (S) => (S.pbs[0].iso = iso('aucune'))], ['5 cm sous dalle', (S) => (S.pbs[0].iso = iso('epaisseur', { epaisseur: 5 }))], ['10 cm', (S) => (S.pbs[0].iso = iso('epaisseur', { epaisseur: 10 }))]]);
add('Type/adjacence du plancher bas', 'Planchers/toiture', [['vide sanitaire', (S) => (S.pbs[0].adj = 3)], ['sous-sol non chauffé', (S) => (S.pbs[0].adj = 6)], ['plancher bois', (S) => (S.pbs[0].type = 10)]]);
add('Isolation de la toiture', 'Planchers/toiture', [['aucune', (S) => (S.phs[0].iso = iso('aucune'))], ['10 cm', (S) => (S.phs[0].iso = iso('epaisseur', { epaisseur: 10 }))], ['30 cm', (S) => (S.phs[0].iso = iso('epaisseur', { epaisseur: 30 }))], ['inconnue', (S) => (S.phs[0].iso = iso('inconnue'))]]);
add('Nature de la toiture', 'Planchers/toiture', [['rampants (adj. extérieur)', (S) => { S.phs[0].adj = 1; S.phs[0].type = 12; }], ['combles très peu ventilés', (S) => (S.phs[0].adj = 13)]]);

const baies = (f) => (S) => S.baies.forEach(f);
add('Vitrage', 'Fenêtres', [['simple', baies((b) => (b.vitrage = 1))], ['triple', baies((b) => (b.vitrage = 3))], ['survitrage', baies((b) => (b.vitrage = 4))]]);
add('Menuiserie', 'Fenêtres', [['bois', baies((b) => (b.menuiserie = 3))], ['alu sans rupture', baies((b) => (b.menuiserie = 7))], ['alu avec rupture', baies((b) => (b.menuiserie = 6))]]);
add('Fermeture (volets)', 'Fenêtres', [['aucune', baies((b) => (b.fermeture = 1))], ['volet battant', baies((b) => (b.fermeture = 5))]]);
add('Joints d’étanchéité', 'Fenêtres', [['non', baies((b) => (b.joints = 'non'))]]);
add('Gaz de la lame', 'Fenêtres', [['argon', baies((b) => (b.gaz = 2))]]);
add('Épaisseur de la lame', 'Fenêtres', [['6 mm', baies((b) => (b.lame = 6))], ['20 mm', baies((b) => (b.lame = 20))]]);
add('Vitrage peu émissif', 'Fenêtres', [['oui', baies((b) => (b.vir = true))]]);
add('Type de baie / pose', 'Fenêtres', [['coulissante', baies((b) => (b.type = 5))], ['pose nu extérieur', baies((b) => (b.pose = 1))], ['pose en tunnel', baies((b) => (b.pose = 3))]]);
add('Surface vitrée', 'Fenêtres', [['+50 %', baies((b) => (b.nombre = Math.ceil(b.nombre * 1.5)))], ['-50 %', baies((b) => (b.nombre = Math.max(1, Math.floor(b.nombre / 2))))]]);
add('Porte d’entrée', 'Fenêtres', [['bois vitrée', (S) => (S.portes[0].type = 4)], ['PVC isolante', (S) => (S.portes[0].type = 13)]]);

add('Ventilation', 'Ventilation', [['VMC simple flux auto', (S) => (S.vent.type = 2)], ['VMC double flux', (S) => (S.vent.type = 7)], ['exposition une façade', (S) => (S.vent.traversant = false)]]);

const ch = (S) => S.ch[0];
add('Énergie/appareil de chauffage', 'Chauffage', [['chaudière fioul', (S) => { ch(S).fam = 'fioul'; ch(S).modele = 79; }], ['tout électrique (convecteurs)', (S) => { ch(S).fam = 'joule'; ch(S).modele = 0; ch(S).ecsMixte = false; }], ['PAC air/eau 2017+', (S) => { ch(S).fam = 'pacae'; ch(S).modele = 7; ch(S).ecsMixte = false; }], ['PAC air/air', (S) => { ch(S).fam = 'pacaa'; ch(S).modele = 3; ch(S).ecsMixte = false; }], ['poêle à granulés', (S) => { ch(S).fam = 'poeleg'; ch(S).modele = 46; ch(S).ecsMixte = false; }], ['chaudière bois bûches', (S) => { ch(S).fam = 'buche'; ch(S).modele = 59; }]]);
add('Âge de la chaudière gaz', 'Chauffage', [['avant 1981', (S) => (ch(S).modele = 85)], ['condensation après 2015', (S) => (ch(S).modele = 97)]]);
add('Départ haute température', 'Chauffage', [['oui', (S) => (ch(S).haute = true)]]);
add('Régulation pièce par pièce', 'Chauffage', [['non', (S) => (ch(S).reg = false)]]);
add('Programmation', 'Chauffage', [['aucune', (S) => (ch(S).interm = 1)], ['par pièce', (S) => (ch(S).interm = 4)]]);
add('Type d’émetteurs', 'Chauffage', [['plancher chauffant', (S) => (ch(S).emIdx = 4)], ['monotube sans robinets', (S) => (ch(S).emIdx = 3)]]);
add('Âge des émetteurs', 'Chauffage', [['avant 1981', (S) => (ch(S).per = 1)]]);
add('Appoint bois', 'Chauffage', [['poêle bûches 2018+', (S) => { ch(S).appoint = { on: true, gen: 42 }; }]]);
add('Puissance du générateur', 'Chauffage', [['12 kW', (S) => (ch(S).puissance = 12)], ['30 kW', (S) => (ch(S).puissance = 30)]]);
add('Chaudière ventouse / hors volume chauffé', 'Chauffage', [['ventouse', (S) => (ch(S).ventouse = true)], ['hors volume chauffé', (S) => (ch(S).hors = true)]]);

add('Production d’eau chaude', 'Eau chaude', [['ballon électrique séparé', (S) => { ch(S).ecsMixte = false; }], ['chauffe-eau thermodynamique', (S) => { ch(S).ecsMixte = false; S.ecs = { fam: 'cet', modele: 6, volume: 200, pieces: false, hors: false }; }], ['chauffe-eau gaz instantané', (S) => { ch(S).ecsMixte = false; S.ecs = { fam: 'gazi', modele: 67, volume: 0, pieces: false, hors: false }; }], ['pièces d’eau éloignées', (S) => { ch(S).ecsMixte = false; S.ecs.pieces = true; }]]);

const lignes = [];
for (const [groupe, champ, lib, fn] of V) {
  const S = SAMPLE();
  try {
    fn(S);
    const r = ep(S);
    lignes.push({ groupe, champ, lib, ep: r.ep, cl: r.cl, d: r.ep - base.ep });
  } catch (e) {
    lignes.push({ groupe, champ, lib, err: e.message });
  }
}
// regroupement par champ : amplitude = max |écart|
const champs = new Map();
for (const l of lignes) {
  const k = `${l.groupe} | ${l.champ}`;
  if (!champs.has(k)) champs.set(k, { groupe: l.groupe, champ: l.champ, v: [] });
  champs.get(k).v.push(l);
}
const res = [...champs.values()].map((c) => ({ ...c, amp: Math.max(...c.v.map((x) => Math.abs(x.d ?? 0))), min: Math.min(...c.v.map((x) => x.d ?? 0)), max: Math.max(...c.v.map((x) => x.d ?? 0)) })).sort((a, b) => b.amp - a.amp);
console.log(`Exemple : ${base.ep} kWh/m²/an, classe ${base.cl}. Écart d'EP si le champ prend une autre valeur plausible :\n`);
for (const c of res) {
  console.log(`${String(c.amp.toFixed(0)).padStart(4)}  [${c.groupe}] ${c.champ} : ` + c.v.map((x) => `${x.lib} ${x.err ? 'ERREUR ' + x.err : (x.d >= 0 ? '+' : '') + x.d.toFixed(0) + ' (' + x.cl + ')'}`).join(' ; '));
}
