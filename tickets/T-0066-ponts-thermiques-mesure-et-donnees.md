# T-0066 — Ponts thermiques : analyse sur 364 DPE réels, la validation surestimait les ponts

- **Statut :** DONE
- **Priorité :** P2
- **Origine :** piste 2 de la liste du 2026-10-21 (estimer les ponts à partir de données)
- **Dépendances :** T-0060, T-0064, T-0065

## Contexte / pourquoi
Les écarts importants du rejeu (> 20 %) semblaient venir des ponts thermiques : l'outil en générait 30 à 57 W/K là où le DPE d'origine en avait 0 à 5. Objectif : régler les ponts par défaut sur des données réelles, validées sur un jeu non vu.

## Critères d'acceptation
- Comparer longueurs, présence et k des ponts de l'outil à ceux de 364 DPE réels, liaison par liaison.
- Corriger ce qui est un défaut de l'application ; ne pas ajuster sur du bruit ; jeu de contrôle conservé pour une validation indépendante.

## Journal
- 2026-10-21 : analyse (`scratch_debug/ponts_analyse.mjs`), découverte de deux défauts de mesure dans le rejeu, correction, rejeu des fixtures et de l'observatoire.

## Décisions / tests / problèmes
- **Constat** (364 maisons de l'observatoire, avant correction) : le k moyen par longueur est identique (rapport médian 1,00 sur les liaisons 1, 2, 3) : les tables et la logique du moteur sont bonnes. L'écart venait des **longueurs** : liaison plancher intermédiaire / mur à 0,52 fois la longueur de l'outil, plancher bas / mur à 0,68.
- **Cause : défaut de la validation, pas de l'application.** (1) `dpeToState` convertissait la surface totale de chaque mur en longueur en divisant par la seule hauteur sous plafond : pour une maison à étage la longueur était multipliée par le nombre de niveaux, donc tous les ponts proportionnels aussi. Le builder suppose (hauteur par défaut = hsp × niveaux) qu'un occupant saisit la longueur au sol et la hauteur totale ; le rejeu fait désormais de même. (2) Les réponses « plancher intermédiaire lourd » et « longueur de refends » du formulaire n'étaient jamais renseignées par le rejeu (141 et 122 maisons sur 364 ont ces liaisons) ; elles sont maintenant déduites des liaisons 2 et 4 du DPE.
- **Effet** : 105 fixtures, variante C ±10 % 91 -> 94, ±5 % 64 -> 70 ; 364 maisons de l'observatoire, C ±10 % 296 -> 315 (87 %), ±5 % 214 (59 %), biais médian −1,5 % ; variante D (ponts exacts) 324. L'écart C -> D se réduit de 6 points à 2 : les ponts par défaut du formulaire sont proches de ceux d'un diagnostiqueur. Baselines mises à jour (`npm run validate:update`) ; tableau de `validation/README.md` mis à jour.
- **Correction de mon analyse précédente** : j'avais attribué les gros écarts aux « ponts thermiques saisis différemment par les diagnostiqueurs » ; c'était en bonne partie faux, ils venaient de la géométrie du rejeu. Aucune règle de génération des ponts n'a été modifiée dans l'application : un ajustement sur ces données aurait corrigé un artefact.
- **Reste** (analyse `ponts_analyse.mjs` après correction) : rapport médian de la déperdition des ponts outil / DPE = 0,91 ; liaison plancher haut / mur présente dans le DPE sur 53 maisons contre 34 chez nous (k 0,97 contre 0,46 : plafonds lourds ou rampants à qualifier), liaison plancher bas / mur générée sur 62 maisons où le DPE n'en déclare pas, menuiserie / mur k 0,31 contre 0,21 (position de la menuiserie : nu extérieur / tunnel / retour d'isolation, hors formulaire). Pistes, à n'engager que sur un jeu de contrôle indépendant : afficher les maisons « sans liaison plancher bas » selon le type de plancher, et la position des menuiseries.
- **Jeu de contrôle** : aucune règle n'ayant été ajustée sur le corpus, tout nouveau jeu de données sert de contrôle indépendant des chiffres ci-dessus (rejouer `node roundtrip.mjs <dossier>` puis `scratch_debug/ponts_analyse.mjs <dossier>`).
- **Vérification des conversions voisines (2026-10-21)** : (1) dimensions des fenêtres du rejeu (hauteur forfaitaire 1,2 m) : le nombre de ponts menuiserie est celui du DPE (3 669 contre 3 558) et le périmètre par m² de baie correspond (3,34 m/m² dans 532 DPE, 3,33 m/m² pour l'hypothèse 1,2 x 1,2) ; déduire largeur et hauteur du périmètre du DPE ne change ni la longueur des ponts ni l'EP : non retenu. (2) Longueurs plancher bas / mur et plancher haut / mur pour 2 et 3 niveaux : l'outil est 17 à 23 % plus court que le DPE (rapport 0,83 et 0,77, contre 0,97 à un niveau), car le rejeu suppose chaque mur sur toute la hauteur ; effet de l'ordre de 2 W/K sur environ 150, laissé tel quel. (3) `RATIO_VITRE` du mode simple (0,128, réglé sur 50 DPE) : 0,147 sur 532 maisons ; l'essayer sur 4 511 + 893 maisons ADEME ne change pas la précision (quantification en fenêtres entières) : non modifié. (`scratch_debug/fenetres_reelles.mjs`).
