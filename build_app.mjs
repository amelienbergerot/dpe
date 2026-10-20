// Assemble app/app.html + bundle du moteur -> dist/estimateur-dpe.html (fichier unique)
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
mkdirSync('dist', { recursive: true });
execSync(`npx esbuild src/engine-entry.mjs --bundle --platform=browser --format=iife --global-name=Open3CL --minify --define:import.meta.url='"file:///open3cl/engine.js"' --outfile=dist/engine.bundle.js`, { stdio: 'inherit' });
const bundle = readFileSync('dist/engine.bundle.js', 'utf8').replace(/<\/script/gi, '<\\/script');
const html = readFileSync('app/app.html', 'utf8').replace('/*__BUNDLE__*/', () => bundle);
writeFileSync('dist/estimateur-dpe.html', html);
console.log('dist/estimateur-dpe.html', (html.length / 1e6).toFixed(2), 'Mo');
