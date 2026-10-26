// Reconstitue la saisie du formulaire d'une maison à partir de son export XML, déclinée en variantes de chauffage, et écrit les sauvegardes JSON
// (format d'export de l'appli) à charger dans le navigateur pour produire un PDF par variante (`tools/capture_ecran.mjs --stockage=… --pdf=…`).
//   node scratch_debug/renov_pdf.mjs fichier.xml|sauvegarde.json dossier_sortie   (une sauvegarde .json de l'appli est utilisée telle quelle)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { xmlParser } from '@open3cl/engine/utils.js';
import { dpeToState } from '../roundtrip_lib.mjs';
import { SAMPLE, toEngine } from '../src/form.mjs';
import { serialize, parseState } from '../src/persist.mjs';
import { compute } from '../src/compute.mjs';

const [, , fichier, sortie] = process.argv;
const json = fichier.endsWith('.json');
const st = json ? null : dpeToState(xmlParser.parse(readFileSync(fichier, 'utf8')).dpe).st;
mkdirSync(sortie, { recursive: true });

const iso = (i) => (i?.methode === 'resistance' ? { mode: 'resistance', type: +i.type, resistance: i.resistance, epaisseur: 6, periode: 3, u: 0.5 } : { mode: 'aucune', type: 3, epaisseur: 5, resistance: 1.5, periode: 3, u: 0.5 });
const joints = (b) => (b.joints ? 'oui' : 'non');

/** Saisie du formulaire reconstituée : mêmes valeurs que le XML, dans les champs que l'interface propose. */
function etatDepuisXml(st) {
  const S = SAMPLE();
  Object.assign(S, { cp: st.codePostal ?? '21360', alt: +st.altitude, annee: st.anneeConstruction, sh: st.surfaceHabitable, niveaux: st.niveaux, hsp: st.hsp, refends: st.refendsLongueur ?? '' });
  S.murs = st.murs.map((m) => ({
    nom: m.nom, orientation: m.orientation, longueur: m.longueur, hauteur: m.hauteur, faitage: '', opaque: '', adjacence: +m.adjacence, materiau: +m.materiau, epaisseur: m.epaisseur, doublage: +m.doublage,
    enduit: false, iso: iso(m.isolation), pb: 0, ph: 0
  }));
  S.pbs = st.planchersBas.map((p) => ({ nom: p.nom, adj: +p.adjacence, surface: p.surface, perimetre: p.perimetre, type: +p.type, iso: iso(p.isolation) }));
  S.phs = st.planchersHauts.map((p) => ({ nom: p.nom, adj: +p.adjacence, surface: p.surface, type: +p.type, iso: iso(p.isolation) }));
  S.baies = st.baies.map((b) => ({
    nom: b.nom, mur: b.mur, largeur: +b.largeur.toFixed(4), hauteur: +b.hauteur.toFixed(4), nombre: b.nombre, vitrage: +b.vitrage, menuiserie: +b.menuiserie, type: +b.type, fermeture: +b.fermeture, pose: +b.pose,
    gaz: +b.gaz, lame: b.lame, vir: !!b.vir, joints: joints(b)
  }));
  S.portes = st.portes.map((p) => ({ nom: p.nom, mur: p.mur, surface: p.surface, nombre: p.nombre, type: +p.type, pose: +p.pose, joints: joints(p), u: '' }));
  S.vent = { type: +st.ventilation.type, traversant: !!st.ventilation.plusieursFacades };
  S.ecs = { fam: 'ballon', modele: +st.ecs.generateur, volume: st.ecs.volume, cop: '', pieces: false, hors: !!st.ecs.horsVolumeChauffe };
  return S;
}

const ch = (o) => ({
  fam: 'poele', modele: 42, surface: '', emIdx: 0, haute: false, reg: true, interm: 1, per: 3, puissance: '', scop: '', ventouse: false, hors: false,
  appoint: { on: false, gen: 42 }, sdb: { on: false, modele: 1, surface: 5 }, releve: { on: false, fam: 'gaz', modele: 93 }, ecsMixte: false, ...o
});
const avecPoele = { appoint: { on: true, gen: 42 } }; // le poêle à bûches reste en complément du système principal
const variantes = {
  '1-aujourdhui-poele-seul': ch({}),
  '2-radiateurs-electriques-inertie': ch({ fam: 'joule', modele: 2, ...avecPoele }),
  '3-pac-air-air': ch({ fam: 'pacaa', modele: 3, ...avecPoele }),
  '4-pac-air-eau': ch({ fam: 'pacae', modele: 7, emIdx: 0, haute: true, ...avecPoele })
};

const base = json ? parseState(readFileSync(fichier, 'utf8')) : etatDepuisXml(st);
const actuel = compute(toEngine(base), { date: '2026-10-26' }).result;
console.log('saisie telle quelle'.padEnd(36), `EP ${actuel.energie.kwhEpM2} ${actuel.energie.classe} | finale ${actuel.classeFinale}`);
for (const [nom, c] of Object.entries(variantes)) {
  const S = structuredClone(base);
  S.ch = [c];
  S.mode = 'avance';
  const r = compute(toEngine(S), { date: '2026-10-26' }).result;
  console.log(nom.padEnd(36), `EP ${r.energie.kwhEpM2} ${r.energie.classe} | GES ${r.climat.kgCo2M2} ${r.climat.classe} | finale ${r.classeFinale} | 2027 : ${r.energie.kwhEpM2_2027} ${r.energie.classe2027}`);
  writeFileSync(`${sortie}/${nom}.json`, serialize(S, new Date('2026-10-26T12:00:00')));
}
