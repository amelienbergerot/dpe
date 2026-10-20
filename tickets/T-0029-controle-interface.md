# T-0029 — Contrôle de l'interface et des déclarations affichées

- **Statut :** DONE
- **Priorité :** P1
- **Dépendances :** tous les tickets fonctionnels

## Contexte / pourquoi
Demande utilisateur (2026-10-20) : contrôler l'interface et les déclarations qu'on y retrouve (textes, chiffres, références réglementaires, aides, avertissements) : chacune doit être exacte, sourcée ou mesurée, et cohérente avec le calcul.

## Critères d'acceptation
- Inventaire de tous les textes visibles (modes simple et avancé, résultats, fourchette, panneau réglementaire).
- Chaque affirmation vérifiée contre le code, les mesures ou une source ; écarts corrigés ou signalés.
- Cohérence entre les étiquettes affichées et celles du moteur.
- Tests pour les défauts corrigés.

## Journal
- 2026-10-20 : ticket créé.

## Décisions / tests / problèmes
- **Défaut corrigé** : l'interface recalculait les étiquettes avec des seuils fixes et `<=` ; le moteur applique des seuils par surface et altitude et `<` : 37 cas sur 400 (9 %) avec une étiquette différente. Désormais `summarize()` expose `classeFinale` et `seuils` (`seuilsClasses`), l'interface n'affiche que les classes du moteur ; plages « < 70 / 70 à 109 / ≥ 420 ». Tests : `test/etiquettes.test.mjs`.
- **Pied de page** : « Fiabilité mesurée » périmé (130 maisons / 50 / 46...) et « Ce que l'outil ne couvre pas » listait des cas désormais gérés. Réécrits ; chiffres injectés au build depuis `validation/baseline.json` et `validation/ademe_hors_echantillon.json` (jetons `{{...}}`, erreur de build si jeton inconnu).
- **Libellés** : sigles du moteur normalisés (VMC, simple/double flux, PAC, CET, GPL, autoréglable) ; « 1er janvier » ; titre « Location » précisé (métropole, nouveaux baux).
- **Sources** : arrêté du 19 août 2026 vérifié sur Légifrance (JORFTEXT000054747079) ; attestation ADEME pour les DPE existants (art. 3-4) citée. Arrêté du 11 juin 2026 (A0, énergies renouvelables, renouvellement d'air détaillé, 01/01/2027) signalé comme non pris en compte.
- **Eau chaude (remarque de l'utilisateur)** : cocher « Pièces éloignées » puis « Ballon hors volume » changeait le résultat, l'inverse non. Ce n'est pas une erreur de calcul : la table du moteur n'a qu'un rendement par configuration (0,93 contiguës, 0,87 non contiguës, 0,83 hors volume), « hors volume » prime. L'interface grise désormais « réseau long » avec explication quand le ballon est hors volume, et définit le réseau long (0,87 au lieu de 0,93). Test : `test/ui_ecs_reseau.test.mjs`.
- Interface vérifiée uniquement avec jsdom (pas de navigateur réel). Suite : T-0031 à ouvrir pour l'arrêté du 11 juin 2026.
