# T-0047 — Documentation : chiffres périmés, BACKLOG et architecture

- **Statut :** DONE
- **Priorité :** P2
- **Origine :** audit technique du 2026-10-20 (`audit/RAPPORT.md`), recommandation R-12 (D-2, D-3 / OBS-017, OBS-025)
- **Dépendances :** aucune

## Contexte / pourquoi
README / CLAUDE.md / validation/README donnent des chiffres périmés (tests, Node, moteur, précision) ; BACKLOG n'indexe pas T-0029, T-0030, T-0032 à T-0035 ; l'architecture ignore `deperditions.mjs` et `maison3d.mjs`.

## Critères d'acceptation
- Chiffres générés ou retirés des documents.
- BACKLOG complet.
- Architecture à jour.

## Journal
- 2026-10-20 : ticket créé depuis l'audit.

## Décisions / tests / problèmes
- README et CLAUDE.md : plus aucun nombre de tests, de maisons ou de version de Node (renvois vers `npm test`, `npm run validate`, `package.json`, `validation/README.md`) ; architecture complétée (horloge, actions, déperditions, maquette 3D, variantes A / B / C, outils, polices, CSP, audit) ; pièges ajoutés (inertie du plancher, attente du repos des tests, CSP sans gestionnaire en ligne, heredoc et antislashs).
- BACKLOG : T-0029, T-0030, T-0032 à T-0035 ajoutés à « Terminé » ; paragraphe « Reprise » sans chiffres. `validation/run.mjs` : commentaire « 50 maisons » corrigé.
- `test/docs.test.mjs` : interdit le retour des chiffres recopiés et de la mention de Google Fonts, vérifie que chaque module de `src/` et chaque dossier est décrit, que chaque ticket figure au BACKLOG avec un statut reconnu et que le prochain identifiant est libre. (Les chiffres affichés dans l'interface restent générés au build.)
