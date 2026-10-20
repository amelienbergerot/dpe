# Rapport d'audit technique — Estimateur DPE Maison

## 0. Contexte de l'audit

| | |
|---|---|
| Commit | `af8c9f94bf23269afcf31adbc8208b3aa40435d1` (T-0035) |
| Branche | `main` |
| Arbre de travail | `?? prompt-audit.md` (seul fichier non suivi au départ ; `audit/` ajouté par cet audit) |
| Date | 2026-10-20, début 21:19:36 +02:00 |
| Environnement | Windows 11 Pro, Node v24.12.0, npm 11.7.0 |
| Méthode | Lecture directe du dépôt. Toute commande qui écrit (tests -> `pretest` build vers `dist/`, validation -> `refs/`) a tourné sur une **copie** (`git archive HEAD` + `node_modules` + fixtures) dans le scratchpad de session. Aucun fichier du projet n'a été modifié en dehors de `audit/`. |

**Remarque sur la consigne.** La section 22 du prompt décrit un « jeu de simulation de réseau électrique » et cite `grid-zero-synthese.md`. Ce fichier n'existe pas ici (`ls grid-zero*` : absent ; aucun fichier suivi ne contient « grid »). Le prompt vient manifestement d'un autre projet. La section est **non applicable**. Ses critères transposables (séparation calcul/présentation, déterminisme, sauvegardes, évolution du modèle) sont traités pour l'estimateur DPE.

Notes détaillées et preuves : `audit/observations.md` (OBS-001 à OBS-030), `audit/recommendations.md`, `audit/questions.md`, `audit/files-reviewed.md`.

---

## 1. Résumé exécutif

**État général.** Le projet est petit (1 650 lignes de JS dans `src/`, plus 1 004 lignes dans `app/app.html`) et bien découpé : la logique sans DOM est dans `src/`, l'interface dans un seul fichier. Il est très testé : 469 tests passent, et toutes les lignes de `src/` sont couvertes. Il est aussi validé sur de vrais DPE, et ce résultat est reproductible (`npm run validate` redonne exactement la baseline). Les principaux risques sont **fonctionnels** : des saisies plausibles donnent des résultats faux sans aucun message, et une échéance réglementaire tombe dans 73 jours. Le risque technique classique est secondaire.

**Principaux risques**
1. **Chauffage à plusieurs installations : surfaces comptées deux fois** (OBS-019, démontré). On clique sur « Ajouter une installation » sans remplir les surfaces, qui sont vides par défaut : chaque installation chauffe alors 100 % de la maison. L'EP passe de 151 à 301 kWh/m² (C → E) et rien n'est signalé.
2. **Bascule au coefficient 1,7 le 01/01/2027 non gérée** (OBS-021, OBS-026). L'étiquette principale reste calculée à 1,9 quelle que soit la date. Le panneau réglementaire, lui, affichera 1,7 « en vigueur ». Un test lié à l'horloge réelle échouera ce jour-là, et il bloquera `npm run deploy`.
3. **La précision annoncée ne mesure pas l'interface** (OBS-016). Les « 92/102 à ±10 % » sont mesurés via `dpeToState → buildDpe`. Ce chemin fournit au builder des entrées que le formulaire ne sait pas produire (masques, dormant, retour d'isolation, U0, réseau isolé…).
4. **Page HTML sans doctype, charset ni viewport** (OBS-001). Le mode mobile ne s'active pas sur un vrai téléphone, et l'encodage dépend du serveur.
5. **Validation trop permissive** (OBS-020) : fenêtres en nombre négatif, générateur incohérent avec sa famille, année 9999. Tout est calculé sans erreur.

**Principales forces**
- Logique sans DOM testable (`form`, `builder`, `simple`, `persist`, `uncertainty`, `reglementation`).
- Import défensif bien conçu : seules les clés du modèle sont gardées, les chemins d'incertitude sont filtrés contre `__proto__`, la taille est bornée.
- Interface sans XSS : toutes les valeurs passent par `esc()`. Aucun appel réseau à part les polices.
- Validation sur DPE réels avec baselines et seuils de régression, et chiffres du pied de page injectés au build (pas écrits à la main).
- Archive reproductible (zip à date fixe, SHA256).

**Axes d'amélioration** : renforcer `validate()` ; rendre la date injectable et faire basculer l'étiquette selon les jalons ; corriger l'en-tête HTML ; mesurer la précision par le vrai chemin de l'interface ; resynchroniser les docs ; supprimer le code mort.

---

## 2. Statistiques de l'audit (toutes mesurées)

