# T-0019 — Sauvegarde locale, export/import JSON et réinitialisation du formulaire

- **Statut :** DONE
- **Priorité :** P1
- **Dépendances :** T-0015 (fait) ; à coordonner avec T-0008 (le format d'état s'enrichira)

## Contexte / pourquoi
Demande utilisateur (2026-10-20) : la saisie doit être stockée dans le localStorage, exportable et importable en JSON, avec un bouton qui réinitialise tout le formulaire. Aujourd'hui l'UI écrit déjà un état dans `localStorage` (clé `dpe-maison-v1`, `{v:1,s:S}`) mais sans export/import, sans validation du contenu lu, et sans réinitialisation.

## Approche envisagée
Module `src/persist.mjs` sans DOM (testé) : `serialize(S)` -> JSON avec `{app, version, date, etat}`, `parse(texte)` -> état validé/normalisé (version connue, structure minimale : murs, pbs, phs, baies, portes, ch, ecs, nombres finis, listes de longueur raisonnable) ou erreur explicite, migration par version. L'UI ajoute trois boutons : Exporter (téléchargement d'un fichier .json), Importer (sélecteur de fichier, confirmation avant d'écraser), Réinitialiser (confirmation, retour à `SAMPLE()` ou à un formulaire vide — à trancher, voir questions). localStorage dans un try/catch (déjà le cas) avec message si indisponible. Le JSON importé est une donnée non fiable : jamais injecté en HTML sans échappement (`esc()`).

## Critères d'acceptation
- La saisie survit au rechargement de la page (localStorage). ✔
- Export puis import redonnent un état identique et le même résultat de calcul. ✔
- Import d'un fichier invalide ou d'une version inconnue : message d'erreur clair, état courant intact. ✔
- Bouton de réinitialisation avec confirmation ; localStorage mis à jour. ✔
- Tests unitaires de `persist.mjs` (aller-retour, fichier corrompu, mauvaise version, valeurs hostiles) et test jsdom des trois boutons. ✔ (14 + 9 tests)

## Questions ouvertes
- Réinitialiser = retour à l'exemple (maison de démonstration, comportement actuel au premier chargement) ou formulaire vide ? Proposition : l'exemple, avec un second bouton « Formulaire vide » si besoin.

## Journal
- 2026-10-20 : ticket créé à la demande de l'utilisateur.

## Décisions / tests / problèmes
- 2026-10-20 : `src/persist.mjs` (`serialize`, `parseState`, `saveToStorage`, `loadFromStorage`, `exportFileName`) ; format d'export `{app:'estimateur-dpe-maison', version:1, date, etat}`. La clé localStorage `dpe-maison-v1` est conservée ; l'ancien contenu `{v:1,s}` est relu (compatibilité).
- Import défensif : seules les clés connues du formulaire sont retenues (modèle = `SAMPLE()`), types incohérents remplacés par les valeurs par défaut, chaînes limitées à 200 caractères, listes bornées (ex. 1-50 murs), orientations / modes d'isolation / familles de générateurs vérifiés, références mur-plancher-toiture recadrées, fichier limité à 1 Mo. Aucune donnée importée n'entre dans le HTML sans `esc()` (test avec balises hostiles).
- Questions ouvertes tranchées : « Réinitialiser » = retour à la maison d'exemple (comportement du premier chargement). Pas de `confirm()` du navigateur : confirmation intégrée à la barre « Ma saisie » (testable, non bloquante) ; l'import demande aussi confirmation avant d'écraser la saisie.
- Si le localStorage est indisponible (navigation privée, accès bloqué) : l'application fonctionne et un message invite à exporter.
- `npm test` reconstruit maintenant `dist/` via `pretest` (les tests d'interface lisent `dist/estimateur-dpe.html` ; plus de reconstruction depuis un test, ce qui évitait une course entre fichiers de tests parallèles). Lancer un test d'interface seul : `node build_app.mjs` d'abord.
- Mutation vérifiée : retirer l'effet du bouton Réinitialiser fait échouer le test correspondant.
- Évolution du format : si T-0008 ajoute des champs, ajouter une migration dans `parseState` et incrémenter `FORMAT_VERSION` quand la forme change de façon incompatible (les champs absents sont déjà complétés par défaut).
