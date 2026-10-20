# T-0007 — Murs mitoyens (mode simple et avancé) ; planchers / toitures multiples ; masques solaires : écartés

- **Statut :** DONE
- **Priorité :** P3
- **Dépendances :** aucune

## Contexte / pourquoi
Géométrie actuellement simplifiée : pas de masques solaires, pas de murs mitoyens, rattachement plafond/plancher-mur grossier. À découper en sous-tickets lors de la sélection.

## Critères d'acceptation
- Chacun des trois points traité ou écarté avec une décision documentée. ✔ (voir ci-dessous)
- Gain mesuré. ✔ (les adjacences mitoyennes sont déjà rejouées par le roundtrip : 15 murs de 10 maisons à adjacence 22 dans les 76 maisons reproduites ; la validation XML est inchangée, 74/76 à ±10 %)

## Journal
- 2026-10-20 : ticket créé depuis les pistes de `CLAUDE.md`.

## Décisions / tests / problèmes
- 2026-10-20 — **Murs mitoyens : fait.** Mode simple : réponse facultative « Maison mitoyenne » dans le bloc « Préciser » (non / un côté / deux côtés) ; les pignons mitoyens (ouest, puis est) passent en adjacence 22 « local non déperditif (logement chauffé) » : aucune déperdition, aucune fenêtre, pas de pont thermique. Effet sur l'exemple : 198 -> 174 -> 149 kWh/m²/an (D -> C -> C). Valeur par défaut « non » : le résultat de l'exemple est inchangé. Mode avancé : le choix « Donne sur » d'un mur propose « Mitoyen : logement chauffé voisin », « Mitoyen : local non résidentiel », « Autres dépendances » et « Paroi enterrée » ; plancher bas : « Logement chauffé en dessous », « Autre local non chauffé », « Autres dépendances » ; toiture : « Logement chauffé au-dessus ». Ces adjacences figurent dans les DPE réels (murs : 344 extérieurs, 24 garage, 15 logement chauffé, 11 local autre usage, 11 autres dépendances, 6 enterrés…).
- **Planchers et toitures multiples : déjà disponibles** en mode avancé (listes de planchers bas et de toitures, rattachement de chaque mur à un plancher bas et à une toiture ; 49 des 76 maisons reproduites en ont plusieurs).
- **Masques solaires : écartés.** Sur les 467 baies des 76 maisons reproduites, 98,7 % ont le masque proche par défaut et 95,5 % aucun masque lointain homogène ; seuls 21 cas atypiques (≈ 4,5 %) : gain négligeable pour une saisie lourde.
- Limite du mode simple : le choix du pignon mitoyen (ouest puis est) est arbitraire ; l'orientation n'influe que sur les fenêtres supprimées.
- Tests : 3 (`simple.test.mjs`), 1 (`persist.test.mjs`), 1 (`ui_mode.test.mjs`). `npm test` : 364 tests.