| Mesure | Valeur | Source |
|---|---|---|
| Fichiers suivis | 162 (dont 51 `scratch_debug/`, 35 tickets, 34 fichiers de test) | `git ls-files` |
| `src/*.mjs` | 11 modules, 1 650 lignes (builder 522, form 191, persist 179, uncertainty 181, maison3d 171) | `wc -l` |
| `app/app.html` | 1 004 lignes, 85 312 caractères, 79 lignes > 200 car. (max 802) | awk |
| Tests | 34 fichiers, 4 313 lignes ; **469 tests, 469 réussis, 0 échec, 46,9 s** | `npm test` (copie) |
| Couverture | `src/` : 100 % des lignes ; branches : builder 84,1 %, maison3d 72,3 %, deperditions 79,2 %, total 90,15 %. JS inline de `app.html` non mesuré | `--experimental-test-coverage` |
| Validation XML | 130 maisons, 102 reproductibles ; A : ±10 % 92, même classe 76, à une classe près 100, biais +0,4 % → conforme | `npm run validate` (copie) |
| Validation mode simple | 130/200 convertibles ; ±20 % 69 (53 %), à une étiquette près 111 (85 %), biais −6,12 % → conforme | idem |
| Bundle | 2 206 683 octets ; moteur 2 029 Ko, dont `tv.js` 1 833 Ko ; `src` 55 Ko | esbuild `--metafile` |
| Temps de calcul | `compute()` ≈ 1,4 ms en moyenne (50 itérations) | `demo.mjs` |
| Dépendances | 1 runtime (`@open3cl/engine` 1.9.0 épinglé), 2 dev (esbuild ^0.28.2, jsdom ^29.1.1) ; `npm audit` : 0 vulnérabilité | npm |
| Git | 47 commits, un seul auteur, tous le 2026-10-20 (13:20 → 21:02) ; `.git` 24 Mo | `git log` |

---

## 3. Architecture

| ID | Sévérité | Confiance | Localisation | Constat | Impact | Recommandation |
|---|---|---|---|---|---|---|
| A-1 | ÉLEVÉ | CONFIRMÉ | `roundtrip_lib.mjs` (dpeToState) vs `src/form.mjs` (toEngine) | Deux convertisseurs alimentent `buildDpe` : celui de l'interface (`toEngine`) et celui de la validation (`dpeToState`). Le second utilise ≥ 10 entrées que l'interface ne produit jamais (grep : 0 occurrence dans form.mjs). La validation ne passe donc pas par le code de l'interface. | La précision publiée n'est pas celle de l'interface ; `toEngine` n'est jamais confronté à de vrais DPE | Faire passer la validation par un état formulaire, ou publier une variante « entrées de l'interface » (R-08) |
| A-2 | MOYEN | CONFIRMÉ | `app/app.html:645`, `src/builder.mjs:481`, `src/persist.mjs:149` | La date courante est lue à trois endroits (`new Date().toISOString()`), en UTC, sans être injectable | Calcul non déterministe dans le temps ; tests liés à l'horloge (OBS-026) | Un seul module « horloge » qui renvoie la date locale et puisse être remplacé dans les tests (R-02/R-03) |
| A-3 | INFO | CONFIRMÉ | `src/compute.mjs:33-53` | Remplacement temporaire de `console.*` (état global, restauré dans `finally`) ; garde `compatSet` redondante, car `calcul_3cl` appelle déjà `set_bug_for_bug_compat()` (engine.js:77) | Aucun en synchrone | Rien d'urgent |
| A-4 | INFO | CONFIRMÉ | `src/` | Pas de dépendance circulaire observée : persist → form/uncertainty/simple ; uncertainty → form/simple/compute. Couches claires : formulaire → état moteur → DPE moteur → résumé | — | — |

## 4. Qualité du code

