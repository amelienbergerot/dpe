import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { xmlParser } from '@open3cl/engine/utils.js';
import { zoneFromCode } from '../../src/zones.mjs';
const dir = process.argv[2];
let n = 0,
  ok = 0;
const bad = {};
for (const f of readdirSync(dir).filter((x) => x.endsWith('.xml'))) {
  const d = xmlParser.parse(readFileSync(join(dir, f), 'utf8')).dpe;
  const cp =
    d.administratif?.geolocalisation?.adresses?.adresse_bien?.code_postal_brut ?? d.administratif?.geolocalisation?.adresses?.adresse_bien?.ban_postcode;
  const z = Number(d.logement?.meteo?.enum_zone_climatique_id);
  if (!cp || !z) continue;
  n++;
  const pred = zoneFromCode(String(cp).padStart(5, '0'));
  if (pred === z) ok++;
  else {
    const k = String(cp).padStart(5, '0').slice(0, 2) + ':' + pred + '->' + z;
    bad[k] = (bad[k] || 0) + 1;
  }
}
console.log(`concordance département/zone : ${ok}/${n}`);
console.log(JSON.stringify(bad));
