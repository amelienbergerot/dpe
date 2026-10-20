# T-0014 — Script d'archive de déploiement en production

- **Statut :** DONE
- **Priorité :** P1
- **Dépendances :** T-0012 (les tests sont lancés avant l'archive)

## Contexte / pourquoi
Demande utilisateur : un script qui génère une archive contenant tout ce qu'il faut déployer en production sur son site.

## Approche
`node package_deploy.mjs` : lance `npm test`, reconstruit `dist/estimateur-dpe.html` (`build_app.mjs`), puis écrit `releases/estimateur-dpe-<version>-<date>.zip` contenant `estimateur-dpe/index.html` (application autonome, moteur inclus), `LISEZMOI.txt` (version, date, commit, version du moteur, mode d'emploi) et `SHA256SUMS.txt`. ZIP écrit par `tools/zip.mjs` (zéro dépendance, reproductible). `--skip-tests` pour passer les tests.

## Critères d'acceptation
- Archive générée, ouvrable par l'extracteur Windows, `index.html` identique octet pour octet à `dist/estimateur-dpe.html`. ✔
- L'archive n'est pas versionnée (`releases/` dans `.gitignore`). ✔
- Le writer ZIP est testé (aller-retour, reproductibilité, chemins dangereux). ✔ (`test/zip.test.mjs`)

## Journal
- 2026-10-20 : ticket créé et terminé. 72 tests verts. Archive de 0,46 Mo.

## Décisions / tests / problèmes
- Le site de l'utilisateur est inconnu (type de serveur, chemin) : l'archive contient un dossier `estimateur-dpe/` à poser où on veut, sans écraser un `index.html` existant à la racine.
- L'application charge la police depuis Google Fonts (seul appel réseau) ; si l'on veut un déploiement 100 % autonome (RGPD), embarquer la police : idée à évaluer.
- Non fait : envoi automatique sur le serveur (SFTP/rsync) — dépend de l'accès à l'hébergement.
