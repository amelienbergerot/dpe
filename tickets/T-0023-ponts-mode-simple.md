# T-0023 — Ponts thermiques et isolation « très bonne » du mode simple

- **Statut :** IDEA
- **Priorité :** P3
- **Dépendances :** T-0018 (fait)

## Contexte / pourquoi
La validation du mode simple sur l'ADEME (T-0018, 641 maisons hors échantillon) montre un biais médian de −4,5 % mais des écarts par poste : ponts thermiques à 0,6 × la valeur ADEME (0,16 × pour les murs « très bien isolés »), murs « très bonne » à 1,6 ×. Les liaisons plancher intermédiaire / refend (≈ 260 W/K sur les 50 XML, T-0017) ne sont pas générées, et la réponse maximale « isolés, 10 cm ou plus » est plafonnée à 12 cm.

## Approche envisagée
1. Ajouter au mode simple des ponts plancher intermédiaire (maison à plusieurs niveaux) et refends selon une règle mesurée sur les 50 XML.
2. Ajouter une réponse « isolés, 20 cm ou plus / isolation par l'extérieur » et reprendre la correspondance avec la qualité ADEME « très bonne ».
3. Mesurer avec `npm run validate` (baseline XML et ADEME) : n'accepter que des gains sur l'échantillon hors échantillon.

## Critères d'acceptation
- Ponts thermiques du mode simple plus proches de l'ADEME (rapport médian ≥ 0,8).
- Même étiquette ≥ 50 % et à une étiquette près ≥ 88 % sur le test hors échantillon, sans dégrader la validation XML.

## Journal
- 2026-10-20 : ticket créé en clôturant T-0018.

## Décisions / tests / problèmes
(à compléter)
