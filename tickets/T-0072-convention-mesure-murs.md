# T-0072 — Convention de mesure des murs : dimensions intérieures

- **Statut :** DONE
- **Priorité :** P3
- **Origine :** question de l'utilisateur du 2026-10-21 (« les murs sont-ils à mesurer arête à arête depuis l'extérieur ? »)
- **Dépendances :** T-0070

## Contexte / pourquoi
L'aide et les indications du formulaire disaient « longueur au sol, hauteur jusqu'à l'égout » sans préciser côté intérieur ou extérieur.

## Critères d'acceptation
- Établir la convention suivie par les DPE réels ; la dire dans l'aide et dans les champs concernés.

## Journal
- 2026-10-21 : recherche dans la méthode, mesure sur les DPE réels, mise à jour des textes.

## Décisions / tests / problèmes
- **Texte de la méthode** : l'annexe 1 de l'arrêté du 31 mars 2021 (copie publiée par un éditeur de logiciel ; l'exemplaire du ministère répond 403) ne fixe pas explicitement de convention pour les surfaces de parois ni les longueurs de ponts.
- **Mesure sur les DPE réels** (`scratch_debug/convention_mesure.mjs`, 612 XML de 2026 et fixtures Open3CL) : maisons de plain-pied, surface du plancher bas / surface habitable = 1,00 (quartiles 1,00 à 1,03, 165 maisons) ; maisons sans mur mitoyen, périmètre des murs (surface totale / hauteur sous plafond) / périmètre d'un carré de même surface habitable = 0,97 (91 maisons), soit moins qu'un rectangle de même surface : un relevé à l'extérieur ajouterait 8 x l'épaisseur du mur (environ + 6 % pour 100 m²). Les logiciels retiennent donc des **dimensions intérieures**.
- **Texte** : aide « Murs » (étape « longueur et hauteur côté intérieur, pas arête à arête depuis l'extérieur », avertissement sur la convention) ; indications des champs « Longueur » et « Hauteur » des murs.
- Limite : c'est une constatation sur des DPE, pas une règle écrite de la méthode ; la hauteur des niveaux superposés (épaisseur des planchers intermédiaires) n'a pas pu être tranchée sur les données.
