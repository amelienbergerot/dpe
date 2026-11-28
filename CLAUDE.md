# Estimateur DPE Maison

Application web (fichier HTML unique) qui estime le DPE d'une maison individuelle avec le moteur Open3CL
(`@open3cl/engine`, méthode 3CL-DPE 2021, coefficient élec 1,9 depuis le 01/01/2026, 1,7 au 01/01/2027). Estimation indicative, sans valeur légale.
Présentation et usage : `README.md`. Règles de travail (tickets, commits, tests) : `cadre.txt` ; les tickets sont les issues GitHub du dépôt (voir « Agent skills »).
**Aucun chiffre (nombre de tests, précision, versions) n'est recopié dans ce fichier** : ils se lisent dans la sortie de `npm test`, `npm run validate`,
`package.json` et `validation/README.md` (un test de `test/docs.test.mjs` veille à ce qu'ils ne reviennent pas).

## Démarrage (Node : voir `engines` de `package.json`)
    npm install                   # (npm ci en procédure de livraison : le lockfile fige esbuild et jsdom)
    npm run build                 # -> dist/estimateur-dpe.html (bundle esbuild + app/app.html + polices), dist/ n'est pas versionné
    npm test                      # unitaires + interface jsdom (node:test) ; reconstruit dist/ avant ; npm run test:coverage pour la couverture
    npm run validate              # DPE réels : XML Open3CL (fixtures dans refs/) + mode simple sur l'open data ADEME ; npm run validate:update pour changer les baselines
    npm run validate:hors-echantillon   # rejoue par numéros 1000 maisons ADEME hors calibration (réseau)
    npm run lint                  # ESLint (variables inutilisées, blocs vides…) ; npm run format:check / npm run format : Prettier (JS hors app/app.html)
    npm run deploy                # tests + build + archive releases/estimateur-dpe-<version>-<date>.zip
    git clone --depth 1 https://github.com/Open3CL/engine refs/open3cl-engine   # fixtures de validation (non versionnées)

## Architecture
- `src/zones.mjs` : code postal / département -> zone climatique H1a..H3 ; `altitudesPossibles(zone)` (pas de « > 800 m » en H1a, H2a, H2b).
- `src/builder.mjs` : état « moteur » (vocabulaire simple) -> objet DPE ADEME attendu par le moteur (parois, baies, ponts thermiques générés depuis la géométrie,
  ventilation, chauffage multi-installations et générateurs secondaires, ECS multiples, photovoltaïque, climatisation, U saisis).
- `src/form.mjs` : logique du formulaire sans DOM : catalogues `FAM` / `ECS_FAM` / `JOULE` / `EAU_EM` (légende des ids en tête de fichier), état par défaut `SAMPLE()` (maison détaillée, mode avancé) et `defaultState()` (exemple en mode simple), `toEngine(S)`, `validate(S)` (dont les `BORNES` de plausibilité).
- `src/simple.mjs` : mode simple : réponses simples (`S.simple`) -> murs, planchers, toiture, fenêtres par façade, ventilation, mitoyenneté (`applySimple`).
- `src/ponts.mjs` : ponts thermiques saisissables (`S.ponts` : null = déduits de la géométrie, sinon liste liaison / mur / élément / longueur / k) : validation, copie depuis un DPE calculé, nettoyage à la suppression d'un élément.
- `src/hypotheses.mjs` : mode simple, réponses « je ne sais pas » -> valeurs possibles selon l'année de construction (répartition des qualités d'isolation de l'open data ADEME) -> fourchette automatique (`incertitudesEffectives`).
- `src/calibrage.mjs` : **fichier généré** (`node validation/calibrage_analyse.mjs --module=src/calibrage.mjs`, données collectées par `validation/calibrage_collecte.mjs` sur un gros échantillon ADEME) : quantiles EP réel / EP de l'outil selon le nombre de réponses « je ne sais pas » ; `fourchetteCalibree` (dans `hypotheses.mjs`) les applique au résultat central. Ne pas modifier à la main.
- `src/aides.mjs` : aides à la saisie (une par section du formulaire, texte brut : à quoi cela sert, où trouver l'information, procédure, points de vigilance) ; affichées par `aide(id)` dans `app/app.html`. Mettre l'aide à jour quand un champ de la section change (`test/aides.test.mjs`).
- `src/export_xml.mjs` + `src/schema_dpe_xsd.json` : export du DPE calculé au format XML du modèle de données DPE 2.6 de l'ADEME ; **estimation non officielle** (`reference_interne_projet` = ESTIMATION-date, aucune identité de diagnostiqueur ni identifiant de logiciel inventé, non déposable à l'observatoire). `schema_dpe_xsd.json` est extrait du XSD officiel (dépôt public GitLab observatoire-dpe, licence ouverte 2.0) par `tools/extraire_xsd.py` ; `tools/valider_xsd.py` valide un XML contre le XSD (python + lxml dans `refs/venv`, XSD dans `refs/observatoire-dpe`).
- Rapport imprimable (« Exporter en PDF », T-0074) : `app/app.html` (`construireRapport`, événement `beforeprint`) assemble, à partir du formulaire affiché et du panneau de résultats, un `#rapport` (résultats + saisie complète, sans maquette 3D ni commandes) que la feuille `@media print` isole ; le PDF est celui du navigateur (« Enregistrer au format PDF »), aucune dépendance. `node tools/capture_ecran.mjs --pdf=<fichier>` en produit un par Chrome (contrôle visuel).
- `src/installations.mjs` : installation de chauffage supplémentaire par défaut (mode avancé : bouton d'ajout ; mode simple : « une partie de la maison est chauffée par une autre installation »).
- `src/actions.mjs` : actions de l'interface sur l'état (ajout / suppression d'éléments avec décalage des rattachements, effets d'un changement de liste) : fonctions pures testées.
- `src/compute.mjs` : `compute(state, {date})` (mode `set_bug_for_bug_compat`, inertie, `calcul_3cl`, erreurs explicites) et `summarize(dpe, date)` : avec une date, l'EP et l'étiquette principaux suivent le coefficient de l'électricité en vigueur ; sans date, coefficient du moteur (1,9), indépendant de l'horloge.
- `src/horloge.mjs` : **seul** point de lecture de la date du jour (locale, pas UTC), remplaçable par `globalThis.__DPE_DATE__` (tests, simulations). Ne jamais appeler `new Date()` ailleurs.
- `src/deperditions.mjs` : déperditions (W/K) par élément = b × U × surface, k × longueur pour les ponts ; leur somme égale celle du moteur (test). `src/maison3d.mjs` : maquette 3D (faces, éclaté, projection, arêtes des ponts) sans DOM.
- `src/uncertainty.mjs` : champs incertains (`S.incertitudes`, bouton ≈) -> fourchette d'EP / GES, probabilités d'étiquette, champs influents.
- `src/reglementation.mjs` : jalons datés du coefficient électricité (2,3 / 1,9 / 1,7), interdictions de location (G 2025, F 2028, E 2034), `pire(a, b)` ; sources citées en tête.
- `src/persist.mjs` : localStorage (`lireStockage` distingue absent / ok / illisible / indisponible ; une sauvegarde illisible est copiée sous une clé de secours), export / import JSON défensif et versionné.
- `src/engine-entry.mjs` : point d'entrée du bundle navigateur (global `Open3CL`) : tout ce que l'UI utilise doit y être ré-exporté.
- `app/app.html` : interface (rendu, événements, panneaux de résultats). Marqueurs remplacés au build : `/*__BUNDLE__*/` (moteur), `/*__POLICES__*/` (`app/fonts/`), `{{JETONS}}` (chiffres du pied de page lus dans `validation/`), `__CSP__` (politique de sécurité avec empreintes des scripts).
- `roundtrip.mjs` + `roundtrip_lib.mjs` : rejouent de vrais DPE (XML) en les convertissant en état builder (`dpeToState`) ; variantes A (toutes les entrées du DPE), B (ponts du DPE), **C (entrées que le formulaire peut produire : `projeterSurFormulaire`)** ; `validation/` compare à des baselines.
- `validation/` : `run.mjs`, `compare.mjs` (seuils), `ademe.mjs` / `ademe_lib.mjs` / `ademe_run.mjs` (mode simple vs open data ADEME), `hors_echantillon.mjs` (rejeu par identifiants), `couverture.mjs` (fourchettes), `calibrage_collecte.mjs` / `calibrage_analyse.mjs` (calibrage de la fourchette du mode simple, T-0067), README = résultats et analyse.
- `tools/` : `zip.mjs` (écriture ZIP sans dépendance), `engine_checks/` (contrôles du moteur seul), `minimiser_ademe.mjs` et `fetch_ademe_ids.mjs` (données ADEME), `fetch_fonts.mjs` (polices), `ovh.htaccess` (en-têtes HTTP de la production, envoyé par `.github/workflows/deploy.yml`, T-0079), `capture_ecran.mjs` (capture Chrome par DevTools : `--mobile`, `--sombre`, `--largeur`, `--mesure` = débordement horizontal, `--clic=`, `--vers=`, `--pdf=` (rapport imprimable) ; sert au contrôle visuel mobile / bureau).
- `dpe_reels/` : corpus (README = sources, licences, limites, minimisation). `node fetch_ademe_opendata.mjs [n] [depuis]` récupère des maisons de l'open data ADEME.
- `scratch_debug/` : scripts de diagnostic jetables (README = index ; analyses citées dans les tickets).
- `audit/` : rapport d'audit technique du 2026-10-20 ; chaque recommandation a un ticket (T-0036 à T-0056).
- `docs/agents/` : conventions des skills : les tickets sont les issues de `amelienbergerot/dpe` dans le Project dpe (`issue-tracker.md`), étiquettes de tri (`triage-labels.md`), documents de domaine (`domain.md`).

## Résultats de validation
Voir `validation/README.md` (tableau des variantes A / B / C sur les DPE XML d'Open3CL, mode simple sur l'open data ADEME). La précision que l'interface peut réellement atteindre est celle de la **variante C**. Les chiffres du pied de page de l'appli sont lus au build dans `validation/baseline.json` et `validation/ademe_hors_echantillon.json`.
Exclus de la validation XML : générateurs génériques, ECS et chauffage en configuration complexe. Solaire thermique non géré.

## Pièges connus
- Moteur : `presence_joint` non défini = « sans joints » ; `tv_rendement_distribution_ch_id` requis pour émetteurs « sans réseau » ; `pn` par défaut = 1,2·GV·(19−tbase)/0,95³ ; la méthode de saisie 2 (puissance) ne change rien si `pn` est déjà fourni.
- Le moteur change presque chaque jour : version **exacte** épinglée ; `test/contrat_moteur.test.mjs` échoue en nommant le champ manquant si une mise à jour déplace une sortie lue par l'application.
- Inertie : plancher bas « non isolé » ou ITE = lourd, « inconnu » = jamais lourd (donc « non isolé » peut battre « je ne sais pas ») ; plancher « ITE » = isolant en sous-face (libellés de l'interface alignés).
- Drapeau XML `paroi_ancienne` (enduit isolant) : pas toujours appliqué par le logiciel d'origine ; le roundtrip choisit la variante la plus proche du DPE (`resoudreEnduit`). Valeur par défaut du formulaire : pas d'enduit.
- Altitude « > 800 m » impossible en H1a, H2a, H2b ; ids d'énergie / de générateurs : toujours vérifier dans `enums.js` (`test/catalogues.test.mjs`).
- Windows : les fichiers sont en CRLF dans l'arbre de travail (avertissements git « LF will be replaced » sans conséquence). Les scripts écrits par heredoc shell perdent les antislashs : utiliser l'outil d'écriture de fichiers.
- Les tests d'interface lisent `dist/estimateur-dpe.html` : `npm test` le reconstruit (`pretest`) ; pour lancer un seul fichier, faire `npm run build` avant. Ils attendent le repos de la page (`<html data-occupe>`, `test/ui_helpers.mjs`), jamais un délai fixe ; leur date est fixée par `window.__DPE_DATE__`.
- La CSP de la page autorise uniquement les scripts dont l'empreinte est calculée au build : pas de gestionnaire d'événement en ligne (`onclick=`…), pas de ressource externe.
- Ajouter un champ à l'interface : il doit exister dans `toEngine` ET être pris en compte par la validation (variante C : retirer de `HORS_FORMULAIRE` si le formulaire sait désormais le produire).

## Pistes (voir les issues ouvertes : `gh issue list`)
- Générateurs « génériques » et PAC hybrides non proposés dans l'interface (décision T-0016). Les ponts thermiques du mode simple ont été analysés (T-0023) : rien à corriger par défaut.
- Interface mobile (T-0001) : testée en émulation Chrome (390 px, 320 px, tablette, thème sombre), pas sur un vrai téléphone. Tout le CSS mobile est sous `@media (max-width:959px)` : la mise en page de bureau doit rester identique au pixel (comparer des captures `tools/capture_ecran.mjs` avant / après).
- Suivi du projet d'assouplissement des interdictions de location (T-0022) et de l'arrêté du 11 juin 2026 (T-0031).
- Historique Git : le premier commit contient des coordonnées GPS du corpus ADEME (open data, Licence Ouverte 2.0 ; retirées depuis, T-0045), gardées. Les XML de l'observatoire (`dpe_reels/xml_ademe/*.xml`, adresses) ont été retirés de tout l'historique avant la publication sur GitHub (T-0077) : ne jamais les committer.

## Agent skills

### Issue tracker

GitHub Issues de `amelienbergerot/dpe`, dans le Project dpe, titrées `T-NNNN: ...`. Le travail arrive par une pull request qui ferme son issue (`Closes #N`). Voir `docs/agents/issue-tracker.md`.

### Triage labels

Les cinq rôles par défaut, en étiquettes GitHub. Voir `docs/agents/triage-labels.md`.

### Domain docs

Un seul contexte : `GLOSSARY.md` et `docs/adr/` à la racine (créés quand un terme ou une décision se fixe). Voir `docs/agents/domain.md`.
