# Backlog (mis à jour le 2026-10-20)

Prochain identifiant libre : **T-0077**

| ID | Statut | Prio | Titre |
|----|--------|------|-------|
| [T-0031](T-0031-arrete-11-juin-2026.md) | IDEA | P3 | Suivre l'arrêté du 11 juin 2026 (A0, renouvelables) |
| [T-0022](T-0022-suivi-assouplissement-location.md) | IDEA | P3 | Suivre le projet d'assouplissement des interdictions de location |

## En cours
(rien)

## Terminé
- T-0063 — Mode simple : fourchette automatique pour les réponses « je ne sais pas » (couverture mesurée : 59 % des cas, 72 % avec 10 % de marge) — 2026-10-20
- T-0062 — Configurations complexes : eau chaude « deux systèmes » acceptée (105 maisons reproductibles) ; générateurs génériques et PAC hybrides analysés et écartés avec preuves — 2026-10-20
- T-0061 — Mode simple : deuxième installation de chauffage ; 893 maisons ADEME sur 1000 couvertes contre 646, sans perte de précision — 2026-10-20
- T-0060 — Ponts thermiques éditables (liste saisie : liaison, mur, élément, longueur, k) : avec les ponts du DPE, ±5 % 63 -> 78 et ±10 % 89 -> 96 sur 102 maisons — 2026-10-20
- T-0059 — Surface opaque saisissable par mur : variante C à ±5 % 47 -> 63 maisons, à ±10 % 84 -> 89 sur 102 — 2026-10-20
- T-0058 — Ponts thermiques sur les murs donnant sur un local non chauffé (garage, cellier, sous-sol, local non accessible…) comme dans les DPE réels — 2026-10-20
- T-0057 — CSP : unsafe-eval autorisé quand le moteur utilise eval (calcul impossible pour certains logements, régression de T-0052) ; tests Chrome réels — 2026-10-20
- T-0001 — Interface mobile (feuille de résultats, cibles tactiles, pincement 3D) et thème sombre contrôlés en émulation Chrome ; bureau identique au pixel — 2026-10-20
- T-0050 — ESLint et Prettier (npm run check) ; code reformaté dans un commit sans changement fonctionnel — 2026-10-20
- T-0047 — Documentation resynchronisée : plus de chiffres recopiés (tests, précision, Node), BACKLOG complet, architecture à jour, test anti-dérive — 2026-10-20
- T-0029 — Contrôle de l'interface : étiquettes issues du moteur, pied de page chiffré au build, libellés, sources — 2026-10-20
- T-0030 — Moteur Open3CL 1.7.0 -> 1.9.0 (version épinglée) — 2026-10-20
- T-0032 — Cases à cocher : régulation joule retirée (sans effet), avertissement véranda sans mur, aides — 2026-10-20
- T-0033 — Visionneuse 3D éclatée des déperditions par élément, détail et tracé des ponts thermiques, vues, export PNG — 2026-10-20
- T-0034 — Plancher non isolé vs inconnu : explication (inertie du moteur), aide dans l'interface — 2026-10-20
- T-0035 — Plancher intermédiaire lourd et refends, libellés de position de l'isolant corrigés, aide combles aménagés — 2026-10-20
- T-0052 — Polices intégrées (plus aucune requête externe) et politique de sécurité de contenu avec empreintes des scripts ; en-têtes recommandés dans le LISEZMOI — 2026-10-20
- T-0051 — scratch_debug nettoyé : 5 scripts cassés supprimés, index README, test des imports — 2026-10-20
- T-0056 — Correspondances d'identifiants du moteur documentées dans form.mjs (décalages chauffage -> ECS, plages, énergies) — 2026-10-20
- T-0055 — Test de contrat avec le moteur : version épinglée, modules importables, champs de sortie lus par l'application — 2026-10-20
- T-0049 — Code mort supprimé, constantes alignées (limite d'installations de chauffage unique), périmètre des portes corrigé — 2026-10-20
- T-0053 — Une seule fonction « pire étiquette » (reglementation.pire), utilisée par le calcul et la fourchette — 2026-10-20
- T-0048 — Échantillon hors calibration rejouable par identifiants (npm run validate:hors-echantillon) ; stabilité de sort=_rand vérifiée — 2026-10-20
- T-0046 — Tests d'interface : attente de l'état de repos de la page au lieu de délais fixes ; suite deux fois plus rapide (47 s -> 21 s) — 2026-10-20
- T-0045 — Corpus ADEME minimisé : coordonnées GPS et champs techniques retirés, test sur les clés du corpus versionné — 2026-10-20
- T-0044 — Validation par les entrées du formulaire (variante C) : EP à ±10 % pour 80/102 maisons contre 92/102 avec toutes les entrées du DPE — 2026-10-20
- T-0043 — Fourchette annulée sur saisie invalide ou erreur de calcul (plus de fourchette périmée à côté de « Calcul impossible ») — 2026-10-20
- T-0042 — Sauvegarde locale illisible : copie de secours conservée, message avec la cause, téléchargement ; causes d'erreur de la fourchette affichées — 2026-10-20
- T-0041 — Suppression d'un plancher ou d'une toiture : rattachements des murs décalés comme pour un mur (plus de ponts thermiques rattachés au mauvais élément) — 2026-10-20
- T-0054 — Actions de l'interface extraites en fonctions pures (src/actions.mjs) et testées (13 tests, dont suite aléatoire de 300 ajouts / suppressions) — 2026-10-20
- T-0040 — En-tête HTML complet (doctype, lang=fr, charset, viewport) : mise en page mobile activable — 2026-10-20
- T-0039 — Bornes de validation et d'import (surfaces, année, niveaux, ouvertures, modèles cohérents avec leur famille), maquette 3D bornée — 2026-10-20
- T-0038 — Étiquette principale selon le coefficient en vigueur à la date du jour (1,9 puis 1,7 dès le 01/01/2027) — 2026-10-20
- T-0037 — Horloge unique et injectable (src/horloge.mjs), tests à dates figées, suite indépendante du jour d'exécution (deploy plus bloqué le 01/01/2027) — 2026-10-20
- T-0036 — Surfaces de chauffage validées (plus de double comptage : 151 -> 301 kWh/m² supprimé) — 2026-10-20
- T-0028 — Pignons : hauteur au faîtage (mode avancé), mesure en mode simple (427 tests) — 2026-10-20
- T-0016 — Catalogue de chauffage complété (poêles bouilleurs et fioul/GPL/charbon, PAC eau glycolée, air chaud, radiateurs gaz, émetteurs électriques) ; PAC hybrides et génériques écartés (418 tests) — 2026-10-20
- T-0023 — Ponts thermiques du mode simple : analysée puis clôturée sans changement (CANCELLED : l'écart restant est de la dispersion, pas un biais) — 2026-10-20
- T-0025 — Véranda / loggia fermée : 93/102 maisons à ±10 % sur DPE réels (412 tests) — 2026-10-20
- T-0027 — Relecture finale (doublon roundtrip supprimé, scripts obsolètes retirés, dist/ non versionné, README, CLAUDE.md) — 2026-10-20
- T-0024 — Climatisation (solaire thermique écarté : 2 %) ; 91/97 maisons à ±10 % sur DPE réels (386 tests) — 2026-10-20
- T-0026 — Chauffage à plusieurs générateurs (salle de bain électrique, relève de PAC) : 85/89 maisons à ±10 % sur DPE réels (376 tests) — 2026-10-20
- T-0007 — Maison mitoyenne (mode simple), adjacences mitoyennes (mode avancé) ; masques écartés (364 tests) — 2026-10-20
- T-0004 — Caractéristiques de générateurs saisies (puissance, SCOP / COP) : 74/76 maisons à ±10 % sur DPE réels (359 tests) — 2026-10-20
- T-0006 — U saisis (portes, murs, planchers, toiture) : 66/66 maisons à ±10 % sur DPE réels (350 tests) — 2026-10-20
- T-0003 — Plusieurs productions d'eau chaude : 56/56 maisons à ±10 % sur DPE réels (336 tests) — 2026-10-20
- T-0005 — Photovoltaïque (builder, formulaire, mode simple, résultat, sauvegarde) ; clim et solaire thermique : T-0024 (323 tests) — 2026-10-20
- T-0018 — Mode simple validé sur l'open data ADEME : étiquette à ±1 classe pour 88 % de 641 maisons hors échantillon (309 tests) — 2026-10-20
- T-0020 — Enduit isolant sur mur ancien : EP à ±10 % 49 -> 50/50 sur DPE réels (295 tests) — 2026-10-20
- T-0021 — Altitude > 800 m : choix filtré selon la zone, message clair, test exhaustif (292 tests) — 2026-10-20
- T-0010 + T-0011 — Panneau « Évolutions réglementaires » : coefficients 2,3 / 1,9 / 1,7 datés et échéances de location G 2025, F 2028, E 2034 (284 tests) — 2026-10-20
- T-0009 — Champs incertains (≈) et fourchette de résultats ; couverture DPE réels 94 % avec la marge du modèle (267 tests) — 2026-10-20
- T-0008 — Mode simple (13 questions) / avancé, bascule, persistance du mode (230 tests) — 2026-10-20
- T-0019 — Sauvegarde localStorage, export/import JSON, réinitialisation du formulaire (197 tests) — 2026-10-20
- T-0017 — Ponts thermiques : EP ±10 % 46 -> 49/50, biais +1,8 % -> −0,4 % — 2026-10-20
- T-0013 — Validation DPE réels automatisée (`npm run validate`, baseline, analyse des écarts) — 2026-10-20
- T-0002 — Catalogues FAM/ECS_FAM contrôlés contre enums.js (37 tests) — 2026-10-20
- T-0015 — Logique du formulaire extraite dans `src/form.mjs` et testée (124 tests) — 2026-10-20
- T-0014 — Script d'archive de déploiement (`node package_deploy.mjs`) — 2026-10-20
- T-0012 — Tests unitaires de `src/` (68 tests, `npm test`) — 2026-10-20

- T-0076 — Maquette 3D : les ouvertures d'un même mur ne se superposent plus — 2026-10-26
- T-0075 — Fiabilité d'un DPE de maison ancienne en pierre face aux DPE de l'ADEME (cohorte comparable, rejeu, liste de 120 XML à télécharger) — 2026-10-26
- T-0074 — Export PDF de la saisie et des résultats (rapport imprimable, sans maquette 3D) — 2026-10-26
- T-0073 — Aide : surface habitable, plancher bas (emprise) et toiture, repères mesurés sur les DPE réels — 2026-10-26
- T-0072 — Convention de mesure des murs : dimensions intérieures (aide et champs précisés) — 2026-10-21
- T-0071 — Consolidation : 210 DPE de plus, contrôle aléatoire C ±10 % 83/94, période d’isolation lue par le rejeu, tables officielles identiques au moteur — 2026-10-21
- T-0070 — Aide à la saisie dans chaque section du formulaire (19 aides, états ouverts mémorisés) — 2026-10-21
- T-0069 — Dépôt officiel observatoire-dpe : inventaire et pistes (DPE 2.7, seuils de qualité, contrôle de cohérence) — IDEA
- T-0068 — Export XML au format des DPE de l’ADEME (estimation non officielle, relu à l’identique par le moteur) — 2026-10-21
- T-0067 — Mode simple : fourchette calibrée sur 45 000 maisons ADEME, couverture 59 % -> 80 % (79 % en contrôle indépendant) — 2026-10-21
- T-0066 — Ponts thermiques : la validation gonflait les ponts (géométrie, réponses oubliées) ; variante C ±10 % 91 -> 94 /105 — 2026-10-21
- T-0065 — Ventilation : drapeau post-2012 suivant le type (auxiliaires -34 %, variante B ±10 % 329 -> 343) — 2026-10-21
- T-0064 — Échantillon ADEME étendu (5000 maisons), analyse par segment : le biais suit l’étiquette, pas l’énergie — 2026-10-21

## Pitch produit (2026-10-20)
Modes simple/avancé (T-0008) ; fourchettes sur champs incertains (T-0009) ; résultats par année réglementaire (T-0010) et réglementations à venir (T-0011) ; robustesse : fonctions testées (T-0012) et éprouvées sur DPE réels (T-0013).
Ordre conseillé : le cœur du pitch est fait ; restent T-0018 (mode simple vs ADEME), T-0020 (DPE à +25 %), T-0001 (mobile / thème sombre) et les cas exclus T-0003..T-0006.

## Reprise
État de référence : `npm test` et `npm run validate` (résultats de référence dans `validation/README.md`, jamais recopiés ici). Audit du 2026-10-20 : `audit/RAPPORT.md`, une recommandation = un ticket (T-0036 à T-0056).
