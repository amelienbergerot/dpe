// T-0048 : l'échantillon hors calibration se rejoue par identifiants (audit R-13).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { recupererParIdentifiants } from '../tools/fetch_ademe_ids.mjs';

const ids = JSON.parse(readFileSync('validation/ademe_hors_echantillon_ids.json', 'utf8'));
const calibration = readFileSync('dpe_reels/ademe_opendata/maisons_2026-01-01_200.jsonl', 'utf8')
  .trim()
  .split('\n')
  .map((l) => JSON.parse(l).numero_dpe);

test('liste d’identifiants : 1000 numéros distincts, bien formés, sans recouvrement avec le corpus de calibration versionné', () => {
  assert.equal(ids.ids.length, 1000);
  assert.equal(new Set(ids.ids).size, 1000);
  for (const i of ids.ids) assert.match(i, /^\d{4}E\d{7}[A-Z]$/);
  const calib = new Set(calibration);
  assert.equal(ids.ids.filter((i) => calib.has(i)).length, 0);
  assert.match(ids.description, /hors calibration/);
});

test('résultat publié : cohérent avec la liste (nombre de lignes) et avec le pied de page', () => {
  const publie = JSON.parse(readFileSync('validation/ademe_hors_echantillon.json', 'utf8'));
  assert.equal(publie.resume.lignes, ids.ids.length);
  assert.ok(publie.resume.convertibles > 500 && publie.resume.convertibles <= publie.resume.lignes);
});

test('récupération par identifiants : lots de 40, ordre de la liste conservé, champs privés retirés, manquants comptés', async () => {
  const demandes = [];
  const base = Array.from({ length: 95 }, (_, k) => `2600E${String(1000000 + k)}A`);
  const fetchImpl = async (url) => {
    const qs = decodeURIComponent(new URL(url).searchParams.get('qs'));
    const lot = [...qs.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
    demandes.push(lot.length);
    // le serveur répond dans le désordre et ne connaît pas le numéro n° 7
    const results = lot
      .filter((x) => x !== base[7])
      .reverse()
      .map((numero_dpe) => ({ numero_dpe, _geopoint: '47.2,-1.5', nom_commune_ban: 'X', code_postal_ban: '44100', conso: 1 }));
    return { ok: true, json: async () => ({ results }) };
  };
  const { lignes, manquants } = await recupererParIdentifiants(base, { fetchImpl });
  assert.deepEqual(demandes, [40, 40, 15]);
  assert.equal(lignes.length, 94);
  assert.equal(manquants, 1);
  assert.deepEqual(
    lignes.map((l) => l.numero_dpe),
    base.filter((x) => x !== base[7]),
    'ordre de la liste'
  );
  assert.deepEqual(Object.keys(lignes[0]).sort(), ['code_postal_ban', 'conso', 'numero_dpe']);
  await assert.rejects(recupererParIdentifiants(base, { fetchImpl: async () => ({ ok: false, status: 503 }) }), /HTTP 503/);
});
