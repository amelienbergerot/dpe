# T-0034 — « Plancher non isolé » meilleur que « je ne sais pas »

- **Statut :** DONE
- **Priorité :** P3
- **Dépendances :** T-0008

## Contexte / pourquoi
Remarque utilisateur (2026-10-20) : en choisissant plancher bas « non isolé », l'étiquette est meilleure qu'avec « isolé » ou « inconnu ».

## Diagnostic (`scratch_debug/plancher_*.mjs`)
- « Isolé » n'est jamais moins bon que « non isolé » (240 combinaisons année × surface × niveaux × isolation des murs, mode simple) ; en mode avancé, un plancher isolé par-dessous (ITE) peut être moins bon : la table des ponts thermiques de la méthode donne k = 0,71 à 0,80 pour la liaison plancher ITE / mur contre 0,08 en ITI (comportement du moteur, conforme à la méthode).
- « Non isolé » bat « je ne sais pas » de 1 à 8 kWh/m²/an : pour une maison ancienne les deux donnent la même déperdition du plancher, mais le moteur (`7_inertie.js`) compte le plancher bas comme **lourd** quand il est non isolé (ou ITE), jamais quand l'isolation est inconnue. Inertie moyenne au lieu de légère -> fraction d'apports gratuits plus élevée -> besoin de chauffage plus faible. Pas un défaut de notre code.
- Pas de changement de calcul : traiter « inconnu » comme « non isolé » rendrait l'outil plus optimiste alors que le mode simple sous-estime déjà de 3 % (biais −3,2 %). Ajout d'une aide sous le champ qui explique l'écart.
- Tests : `test/plancher_inertie.test.mjs`.
