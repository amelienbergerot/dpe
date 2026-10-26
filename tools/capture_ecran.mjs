// Capture d'écran de la page construite dans Chrome (émulation d'un écran de téléphone ou de bureau, thème clair ou sombre), par le protocole DevTools.
//   node tools/capture_ecran.mjs [--largeur=390] [--hauteur=844] [--mobile] [--sombre] [--pleine-page] [--clic=<sélecteur>]... [--ouvrir=<sélecteur : ouvre les <details> qui le contiennent>] [--vers=<sélecteur à faire défiler>] [--clip=<sélecteur : capture seulement cet élément>] [--stockage=<export .json à charger comme sauvegarde locale>] [--texte=<sélecteur> : affiche son texte] [--mesure] [--sortie=refs/capture.png] [fichier.html]
// --pdf=<fichier> : écrit le rapport imprimable (PDF) au lieu d'une capture.
// --mesure : affiche la largeur de défilement du document (un débordement horizontal est un défaut) et la liste des éléments qui dépassent à droite.
// Dépend de Chrome installé (variable CHROME pour le chemin) ; sert au contrôle visuel de l'interface, pas aux tests automatiques.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const opt = (nom, defaut) =>
  args
    .find((a) => a.startsWith(`--${nom}=`))
    ?.split('=')
    .slice(1)
    .join('=') ?? defaut;
const drapeau = (nom) => args.includes(`--${nom}`);
const fichier = args.find((a) => !a.startsWith('--')) ?? 'dist/estimateur-dpe.html';
const largeur = Number(opt('largeur', 1280)),
  hauteur = Number(opt('hauteur', 900));
const sortie = opt('sortie', 'refs/capture.png');
const chrome =
  process.env.CHROME ??
  [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium'
  ].find((p) => fs.existsSync(p));
if (!chrome) throw new Error('Chrome introuvable (variable CHROME)');

const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'dpe-chrome-'));
const proc = spawn(chrome, ['--headless=new', '--disable-gpu', '--remote-debugging-port=0', `--user-data-dir=${profil}`, '--no-first-run', 'about:blank'], {
  stdio: ['ignore', 'ignore', 'pipe']
});
const urlWs = await new Promise((resolve, reject) => {
  let tampon = '';
  proc.stderr.on('data', (d) => {
    tampon += d;
    const m = /DevTools listening on (ws:\/\/\S+)/.exec(tampon);
    if (m) resolve(m[1]);
  });
  proc.on('exit', () => reject(new Error('Chrome s’est arrêté : ' + tampon.slice(-300))));
});
const port = new URL(urlWs).port;
const cibles = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
const ws = new WebSocket(cibles.find((c) => c.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let n = 0;
const attentes = new Map();
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && attentes.has(m.id)) {
    attentes.get(m.id)(m);
    attentes.delete(m.id);
  }
});
const cdp = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++n;
    attentes.set(id, (m) => (m.error ? reject(new Error(m.error.message)) : resolve(m.result)));
    ws.send(JSON.stringify({ id, method, params }));
  });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

try {
  await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: largeur, height: hauteur, deviceScaleFactor: drapeau('mobile') ? 2 : 1, mobile: drapeau('mobile') });
  if (drapeau('mobile')) await cdp('Emulation.setTouchEmulationEnabled', { enabled: true });
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: drapeau('sombre') ? 'dark' : 'light' }] });
  const stockage = opt('stockage');
  if (stockage) {
    const brut = fs.readFileSync(stockage, 'utf8');
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('dpe-maison-v1', ${JSON.stringify(brut)}); } catch (e) {}` });
  }
  await cdp('Page.navigate', { url: pathToFileURL(path.resolve(fichier)).href });
  await dormir(2500);
  const evaluer = async (expression) => (await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;
  for (const clic of args.filter((a) => a.startsWith('--clic=')).map((a) => a.slice(7))) {
    await evaluer(`document.querySelector(${JSON.stringify(clic)})?.click()`);
    await dormir(1200);
  }
  const ouvrir = opt('ouvrir');
  if (ouvrir) {
    await evaluer(
      `document.querySelectorAll(${JSON.stringify(ouvrir)}).forEach((e) => { let d = e.closest('details'); while (d) { d.open = true; d = d.parentElement?.closest('details'); } })`
    );
    await dormir(300);
  }
  const texte = opt('texte');
  if (texte)
    console.log(
      'texte :',
      await evaluer(
        `document.querySelector(${JSON.stringify(texte)})?.textContent.split(new RegExp('[ ' + String.fromCharCode(9, 10, 13) + ']+')).join(' ').slice(0, 400)`
      )
    );
  const vers = opt('vers');
  if (vers) {
    await evaluer(`document.querySelector(${JSON.stringify(vers)})?.scrollIntoView({ block: 'start' })`);
    await dormir(600);
  }
  if (drapeau('mesure')) {
    console.log(
      await evaluer(
        `(() => { const d = document.documentElement; const l = innerWidth; const trop = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > l + 1 && getComputedStyle(e).position !== 'fixed'; }).slice(0, 12).map((e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + '.' + String(e.className).split(' ')[0] + ' droite=' + Math.round(e.getBoundingClientRect().right)); return 'viewport ' + l + ' | défilement horizontal ' + d.scrollWidth + ' | hauteur ' + d.scrollHeight + '\\n' + (trop.join('\\n') || 'aucun élément ne dépasse'); })()`
      )
    );
  }
  const pdf = opt('pdf');
  if (pdf) {
    // rapport imprimable (T-0074) : beforeprint n'est pas émis par printToPDF, on le déclenche comme le ferait le navigateur
    await evaluer("window.dispatchEvent(new Event('beforeprint'))");
    const { data: contenu } = await cdp('Page.printToPDF', { printBackground: true, preferCSSPageSize: true });
    await evaluer("window.dispatchEvent(new Event('afterprint'))");
    fs.mkdirSync(path.dirname(pdf), { recursive: true });
    fs.writeFileSync(pdf, Buffer.from(contenu, 'base64'));
    console.log('pdf :', pdf);
  }
  if (!pdf) {
    const haut = drapeau('pleine-page') ? await evaluer('document.documentElement.scrollHeight') : hauteur;
    if (drapeau('pleine-page'))
      await cdp('Emulation.setDeviceMetricsOverride', {
        width: largeur,
        height: Math.min(haut, 12000),
        deviceScaleFactor: drapeau('mobile') ? 2 : 1,
        mobile: drapeau('mobile')
      });
    await dormir(300);
    const clip = opt('clip');
    const zone = clip
      ? await evaluer(
          `(() => { const e = document.querySelector(${JSON.stringify(clip)}); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: r.height, scale: 1 }; })()`
        )
      : null;
    const { data } = await cdp('Page.captureScreenshot', zone ? { format: 'png', clip: zone, captureBeyondViewport: true } : { format: 'png' });
    fs.mkdirSync(path.dirname(sortie), { recursive: true });
    fs.writeFileSync(sortie, Buffer.from(data, 'base64'));
    console.log('capture :', sortie);
  }
} finally {
  ws.close();
  proc.kill();
  await dormir(300);
  fs.rmSync(profil, { recursive: true, force: true, maxRetries: 5 });
}