| ID | Sévérité | Confiance | Localisation | Constat | Impact | Recommandation |
|---|---|---|---|---|---|---|
| Q-1 | MOYEN | CONFIRMÉ | `src/form.mjs` (14 lignes > 200 car.), `app/app.html` (79), `roundtrip_lib.mjs` (15, max 711) | Style compressé (clés d'une lettre `k,e,em,off`, plusieurs instructions par ligne), alors que builder et uncertainty sont aérés | Relecture et diffs difficiles sur les catalogues d'ids, qui sont le cœur métier | Prettier + linter, dans un commit dédié (R-15) |
| Q-2 | FAIBLE | CONFIRMÉ | `builder.mjs:241-243` (if vide), `form.mjs:148` (`c0`, `f0` inutilisés), `app.html:469` (`eauOk`), `:712` (`surlignePont=false`) | Code mort, contraire au principe de nettoyage de `cadre.txt` | Bruit, fausses pistes | Supprimer (R-14) |
| Q-3 | FAIBLE | CONFIRMÉ | `builder.mjs:260` | Branche morte (aucun appelant ne fournit la largeur/hauteur des portes) et sans `Number()` (concaténation de chaînes possible) | Latent | Supprimer ou corriger + tester |
| Q-4 | FAIBLE | CONFIRMÉ | `simple.mjs:86` | Commentaire « est, puis ouest » ; le code et l'aide de l'interface disent « ouest, puis est » | Confusion | Corriger |
| Q-5 | FAIBLE | CONFIRMÉ | `app.html:272` vs `form.mjs:98` ; `app.html:472` (3 installations) vs `persist.mjs:12` (`ch: [1, 10]`) | Constante redéfinie, limites divergentes | Dérive | Importer la constante, aligner |
| Q-6 | FAIBLE | CONFIRMÉ | `compute.mjs:91`, `uncertainty.mjs:103`, `reglementation.mjs:46` | « Pire étiquette » écrite trois fois. Les seuils recopiés du moteur sont en revanche couverts par `test/etiquettes.test.mjs:36-37` | Faible | Réutiliser `pire` (R-18) |

## 5. Robustesse

| ID | Sévérité | Confiance | Localisation | Constat | Impact | Recommandation |
|---|---|---|---|---|---|---|
| R-a | **ÉLEVÉ** | CONFIRMÉ (exécuté) | `builder.mjs:291-293`, `form.mjs:134`, `validate()` | 2 installations sans surface → surfaces [100, 100] pour 100 m² ; 1re à 150 → [150, −50]. `validate()` renvoie null | EP doublé (151 → 301, C → E) en un clic | R-01 |
| R-b | MOYEN | CONFIRMÉ (exécuté) | `form.mjs:161-191`, `persist.mjs:27-36,115-121` | Acceptés sans erreur : `nombre = -4` (surface de baie −5,76), `gaz` + modèle 5 (PAC) → C, `sh = 1e7`, `annee = 9999`. Le `min` HTML n'empêche pas de taper une valeur | Résultats absurdes présentés comme valides | R-05 |
| R-c | MOYEN | CONFIRMÉ (lecture) | `app.html:957,959` | Supprimer un plancher ne décale pas les indices de rattachement des murs (contrairement à `del-mur`, l.955) | Ponts thermiques rattachés au mauvais plancher | R-06 |
| R-d | MOYEN | CONFIRMÉ (lecture) | `app.html:280-281,908`, `persist.mjs:137-145` | Sauvegarde locale illisible (format futur, JSON tronqué) → exemple chargé → réécrit au 1er recalcul, sans message | Perte silencieuse de la saisie | R-07 |
| R-e | MOYEN | CONFIRMÉ (lecture) | `app.html:906-913, 798-810` | Saisie invalide ou erreur de calcul : la fourchette déjà programmée ou en cours n'est pas annulée (`rangeRun` inchangé) et finit par s'afficher | Fourchette périmée à côté de « Calcul impossible » | R-10 |
| R-f | FAIBLE | CONFIRMÉ (lecture) | `maison3d.mjs:66-81` | Boucle sur `nombre` de fenêtres sans borne | Onglet bloqué si nombre très grand | R-05 |
| R-g | FAIBLE | CONFIRMÉ (lecture) | `app.html:645` | Date UTC : le 01/01, avant 1 h ou 2 h heure locale, la frise affiche la veille | Statut décalé de quelques heures | R-02 |
| R-h | INFO | CONFIRMÉ | `uncertainty.mjs:93-108` | `evaluer` ignore toute erreur ; les combinaisons concernées sont comptées et affichées comme « ignorées ». Choix assumé, mais il peut masquer un bug du builder | — | Journaliser la cause en mode développement |

## 6. Sécurité

| ID | Sévérité | Confiance | Localisation | Constat | Impact | Recommandation |
|---|---|---|---|---|---|---|
| S-1 | MOYEN | CONFIRMÉ | `fetch_ademe_opendata.mjs:24`, `dpe_reels/ademe_opendata/maisons_2026-01-01_200.jsonl` (versionné) | La regex de minimisation ne retire pas `_geopoint` : **186/200** lignes gardent des coordonnées GPS précises (ex. `47.21315401117052,-1.576916063`), avec `numero_dpe` et la commune. Le README affirme pourtant que les coordonnées sont retirées | Localisation des logements dans l'historique Git poussé sur le remote. Données publiques à la source, mais contraire à la politique écrite du projet | R-09 (+ décision sur l'historique) |
| S-2 | FAIBLE | CONFIRMÉ | `app.html:3-5` | Google Fonts est la seule requête externe (IP du visiteur envoyée à Google) ; pas de CSP | Conformité RGPD discutable ; défense en profondeur absente | R-17 |
| S-3 | INFO | CONFIRMÉ | `app.html` (esc l.284 et tous les rendus `innerHTML`) | XSS : noms saisis ou importés, messages du moteur et erreurs sont tous échappés ; attributs entre guillemets doubles (`esc` n'échappe pas `'`, sans conséquence aujourd'hui) ; nom de fichier affiché via `textContent`. Aucun `eval`, `fetch`, XHR ni WebSocket (grep = 0) | — | Garder la règle « attributs entre guillemets doubles » ou échapper aussi `'` |
| S-4 | INFO | CONFIRMÉ | `persist.mjs`, `uncertainty.mjs:24` | Import JSON : taille ≤ 1 Mo, seules les clés du modèle sont gardées, chaînes ≤ 200 car., chemins filtrés (`__proto__`, `constructor`, `prototype`) : pas de pollution de prototype possible par l'import | — | — |
| S-5 | INFO | CONFIRMÉ | Git | Aucun secret dans l'historique (grep password/token/secret : seulement du bundle minifié) ; `gitea.txt` ignoré et jamais commité ; URL du remote sans identifiants ; `npm audit` : 0 | — | — |

## 7. Performance

| ID | Sévérité | Confiance | Localisation | Constat | Impact | Recommandation |
|---|---|---|---|---|---|---|
| P-1 | INFO | CONFIRMÉ (mesuré) | `compute.mjs` | ≈ 1,4 ms par calcul ; une fourchette de 300 combinaisons ≈ 0,4 s de calcul, découpée en lots (`setTimeout`) | Aucun problème mesuré | — |
| P-2 | INFO | CONFIRMÉ (mesuré) | bundle | 2,2 Mo, dont 1,8 Mo de tables du moteur (incompressibles) ; ≈ 60 Ko de parseur XML inutile au navigateur | Chargement initial ; dépend de la compression du serveur (non vérifié) | Optionnel : point d'entrée du moteur sans parseur XML ; compression gzip/brotli côté serveur |
| P-3 | À VÉRIFIER | PROBABLE | `app.html:829-835, 941-942` | Le formulaire entier est reconstruit en `innerHTML` à chaque changement de liste ou de case ; jamais mesuré avec 50 murs ou 100 baies (limites d'import) | Latence de saisie possible sur gros états | Mesurer avant d'agir |

## 8. Base de données
Non applicable : aucune base de données. La persistance se limite au `localStorage` (une clé) et à l'export/import JSON versionné (voir R-d, S-4).

## 9. API
Non applicable côté produit : aucune API exposée. La seule interface interne est le global `Open3CL` (`src/engine-entry.mjs`), consommé par `app.html`. Un script (`fetch_ademe_opendata.mjs`) appelle l'API data-fair de l'ADEME (sans retry ni timeout ; acceptable pour un outil ponctuel).

## 10. Frontend

| ID | Sévérité | Confiance | Localisation | Constat | Impact | Recommandation |
|---|---|---|---|---|---|---|
| F-1 | **ÉLEVÉ** | CONFIRMÉ | `app/app.html:1-5`, `dist/estimateur-dpe.html` | Pas de `<!doctype>`, de `<html lang>`, de `<meta charset>` ni de `<meta viewport>`. La ligne 2 (`claude:viewport-fit-sides`) n'a d'effet nulle part ailleurs | Mode quirks ; sur mobile le viewport reste ≈ 980 px, donc les media queries `max-width:959px` (barre basse, une colonne) ne s'activent pas ; encodage deviné ; langue non annoncée aux lecteurs d'écran. Cohérent avec T-0001 « jamais testé sur de vrais écrans » | R-04 |
| F-2 | **ÉLEVÉ** | CONFIRMÉ (exécuté) | `app.html:855-871` | Le titre « ÉTIQUETTE DPE ESTIMÉE » utilise `classe_bilan_dpe` (1,9) quelle que soit la date. Maison tout électrique : D (189) à 1,9, C (169) à 1,7 | Résultat principal périmé et contradictoire avec le panneau à partir du 01/01/2027 | R-02 |
| F-3 | MOYEN | CONFIRMÉ | voir R-c, R-d, R-e | Suppression de plancher, sauvegarde écrasée, fourchette périmée | — | R-06, R-07, R-10 |
| F-4 | FAIBLE | CONFIRMÉ | voir Q-2, Q-5 | Code mort, constantes divergentes | — | R-14 |

Points positifs : labels qui englobent les champs, `aria-live` sur les résultats, `aria-pressed`, canvas 3D doublé d'une liste textuelle, `prefers-reduced-motion`, thème sombre.

## 11. Tests

| ID | Sévérité | Confiance | Localisation | Constat | Impact | Recommandation |
|---|---|---|---|---|---|---|
| T-1 | MOYEN | CONFIRMÉ | `test/ui_reglementation.test.mjs:35-36` | Exige « 2026 (en vigueur) » et « 2027 (à venir) » avec l'horloge réelle | Échec garanti à partir du 01/01/2027, qui bloque aussi `deploy` | R-03 |
| T-2 | MOYEN | CONFIRMÉ | `test/form.test.mjs:136-141`, `builder.test.mjs:329` | Plusieurs installations testées seulement avec une surface renseignée ; le cas « surfaces vides », accessible en un clic, n'est pas testé | Bug R-a non détecté | Tests de validation des surfaces |
| T-3 | MOYEN | CONFIRMÉ | couverture | 100 % des lignes de `src/`, mais les ≈ 770 lignes de JS de `app.html` (effets de bord d'`onChange`, ajout/suppression) ne sont pas mesurées ; R-c et R-e se trouvent là | Faux sentiment de couverture complète | Extraire les réducteurs d'actions add/del dans `src/` et les tester |
| T-4 | FAIBLE | CONFIRMÉ | `test/ui_*.test.mjs` (34 appels `attendre(n)`) | Délais fixes (450-600 ms) au lieu d'attendre une condition | Échecs intermittents possibles sous charge | R-11 |
| T-5 | INFO | CONFIRMÉ | `roundtrip_lib.mjs` | Pas importé par `npm test` (absent du rapport de couverture) ; exercé seulement par `npm run validate`, qui exige les fixtures externes | Régression du convertisseur de validation détectée tard | Acceptable ; documenter |

Forces : tests de référence sur l'exemple (206 kWh, D), contrôle des catalogues contre `enums.js`, tests croisés des seuils, tests de l'import hostile, tests UI jsdom de chaque case à cocher (« modifie le calcul »).

## 12. Gestion des erreurs / observabilité

| ID | Sévérité | Confiance | Localisation | Constat | Impact | Recommandation |
|---|---|---|---|---|---|---|
| O-1 | FAIBLE | CONFIRMÉ | `compute.mjs:42-53`, `app.html:889` | Les messages du moteur sont capturés et affichés (8 au plus) ; les erreurs portent un message en français avec `cause` | Correct pour une appli sans serveur | — |
| O-2 | FAIBLE | CONFIRMÉ | `persist.mjs:132,143`, `app.html:1002`, `uncertainty.mjs:105` | Plusieurs `catch {}` silencieux (stockage, version, `evaluer`) | Diagnostic difficile, cf. R-d | Distinguer « absent » et « illisible » ; afficher la cause dans les détails |
| O-3 | INFO | — | — | Pas de télémétrie. C'est voulu (« les données restent dans le navigateur ») : un incident en production ne se diagnostique qu'avec l'export JSON de l'utilisateur | — | Proposer l'export JSON dans les messages d'erreur |

## 13. Documentation

| ID | Sévérité | Confiance | Localisation | Constat | Impact | Recommandation |
|---|---|---|---|---|---|---|
| D-1 | MOYEN | CONFIRMÉ | Pied de page de l'interface, README (« 93 des 102 ») | Annonce « décrites dans ce formulaire (mêmes parois…) » alors que la validation utilise des entrées absentes du formulaire (A-1) | Fiabilité surestimée pour l'utilisateur | R-08 |
| D-2 | FAIBLE | CONFIRMÉ | CLAUDE.md, README (« 427 tests », « Node ≥ 22.2 ») ; package.json `>=24.12.0` ; validation/README (« moteur 1.7.0 », 93/102, B 76) vs baseline (92, B 74) ; run.mjs (« 50 maisons ») ; architecture CLAUDE.md sans `deperditions.mjs` ni `maison3d.mjs` | Chiffres et prérequis périmés | Reprise sur de fausses bases | R-12 |
| D-3 | FAIBLE | CONFIRMÉ | `tickets/BACKLOG.md` | T-0029, T-0030, T-0032 à T-0035 sont DONE mais absents de l'index (grep = 0), contrairement à `tickets/README.md` | Continuité affaiblie | R-12 |
| D-4 | FAIBLE | À VÉRIFIER | CLAUDE.md, validation/README (« ordre de l'API stable ») vs `sort=_rand` | Reproductibilité de l'échantillon ADEME non démontrée | Chiffres hors échantillon impossibles à rejouer | R-13 |

## 14. Dépendances

| ID | Sévérité | Confiance | Localisation | Constat | Impact | Recommandation |
|---|---|---|---|---|---|---|
| Dep-1 | INFO | CONFIRMÉ | package.json, package-lock | Moteur épinglé (1.9.0, registre officiel, intégrité sha512), `latest` = 1.9.0 (`npm view`). `npm outdated` affichait 1.7.0 : cache local, problème d'environnement | — | — |
| Dep-2 | INFO | CONFIRMÉ | package.json | esbuild et jsdom en `^` : le lockfile fige les versions, mais un `npm install` sans lockfile peut changer le build | Faible | `npm ci` dans les procédures |
| Dep-3 | INFO | CONFIRMÉ | `compute.mjs` | Dépend de modules internes du moteur (`utils.js`, `7_inertie.js`, `tv.js`, `3.1_b.js`) et de champs de sortie internes (`coeff_2_3_*`, `*_2027`) : couplage fort à la structure interne du paquet | Mise à jour du moteur risquée (déjà vécue en T-0030) | Garder l'épinglage exact ; ajouter un test de contrat sur les champs lus par `summarize` |

## 15. Configuration / déploiement

| ID | Sévérité | Confiance | Localisation | Constat | Impact | Recommandation |
|---|---|---|---|---|---|---|
| C-1 | MOYEN | CONFIRMÉ | `package_deploy.mjs` + T-1 | `deploy` lance `npm test` ; à partir du 01/01/2027 le test daté échoue, donc plus d'archive (sauf `--skip-tests`) | Blocage le jour où la livraison 1,7 est nécessaire | R-03 |
| C-2 | FAIBLE | CONFIRMÉ | `validation/run.mjs:15,22` | `validate` écrit dans `refs/` (ignoré) ; fixtures externes obligatoires (sortie 2 sinon) | Validation impossible sur un clone neuf sans étape manuelle | Documenté ; acceptable |
| C-3 | FAIBLE | À VÉRIFIER | LISEZMOI | Pas de recommandation d'en-têtes serveur (charset, compression, CSP) alors que la page ne déclare pas son encodage (F-1) | Comportement dépendant de l'hébergeur | R-04, R-17 |

## 16. Maintenabilité

| ID | Sévérité | Confiance | Localisation | Constat | Impact | Recommandation |
|---|---|---|---|---|---|---|
| M-1 | MOYEN | CONFIRMÉ | `src/form.mjs` (FAM, ECS_FAM, `ecsIdFor` avec `off:-40`…) | Correspondances d'ids du moteur écrites en dur et compressées (ex. id ECS = id chauffage − 40). Elles sont contrôlées par `catalogues.test.mjs` | Zone dangereuse à toucher sans relire les tests | Commenter la source de chaque décalage |
| M-2 | MOYEN | CONFIRMÉ | `app.html:917-970` | Effets de bord des listes dépendantes (changement de famille → modèle, ECS mixte, émetteur) codés en regex sur le chemin du champ, dans l'interface | Une petite modification peut casser un enchaînement non testé (cf. R-c) | Extraire en fonctions pures testées |
| M-3 | FAIBLE | CONFIRMÉ | `scratch_debug/` | 51 scripts versionnés, dont 5 ne peuvent plus importer leurs modules (`./src/…` relatif à `scratch_debug/` : 9 imports sur 100 en échec) | Bruit et fausses pistes pour un repreneur | R-16 |

## 17. Dette technique

| ID | Sévérité | Confiance | Problème | Cause probable (hypothèse) | Quand ça devient problématique | Urgence | Recommandation |
|---|---|---|---|---|---|---|---|
| DT-1 | ÉLEVÉ | CONFIRMÉ | Deux convertisseurs vers le builder (UI et validation) | La validation est venue avant l'interface détaillée | À chaque champ ajouté à l'interface sans être ajouté au roundtrip | Moyenne | R-08 |
| DT-2 | MOYEN | CONFIRMÉ | Logique d'interface non testée unitairement (`onChange`, add/del) | Extraction T-0015 partielle | À chaque nouvelle liste dépendante | Moyenne | Extraire les réducteurs |
| DT-3 | MOYEN | CONFIRMÉ | Dates implicites (horloge réelle, UTC) | Simplicité | 01/01/2027 | **Haute** | R-02, R-03 |
| DT-4 | FAIBLE | CONFIRMÉ | Style compressé, code mort, docs chiffrées à la main | Rythme (35 tickets en ≈ 8 h, 47 commits le même jour) | Croissance du projet | Basse | R-12, R-14, R-15 |

---

## 28. Liste consolidée des recommandations

| ID | Priorité | Domaine | Recommandation | Problème traité | Effort | Risque si reportée | Dépendances |
|---|---|---|---|---|---|---|---|
| R-01 | **P0** | Exactitude | Valider les surfaces chauffées (toutes renseignées sauf la dernière, chacune > 0, somme < sh) ; plancher à 0 dans le builder ; tests form + UI | R-a / OBS-019 | S | Étiquette fausse obtenue en un clic | — |
| R-02 | **P0** | Réglementaire | Étiquette principale choisie selon `jalonA(date du jour)` ; date locale centralisée et injectable | F-2, R-g / OBS-021, 015 | M | Résultat périmé et incohérent dès le 01/01/2027 | R-03, Q1 |
| R-03 | **P0** | Tests | Tests à dates figées (avant/après chaque jalon) ; supprimer la dépendance à l'horloge | T-1, C-1 / OBS-026 | S | Suite en échec et deploy bloqué le 01/01/2027 | — |
| R-04 | P1 | Frontend | doctype, `lang="fr"`, `meta charset`, `meta viewport` ; test de présence dans `dist/` ; puis test réel sur mobile (T-0001) | F-1 / OBS-001 | XS | Mobile inutilisable, mojibake possible | — |
| R-05 | P1 | Robustesse | Bornes dans `validate()` et à l'import (`nombre`, `sh`, année, surfaces, `modele ∈ ids`, `appoint.gen`) | R-b, R-f / OBS-020, 028 | S | Résultats absurdes, onglet bloqué | — |
| R-06 | P1 | Frontend | Décaler les rattachements mur → plancher à la suppression | R-c / OBS-011 | XS | Ponts thermiques sur le mauvais plancher | (DT-2) |
| R-07 | P1 | Persistance | Sauvegarde illisible conservée sous une clé de secours, avec avertissement | R-d / OBS-013 | S | Perte de données utilisateur | — |
| R-08 | P1 | Validation | Valider via l'état formulaire → `toEngine` (ou variante dédiée) ; corriger le pied de page et le README | A-1, D-1 / OBS-016 | M-L | Fiabilité annoncée surestimée | — |
| R-09 | P1 | Données | Filtrer `_geopoint` et les champs `_*` ; régénérer le corpus ; décider pour l'historique | S-1 / OBS-022 | S + décision | Politique de minimisation non respectée | Q3 |
| R-10 | P2 | Frontend | Annuler la fourchette en cours sur saisie invalide ou erreur | R-e / OBS-012 | XS | Fourchette périmée affichée | — |
| R-11 | P2 | Tests | Attente conditionnelle à la place des délais fixes | T-4 / OBS-018 | S | Tests instables | — |
| R-12 | P2 | Docs | Retirer ou générer les chiffres en dur ; compléter BACKLOG ; architecture à jour | D-2, D-3 / OBS-017, 025 | XS-S | Reprise sur des informations fausses | — |
| R-13 | P2 | Validation | Échantillon hors calibration reproductible (liste `numero_dpe`) et recalculé par `validate` | D-4 / OBS-023 | S | Chiffres publics non rejouables | R-09 |
| R-14 | P3 | Qualité | Supprimer le code mort et les commentaires faux ; aligner les constantes | Q-2 à Q-5 | XS | Faible | — |
| R-15 | P3 | Qualité | Prettier + ESLint (no-unused-vars, no-empty), commit sans changement fonctionnel | Q-1 | S | Dette de lisibilité | Après R-01 à R-07 |
| R-16 | P3 | Outillage | Nettoyer `scratch_debug/` | M-3 / OBS-027 | XS | Faible | — |
| R-17 | P3 | Conformité | Polices auto-hébergées ; en-têtes serveur (CSP, charset) documentés | S-2, C-3 | S | Faible | — |
| R-18 | P3 | Qualité | Une seule fonction « pire étiquette » | Q-6 | XS | Faible | — |

## 29. Roadmap de remise à niveau

- **Phase 1 — Exactitude et échéance 2027 (avant le 01/01/2027)** : R-03 → R-02 (avec la décision Q1), R-01, R-05. Ce sont les seuls points qui produisent aujourd'hui, ou produiront à date fixe, un résultat faux.
- **Phase 2 — Intégrité de la saisie et fondations de l'interface** : R-07, R-06, R-10, R-04. Puis extraire les réducteurs d'actions de l'interface vers `src/`, ce qui couvre DT-2 et T-3.
- **Phase 3 — Confiance dans la validation et les données** : R-08, R-09, R-13.
- **Phase 4 — Tests et maintenabilité** : R-11, R-12, R-14, R-16, R-18, puis R-15 (reformatage en dernier, dans un commit isolé, pour ne pas mélanger correctifs et mise en forme).
- **Phase 5 — Secondaire** : R-17 ; mesure P-3 si de gros états posent problème.

## 30. Quick wins
Faible coût, sans risque, bénéfice clair : R-04 (quatre lignes d'en-tête HTML), R-06 (décalage d'indices, sur le modèle de `del-mur`), R-10 (annulation de la fourchette), R-14 (code mort), R-12 (BACKLOG et chiffres des docs), filtre `_geopoint` dans le script (première partie de R-09). Ils ne remplacent pas R-01, R-02 et R-03, qui sont structurants.

## 31. Problèmes à ne pas corriger immédiatement
- **Reformater `form.mjs` et `app.html`** (Q-1) : pas avant les correctifs P0/P1, sinon les diffs fonctionnels deviennent illisibles.
- **Découper `app.html` en modules ou adopter un framework** : rien de démontré ne le justifie. Le problème réel, c'est la logique d'actions non testée (DT-2), qui se règle par extraction ciblée.
- **Retirer le parseur XML du bundle** (P-2) : ≈ 60 Ko sur 2,2 Mo, et il faudrait un point d'entrée non officiel du moteur.
- **Remplacer la garde `compatSet` ou le détournement de `console`** (A-3) : sans effet indésirable observé.
- **Réécrire l'historique Git** (`_geopoint`, ancien `dist/`) : décision humaine, et coûteuse si le remote est partagé.

## 32. Questions restant en suspens

| Question | Importance | Information nécessaire | Moyen |
|---|---|---|---|
| Q1. Après le 01/01/2027, l'étiquette principale doit-elle être celle à 1,7 pour tout calcul, ou dépendre d'une « date du DPE simulé » choisie par l'utilisateur ? | Haute | Lecture de l'arrêté du 19/08/2026 et choix produit | Légifrance + décision du porteur |
| Q2. La précision réelle du mode avancé via l'interface est-elle proche de 92/102 ? | Haute | Variante de roundtrip passant par l'état formulaire | Développement de R-08 |
| Q3. Faut-il purger `_geopoint` de l'historique Git ? | Moyenne | Partage du remote, politique du porteur | Décision humaine |
| Q4. `sort=_rand` (data-fair) donne-t-il un ordre stable ? | Moyenne | Documentation data-fair | Deux requêtes identiques, comparaison des `numero_dpe` |
| Q5. Rendu réel sur mobile et encodage envoyé par le serveur de production ? | Moyenne | Hébergeur, en-têtes HTTP | `curl -I` sur la production ; test sur téléphone |
| Q6. Les tests UI restent-ils stables sous charge ? | Faible | Exécutions répétées | `npm test` en boucle avec CPU bridé |

**Non vérifié** : le comportement dans un vrai navigateur (seul jsdom a été exécuté) ; la latence de rendu sur de gros états (P-3) ; la configuration du serveur de production.

## 33. Recommandations pour le futur agent de développement
1. Un ticket par recommandation (cadre.txt), un commit `T-XXXX:` chacun ; mettre `tickets/BACKLOG.md` à jour à chaque changement de statut.
2. Écrire d'abord le test qui échoue. Les scénarios de `audit/observations.md` (OBS-019, OBS-020, OBS-021) donnent des valeurs reproductibles (151 → 301 kWh ; D 189 vs C 169).
3. Ne jamais lire l'horloge directement : passer par un helper de date locale injectable. Aucun test ne doit dépendre du jour d'exécution.
4. Après tout changement dans `builder`, `form` ou `simple` : `npm test` **et** `npm run validate`. Mettre la baseline à jour (`validate:update`) seulement dans le commit qui l'améliore, et l'expliquer dans le ticket.
5. Tout champ ajouté à l'interface doit exister des deux côtés (`toEngine` et le chemin de validation) ; à terme, il ne doit rester qu'un seul convertisseur (R-08).
6. Les chiffres des docs (tests, précision, versions de Node et du moteur) se génèrent ou ne s'écrivent pas.
7. Garder `esc()` sur toute valeur insérée via `innerHTML` et les attributs entre guillemets doubles.
8. Ne pas reformater en même temps qu'on corrige : la mise en forme (R-15) se fait dans un commit à part, à la fin.
9. Vérifier tout id d'énergie ou de générateur dans `enums.js` (`test/catalogues.test.mjs`).
10. Avant de publier le corpus ADEME, relire les clés du JSONL (aucune coordonnée, aucun identifiant `_*`).

---

### Contrôle de couverture de l'audit (§35)
Architecture ✔ · Qualité ✔ · Robustesse ✔ · Sécurité ✔ · Performance ✔ (mesurée) · Base de données : N/A · API : N/A (script ADEME seulement) · Frontend ✔ · Tests ✔ (exécutés) · Erreurs/observabilité ✔ · Configuration ✔ · Dépendances ✔ · Documentation ✔ · Git ✔ · Dette ✔ · Maintenabilité/évolutivité ✔ · Risques futurs ✔ (échéance 2027, dérive entre les deux convertisseurs, couplage au moteur) · Section 22 (jeu) : N/A, voir §0.
