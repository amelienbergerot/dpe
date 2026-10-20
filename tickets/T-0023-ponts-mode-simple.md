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
- 2026-10-20 (analyse, aucun changement de code adopté) : sur les maisons « bonne » ou « très bonne » isolation de l'ADEME, les ponts thermiques du mode simple valent 2 à 8 W/K contre 25 à 35 W/K dans les DPE (`scratch_debug/ademe_ponts.mjs`). Cause identifiée dans la table 3CL : pour un mur isolé avec fenêtres posées « nu intérieur » (notre défaut), la liaison menuiserie / mur a un k de 0 et la liaison plancher bas / mur isolés un k de 0,08 (`scratch_debug/ademe_ponts2.mjs`). Sur les 50 XML, k moyen des liaisons menuiserie = 0,32 (15 cas sur 234 à 0) et plancher bas = 0,38.
- Expérience : pose par défaut des fenêtres « nu extérieur » au lieu de « nu intérieur » (ponts ×0,88 de l'ADEME au lieu de ×0,45). Hors échantillon (641 maisons) : biais médian −4,5 % -> −1,0 %, même étiquette 47 -> 49 %, à une étiquette près 88 % inchangé, EP à ±20 % 57 -> 56 %, couverture de la fourchette −2 pts. **Gain trop faible et non significatif : non adopté** (réglage d'un paramètre caché sur la moyenne, sans améliorer la dispersion). Piste à reprendre avec une règle liée à l'isolation plutôt qu'une constante.
- Reste ouvert : liaisons plancher intermédiaire / refend (≈ 260 W/K sur les 50 XML, 26 maisons concernées), réponse « isolés 20 cm ou ITE » pour les murs « très bonne ».
