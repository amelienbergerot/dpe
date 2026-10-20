# T-0057 — « call to eval() blocked by CSP » : calcul impossible pour certains logements

- **Statut :** DONE
- **Priorité :** P0
- **Origine :** signalement utilisateur (export `dpe-maison-2026-10-20(1).json`), régression introduite par T-0052
- **Dépendances :** T-0052

## Contexte / pourquoi
Après T-0052, ouvrir cet export affichait « Calcul impossible. Le moteur n'a pas pu calculer ce logement (données incomplètes) : call to eval() blocked by CSP ».

## Critères d'acceptation
- Le fichier de l'utilisateur se calcule dans Chrome avec la politique de sécurité active.
- Un test qui échoue sur l'ancien build (Chrome réel, CSP appliquée) et un test de cohérence entre le bundle et la politique.

## Journal
- 2026-10-20 : reproduit avec `tools/capture_ecran.mjs --stockage=<export>`.

## Décisions / tests / problèmes
- **Cause** : le moteur Open3CL (`utils.js`, recherche dans ses tables) évalue par `eval` des critères comme « ≥ 150 » ou « Pn ≤ 70 ». Ma politique de sécurité de contenu (T-0052) interdisait `eval` : tout logement dont le calcul traverse ces lignes (ici un ballon de 220 L, ancien bâti, chauffage électrique) échouait, d'où « Calcul impossible… call to eval() blocked by CSP ». Les tests ne l'ont pas vu : jsdom n'applique pas les CSP, et mon contrôle Chrome n'avait porté que sur l'exemple par défaut, qui ne passe pas par ces lignes.
- **Correctif** : `build_app.mjs` ajoute `'unsafe-eval'` à `script-src` si (et seulement si) le bundle du moteur contient `eval(` ou `new Function(`. Compromis assumé : les scripts en ligne restent verrouillés par empreinte (pas d'injection de script possible), et les textes évalués viennent des tables du moteur, jamais de la saisie. Remplacer les `eval` du moteur par un analyseur de critères serait plus propre mais modifierait du code amont : écarté.
- **Vérifié** : l'export de l'utilisateur se calcule dans Chrome (CSP active) ; sans `unsafe-eval` il échoue avec le même message.
- **Tests** : `test/chrome_csp.test.mjs` (Chrome réel, CSP appliquée, état à ballon de 220 L et exemple par défaut ; ignoré si Chrome est absent) — **échoue sur l'ancien build**, vérifié ; `test/csp_polices.test.mjs` : `unsafe-eval` présent ⇔ le bundle utilise eval. `tools/capture_ecran.mjs` accepte `--stockage=<export>` et `--texte=<sélecteur>` pour rejouer un fichier d'utilisateur dans un vrai navigateur.
