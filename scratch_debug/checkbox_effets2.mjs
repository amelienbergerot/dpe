import { SAMPLE, toEngine, validate, FAM } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
const run = (S) => { const e = validate(S); if (e) return 'invalide: ' + e; try { const st = toEngine(S); const r = compute(st); return r.result.energie.kwhEpM2 + '/' + r.result.climat.kgCo2M2; } catch (x) { return 'erreur ' + x.message.slice(0, 80); } };
const t = (nom, prep, p, vals = [false, true]) => { console.log(nom.padEnd(40), vals.map((v) => { const S = SAMPLE(); prep?.(S); const k = p.split('.'); let o = S; for (const x of k.slice(0, -1)) o = o[x]; o[k.at(-1)] = v; return run(S); }).join('  |  ')); };
const g = FAM.find((f) => f.k === 'gaz'); console.log('gaz ids', g.ids.slice(0, 12).join(','), '...');
for (const m of g.ids.slice(0, 10)) { t('ventouse gaz modele ' + m, (S) => { S.ch[0].modele = m; }, 'ch.0.ventouse'); t('hors gaz modele ' + m, (S) => { S.ch[0].modele = m; }, 'ch.0.hors'); }
t('reg joule interm 1', (S) => { S.ch[0].fam = 'joule'; S.ch[0].modele = 0; S.ch[0].interm = 1; }, 'ch.0.reg');
for (let m = 0; m < 4; m++) t('reg joule modele ' + m, (S) => { S.ch[0].fam = 'joule'; S.ch[0].modele = m; }, 'ch.0.reg');
const pe = FAM.find((f) => f.k === 'pacae'); t('releve PAC air/eau', (S) => { S.ch[0].fam = 'pacae'; S.ch[0].modele = pe.ids[0]; }, 'ch.0.releve.on');
t('clim', null, 'clim.on'); console.log(JSON.stringify(SAMPLE().clim), JSON.stringify(SAMPLE().veranda));
t('veranda', null, 'veranda.on');
