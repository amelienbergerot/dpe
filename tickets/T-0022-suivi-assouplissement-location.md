# T-0022 — Suivre le projet d'assouplissement des interdictions de location

- **Statut :** IDEA
- **Priorité :** P3
- **Dépendances :** T-0011 (fait)

## Contexte / pourquoi
Des sources (blogs professionnels, avril 2026) évoquent un projet de loi qui rouvrirait la location des passoires thermiques sous condition d'engagement de travaux (3 à 5 ans). Aucun texte, aucun décret ni état d'avancement parlementaire n'a été trouvé : le panneau « Évolutions réglementaires » applique donc le calendrier en vigueur (G 2025, F 2028, E 2034).

## Approche envisagée
Quand un texte est promulgué : mettre à jour `INTERDICTIONS_LOCATION` dans `src/reglementation.mjs` (ajouter conditions ou nouvelles dates), citer la source, adapter les tests. Envisager un champ « date de validité du calendrier » affiché dans le panneau. Gérer éventuellement l'outre-mer (G 2028, F 2031, E 2034).

## Critères d'acceptation
- Texte officiel lu (Légifrance / JORF), pas seulement la presse.
- Tests et panneau à jour ; le calendrier ancien reste documenté.

## Journal
- 2026-10-20 : ticket créé en clôturant T-0011.

## Décisions / tests / problèmes
- 2026-10-20 — vérification faite (recherche web, sources de presse) : le projet de loi « Relance logement » annoncé le 23 avril 2026 (location des logements F et G maintenue contre un engagement de travaux, sursis de 3 à 5 ans) n'est **pas adopté** à notre connaissance ; antécédents : proposition de loi Gacquerre adoptée par le Sénat le 01/04/2025, proposition rejetée par l'Assemblée le 29/01/2025. Le calendrier de la loi Climat et Résilience (G 2025, F 2028, E 2034) reste donc la règle et reste celui du panneau « Évolutions réglementaires », qui mentionne le projet non voté.
- **Statut : en veille (IDEA).** Rien à coder tant qu'aucun texte n'est promulgué ; à revérifier avant chaque mise en production (Légifrance, JORF) puis adapter `INTERDICTIONS_LOCATION` et les tests de `test/reglementation.test.mjs`.
