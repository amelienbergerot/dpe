// T-0032 : effet de chaque case à cocher sur le calcul (EP kWh/m²/an), de part et d'autre.
import { SAMPLE, toEngine, validate, FAM, ECS_FAM } from '../src/form.mjs';
import { compute } from '../src/compute.mjs';
const ep = (S) => { const e = validate(S); if (e) return 'invalide: ' + e; try { const r = compute(toEngine(S)).result; return r.energie.kwhEpM2 + '/' + r.climat.kgCo2M2; } catch (x) { return 'erreur ' + x.message.slice(0, 60); } };
const set = (S, p, v) => { const k = p.split('.'); let o = S; for (const x of k.slice(0, -1)) o = o[x]; o[k.at(-1)] = v; return S; };
const cas = (nom, prep, p) => {
  const a = SAMPLE(); prep?.(a); set(a, p, false);
  const b = SAMPLE(); prep?.(b); set(b, p, true);
  const ea = ep(a), eb = ep(b);
  console.log(`${eb === ea ? 'SANS EFFET' : 'ok        '} ${nom.padEnd(34)} off=${ea}  on=${eb}`);
};
const fam = (S, k, m) => { S.ch[0].fam = k; if (m != null) S.ch[0].modele = m; };
cas('murs.0.enduit', null, 'murs.0.enduit');
cas('baies.0.vir', null, 'baies.0.vir');
cas('vent.traversant', null, 'vent.traversant');
cas('ch.0.haute (gaz+eau)', null, 'ch.0.haute');
cas('ch.0.reg (joule)', (S) => fam(S, 'joule', 0), 'ch.0.reg');
cas('ch.0.ventouse (gaz)', null, 'ch.0.ventouse');
cas('ch.0.hors (gaz)', null, 'ch.0.hors');
cas('ch.0.appoint.on', null, 'ch.0.appoint.on');
cas('ch.0.sdb.on (+appoint)', (S) => { S.ch[0].appoint.on = true; }, 'ch.0.sdb.on');
cas('ch.0.releve.on (PAC eau)', (S) => { const f = FAM.find((x) => x.k === 'pacea'); if (f) fam(S, f.k, f.ids[0]); }, 'ch.0.releve.on');
cas('pv.on', null, 'pv.on');
cas('clim.on', null, 'clim.on');
cas('veranda.on', null, 'veranda.on');
cas('ch.0.ecsMixte', null, 'ch.0.ecsMixte');
cas('ecs.pieces (ECS séparée)', (S) => { S.ch[0].ecsMixte = false; }, 'ecs.pieces');
cas('ecs.hors (ECS séparée)', (S) => { S.ch[0].ecsMixte = false; }, 'ecs.hors');
console.log('FAM:', FAM.map((f) => f.k).join(','));
