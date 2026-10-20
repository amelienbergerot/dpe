# T-0001 — Valider l'UI sur mobile et en thème sombre

- **Statut :** DONE
- **Priorité :** P2
- **Dépendances :** aucune

## Contexte / pourquoi
La barre de résultat est fixe en bas sous 960 px ; jamais testée sur mobile ni en thème sombre.

## Critères d'acceptation
- Rendu correct à 360, 414 et 768 px (pas de chevauchement avec la barre de résultat).
- Thème sombre lisible (contrastes).
- `smoke_ui.mjs` étendu avec viewport mobile.

## Journal
- 2026-10-20 : ticket créé depuis les pistes de `CLAUDE.md`.

## Décisions / tests / problèmes
- **Outil** : `tools/capture_ecran.mjs` (Chrome piloté par DevTools : émulation d'un téléphone avec toucher et pixel ratio 2, thème sombre, mesure du débordement horizontal, clics, défilement). Avant : barre du bas qui renvoyait à la fin d'une page de 7 860 px, en-tête et bandeau de 8 écrans de haut sur 320 px, champs sous la taille minimale de 16 px (zoom automatique d'iOS), canvas 3D qui bloquait le défilement.
- **Mobile et tablette portrait (≤ 959 px), tout sous media query** : texte d'introduction masqué, bandeau et barre « Ma saisie » compactés ; **résultats en feuille** qui monte depuis la barre du bas (la barre, un vrai bouton `aria-expanded` / `aria-controls`, affiche étiquette et EP et ouvre / ferme la feuille ; bouton « Fermer », touche Échap, refermée si l'écran repasse en mode bureau, état conservé pendant les recalculs, défilement de la page bloqué derrière) ; champs et boutons à 44 px et plus, cases à cocher de 24 px, sections de 56 px, formulaire en une colonne sous 520 px, tableaux défilant dans leur cadre, marges de sécurité (encoche, barre d'accueil), `theme-color` clair et sombre.
- **Maquette 3D au toucher** : `touch-action: pan-y` (le doigt vertical fait défiler la page, le doigt horizontal tourne), pincement à deux doigts pour zoomer, 320 px de haut, texte d'aide adapté (toucher / pincer au lieu de survoler / molette).
- **Mesures** (émulation) : aucun débordement horizontal à 320, 360, 390, 414, 600, 768 et 900 px, en modes simple et avancé ; hauteur de page à 390 px : 7 860 -> 4 100 px.
- **Thème sombre** : déjà défini par les variables CSS ; contrôlé visuellement sur mobile et bureau (lisible, contrastes corrects).
- **Bureau non dégradé** : captures pleine page à 1000, 1280 et 1900 px, thèmes clair et sombre, **identiques octet pour octet** avant / après (empreinte SHA-256 des PNG).
- Tests : `test/ui_mobile.test.mjs` (bouton de la barre, ouverture / fermeture, Échap, état conservé pendant un recalcul, erreur de saisie, **toutes les règles mobiles sont sous media query**, méta). Non testé : un vrai téléphone (émulation seulement), le pincement réel, les lecteurs d'écran mobiles.
