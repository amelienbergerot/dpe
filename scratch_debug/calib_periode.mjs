// T-0067 : fourchette calibrée par scénario x période (quantiles de EP ADEME / centre) : couverture par segment sur l'ensemble de contrôle.
import fs from 'node:fs';
const recs = fs.readdirSync('refs/calibrage').filter((f) => /^s\d+\.jsonl$/.test(f)).flatMap((f) => fs.readFileSync(`refs/calibrage/${f}`, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)));
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const train = recs.filter((r) => hash(r.id) % 2 === 0), test = recs.filter((r) => hash(r.id) % 2 === 1);
const quant = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const groupe = { 'avant 1948': 'avant 1975', '1948-1974': 'avant 1975', '1975-1977': '1975-2000', '1978-1982': '1975-2000', '1983-1988': '1975-2000', '1989-2000': '1975-2000', '2001-2005': 'après 2000', '2006-2012': 'après 2000', '2013-2021': 'après 2000', 'après 2021': 'après 2000' };
for (const [nom, cle] of [['scénario seul', () => 'x'], ['scénario x période (10)', (r) => r.periode], ['scénario x période (3 groupes)', (r) => groupe[r.periode]]]) {
  const sc = 'aveugle';
  const tab = {};
  for (const r of train) (tab[cle(r)] ??= []).push(r.ref / r.sc[sc].centre);
  const f = {};
  for (const [k, a] of Object.entries(tab)) f[k] = [quant(a, 0.1), quant(a, 0.9)];
  const seg = {};
  let ok = 0;
  const larg = [];
  for (const r of test) {
    const [lo, hi] = f[cle(r)] ?? [0, 99];
    const c = r.sc[sc].centre;
    const dedans = r.ref >= c * lo && r.ref <= c * hi;
    if (dedans) ok++;
    larg.push(hi - lo);
    for (const [k, v] of Object.entries({ periode: r.periode, energie: r.energie, zone: r.zone, surface: r.surface < 80 ? '<80' : r.surface < 130 ? '80-130' : '>=130' })) {
      const e = (seg[`${k} = ${v}`] ??= { n: 0, ok: 0 });
      e.n++;
      if (dedans) e.ok++;
    }
  }
  const taux = Object.entries(seg).filter(([, e]) => e.n >= 300).map(([k, e]) => [k, 100 * e.ok / e.n]);
  const pire = taux.sort((a, b) => a[1] - b[1]).slice(0, 3).map(([k, t]) => `${k} ${t.toFixed(0)} %`).join(' ; ');
  console.log(nom.padEnd(32), `couverture ${(100 * ok / test.length).toFixed(1)} % | largeur médiane ${(100 * quant(larg, 0.5)).toFixed(0)} % | plus mal couverts : ${pire}`);
}
