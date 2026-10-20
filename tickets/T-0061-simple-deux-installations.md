# T-0061 — Mode simple : deuxième installation de chauffage

- **Statut :** DONE
- **Priorité :** P1
- **Origine :** demande utilisateur du 2026-10-20 (« que manque-t-il à l'outil pour gagner du terrain ? »)
- **Dépendances :** aucune

## Contexte / pourquoi
306 maisons sur 1000 de l'open data ADEME ont deux installations de chauffage et sont hors du champ du mode simple (le mode avancé les gère depuis T-0026).

## Critères d'acceptation
- Question facultative « Une partie de la maison est chauffée autrement ? » (type, surface).
- Conversion ADEME étendue : ces maisons entrent dans la mesure.
- Tests ; effet mesuré sur la précision du mode simple.

## Journal
- 2026-10-20 : ticket créé.

## Décisions / tests / problèmes
- **Question** dans « Préciser » du mode simple : « Une partie de la maison est chauffée par une autre installation » (`simple.deuxiemeInstallation`) : type, modèle, émetteurs, surface chauffée ; la première installation chauffe le reste (indication « le chauffage principal chauffe le reste : 70,0 m² » mise à jour en direct). Surface obligatoire et inférieure à la surface habitable (message dédié). Décocher revient à une seule installation. `src/installations.mjs` (installation par défaut) partagé avec le bouton d'ajout du mode avancé.
- **Mesure** (1000 maisons ADEME hors calibration) : convertibles **646 → 893** (65 → 89 %) ; EP ±20 % 58 → 59 %, même étiquette 49 → 49 %, à une étiquette près 88 → 89 %, biais −3,2 → −4,3 % : les 247 maisons ajoutées ne dégradent pas le résultat. Échantillon de calibration (200) : 130 → 183 maisons. Baselines et chiffres du pied de page mis à jour.
- Conversion ADEME : deuxième installation (générateur, surface) reprise ; exclusions motivées pour trois installations, second générateur de la deuxième installation, générateur non proposé, surface inexploitable.
- Tests : `test/simple_deux_installations.test.mjs` (8), `test/ademe.test.mjs` (exclusions).
