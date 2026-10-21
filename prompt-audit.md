# AUDIT TECHNIQUE COMPLET DU PROJET — LECTURE SEULE

Tu dois réaliser un **audit technique complet et approfondi de ce projet**.

---

# RÈGLE ABSOLUE : AUCUNE MODIFICATION DU PROJET

Cet audit est **strictement en lecture seule concernant le projet audité**.

Tu n'as absolument pas le droit de :

* modifier un fichier du projet ;
* supprimer un fichier du projet ;
* renommer ou déplacer un fichier du projet ;
* modifier la base de données du projet ;
* modifier la configuration du projet ;
* installer ou mettre à jour une dépendance ;
* générer automatiquement du code correctif dans le projet ;
* lancer un outil qui pourrait modifier le projet ;
* formater automatiquement le code ;
* effectuer un refactoring ;
* créer ou modifier des tickets du projet ;
* créer un commit Git ;
* modifier l'historique Git.

Tu peux uniquement **lire, analyser et exécuter des commandes/outils strictement non destructifs** permettant de comprendre et tester l'état actuel du projet.

Si un outil risque de modifier quoi que ce soit dans le projet, **ne l'utilise pas**.

L'objectif est de produire un **rapport d'audit et une liste de recommandations**, pas d'implémenter les corrections.

---

# EXCEPTION : FICHIERS DE TRAVAIL DE L'AUDIT

Tu disposes d'une fenêtre de contexte limitée. La conversation sera régulièrement compressée et tu risques donc de perdre une partie de ton raisonnement et de tes observations.

Pour éviter cette perte d'information, tu es autorisé à créer et modifier des **fichiers de travail dédiés à l'audit**, à condition qu'ils soient clairement séparés du projet audité.

Ces fichiers ne constituent pas des modifications du projet.

Si possible, crée un répertoire dédié tel que :

```text
audit/
```

ou, si un emplacement spécifique est déjà prévu pour les résultats d'audit, utilise celui-ci.

**Ne place jamais ces fichiers dans un emplacement où ils pourraient être confondus avec le code du projet.**

---

# RÈGLE ABSOLUE : PERSISTANCE DES OBSERVATIONS

Ne compte **jamais sur la mémoire de la conversation** pour conserver les informations importantes.

À chaque observation importante, constat, problème, hypothèse, recommandation ou décision méthodologique, **consigne immédiatement l'information dans les fichiers de travail de l'audit**.

Ne reporte pas cette prise de notes à la fin de l'audit.

Les notes doivent notamment conserver :

* les fichiers déjà examinés ;
* les composants déjà analysés ;
* les commandes importantes exécutées ;
* les résultats significatifs ;
* les problèmes identifiés ;
* les vulnérabilités potentielles ;
* les recommandations ;
* les hypothèses ;
* les points restant à vérifier ;
* les questions en suspens ;
* les décisions méthodologiques ;
* les catégories d'audit déjà couvertes ;
* les catégories restant à examiner ;
* les liens entre les différents constats.

---

# STRUCTURE RECOMMANDÉE DES NOTES

Lorsque cela est possible, utilise une structure similaire à :

```text
audit/
├── README.md
├── progress.md
├── files-reviewed.md
├── observations.md
├── recommendations.md
└── questions.md
```

### `README.md`

Contient :

* objectif de l'audit ;
* périmètre ;
* date de début ;
* commit audité ;
* branche ;
* règles de l'audit ;
* structure des fichiers de travail.

### `progress.md`

Contient l'état actuel de l'audit :

* ce qui a été fait ;
* ce qui est en cours ;
* ce qui reste à faire ;
* les catégories déjà couvertes ;
* les prochaines étapes recommandées.

### `files-reviewed.md`

Conserve la liste des fichiers, dossiers, modules ou composants déjà examinés.

Pour chaque élément important, indique si possible :

* chemin ;
* rôle ;
* niveau d'analyse ;
* observations importantes ;
* éventuels points restant à vérifier.

**Utilise ce fichier pour éviter de refaire inutilement une analyse déjà effectuée.**

### `observations.md`

Contient les constats détaillés.

Chaque observation devrait idéalement comporter :

```text
ID :
Domaine :
Sévérité :
Confiance :
Localisation :
Constat :
Preuve :
Impact :
Recommandation :
Statut :
```

### `recommendations.md`

Contient les recommandations consolidées au fur et à mesure.

Évite les doublons et rattache chaque recommandation aux constats concernés.

### `questions.md`

Contient les points qui nécessitent encore une vérification.

Pour chaque question :

* question ;
* raison ;
* information nécessaire ;
* méthode permettant de vérifier ;
* statut.

---

# RÈGLE IMPORTANTE : REPRISE APRÈS COMPRESSION DU CONTEXTE

La compression du contexte ne doit jamais provoquer une perte d'état de l'audit.

Après chaque compression, ou chaque fois que tu n'es plus certain de l'état exact de ton analyse :

1. relis `README.md` ;
2. relis `progress.md` ;
3. relis `files-reviewed.md` ;
4. consulte `observations.md` et `recommendations.md` lorsque nécessaire ;
5. vérifie ce qui a déjà été analysé ;
6. reprends l'audit à partir du dernier état connu.

**Ne recommence pas arbitrairement l'audit depuis le début.**

Avant chaque nouvelle phase importante, consulte `progress.md`.

Lorsque tu termines une phase significative, mets à jour `progress.md`.

---

# RÈGLE DE COHÉRENCE DES NOTES

Les notes persistantes sont une source de continuité, mais elles ne remplacent pas la vérification du projet.

Si une note indique :

> "Le fichier X contient une vulnérabilité."

tu dois pouvoir revenir au fichier X et vérifier le constat avant de le présenter comme confirmé dans le rapport final.

Si le code a changé ou si une observation précédente s'avère incorrecte :

* corrige la note ;
* indique si nécessaire qu'une observation précédente a été invalidée ;
* ne conserve jamais deux conclusions contradictoires sans expliquer laquelle est actuellement retenue.

---

# RÈGLE ABSOLUE : AUCUNE AFFIRMATION NON VÉRIFIÉE

Chaque fait précis cité dans le rapport — chemin de fichier, nom de fonction/classe, nombre de lignes, nombre de tests, nombre de commits, contenu d'un fichier, résultat d'une commande — doit correspondre à quelque chose que tu as **toi-même lu ou exécuté dans cette session**, sur le clone réellement fourni.

Jamais une estimation, un souvenir d'un projet similaire, ou une extrapolation plausible présentée comme un fait.

Concrètement :

* avant de citer un chemin de fichier, vérifie qu'il existe réellement ;
* avant de citer un nombre de lignes, mesure-le réellement ;
* avant de citer un nombre de tests, compte-les réellement ;
* avant de citer un nombre de commits ou un historique, exécute réellement les commandes Git nécessaires ;
* avant d'affirmer qu'une fonctionnalité existe, localise et vérifie son implémentation ;
* avant d'affirmer qu'une fonctionnalité est absente, effectue une recherche suffisamment exhaustive ;
* avant d'affirmer qu'une configuration est utilisée, vérifie son utilisation réelle ;
* avant d'affirmer qu'une dépendance est utilisée, recherche ses usages réels lorsque pertinent.

Si l'information ne peut pas être vérifiée avec les outils disponibles, dis explicitement :

> **Non vérifié : [information].**

Un rapport qui présente un fait inventé comme un constat **CONFIRMÉ** est un échec de cet audit, même si le reste de l'analyse est de qualité.

---

# 1. OBJECTIF DE L'AUDIT

Analyse le projet comme si tu étais un **architecte logiciel senior chargé d'effectuer une revue complète avant une phase importante de développement**.

Je veux identifier :

* les défauts actuels ;
* les risques techniques ;
* les problèmes d'architecture ;
* les problèmes de maintenabilité ;
* les problèmes de sécurité ;
* les problèmes de performance ;
* les problèmes de tests ;
* les problèmes de gestion des erreurs ;
* les incohérences ;
* la dette technique ;
* les duplications ;
* les dépendances problématiques ;
* les fonctionnalités fragiles ;
* les risques futurs ;
* les améliorations architecturales possibles ;
* les améliorations de qualité générale.

Ne cherche pas simplement des problèmes superficiels de style.

Cherche en priorité les problèmes qui pourraient :

1. provoquer des bugs ;
2. provoquer des failles de sécurité ;
3. rendre le projet difficile à maintenir ;
4. rendre les évolutions futures coûteuses ;
5. provoquer des problèmes de performances ;
6. provoquer des régressions ;
7. rendre le comportement difficile à comprendre ;
8. empêcher une bonne couverture de tests ;
9. créer une dette technique importante.

---

# 2. AVANT L'AUDIT

Commence par comprendre globalement le projet.

Inspecte notamment :

* l'arborescence ;
* le framework et les bibliothèques utilisées ;
* les fichiers de configuration ;
* les dépendances ;
* les scripts disponibles ;
* la documentation ;
* les tests ;
* les fichiers d'environnement et leur gestion ;
* la structure des données ;
* les points d'entrée de l'application ;
* l'architecture générale ;
* les conventions utilisées ;
* le système de build ;
* le système de déploiement s'il est présent ;
* l'historique Git si cela peut apporter des informations utiles.

Ne tire aucune conclusion avant d'avoir compris suffisamment le fonctionnement général du projet.

Si certaines parties du projet sont impossibles à analyser, indique-le explicitement.

Avant toute chose, exécute et consigne :

* `git rev-parse HEAD` ;
* `git branch --show-current` ou équivalent ;
* `git status --short` ;
* la date/heure de l'audit.

Cette information doit apparaître en tête du rapport final.

Consigne également ces informations dans les notes persistantes de l'audit.

---

# 3. MÉTHODE D'AUDIT

Procède de manière systématique.

Ne te contente pas de parcourir quelques fichiers importants et d'en déduire l'état général du projet.

Lorsque le projet est suffisamment volumineux :

1. cartographie d'abord l'ensemble du projet ;
2. identifie les composants critiques ;
3. identifie les points d'entrée ;
4. identifie les flux principaux ;
5. examine les composants critiques en profondeur ;
6. complète progressivement avec les composants secondaires ;
7. vérifie les interactions entre composants ;
8. consolide les constats ;
9. vérifie les recommandations avant de produire le rapport final.

Privilégie la **profondeur sur la quantité de constats**.

Un problème réel, démontré et correctement contextualisé vaut mieux que dix observations superficielles.

---

# 4. ANALYSE PAR FLUX

Lorsque cela est pertinent, ne limite pas l'analyse à chaque fichier individuellement.

Reconstitue les flux complets :

```text
entrée
  ↓
validation
  ↓
logique métier
  ↓
persistance / API / infrastructure
  ↓
traitement du résultat
  ↓
sortie
```

Pour les flux critiques, vérifie notamment :

* validation ;
* authentification ;
* autorisation ;
* gestion des erreurs ;
* transactions ;
* persistance ;
* logs ;
* retour utilisateur ;
* effets secondaires ;
* comportement en cas d'échec.

Cela permet d'identifier des problèmes qui ne sont visibles qu'en considérant plusieurs composants simultanément.

---

# 5. ARCHITECTURE

Analyse l'architecture globale.

Vérifie notamment :

* séparation des responsabilités ;
* séparation des couches ;
* couplage ;
* cohésion ;
* dépendances entre composants ;
* dépendances circulaires ;
* respect des frontières entre domaines ;
* responsabilités des classes/modules ;
* taille et complexité des composants ;
* organisation des dossiers ;
* extensibilité ;
* testabilité ;
* gestion des dépendances ;
* principes SOLID lorsqu'ils sont pertinents ;
* anti-patterns ;
* logique métier mélangée avec infrastructure/UI ;
* logique métier dupliquée ;
* responsabilités excessivement centralisées ;
* God objects ;
* abstractions inutiles ou excessives.

Ne recommande pas une architecture différente simplement parce qu'elle est plus moderne.

Une recommandation architecturale doit être justifiée par un problème concret observé dans le projet.

---

# 6. QUALITÉ DU CODE

Analyse le code en profondeur.

Recherche notamment :

* duplication ;
* code mort ;
* code inaccessible ;
* fonctions trop longues ;
* classes trop complexes ;
* responsabilités multiples ;
* conditions excessivement imbriquées ;
* logique difficile à comprendre ;
* noms ambigus ;
* conventions incohérentes ;
* valeurs magiques ;
* constantes mal gérées ;
* effets de bord ;
* dépendances implicites ;
* état global ;
* mauvaise gestion des ressources ;
* abstractions inutiles ;
* hacks ;
* contournements ;
* solutions temporaires devenues permanentes ;
* commentaires obsolètes ;
* commentaires compensant un code inutilement complexe ;
* incohérences entre les différentes parties du projet.

Distingue clairement :

* problème réel ;
* dette technique acceptable ;
* préférence personnelle ;
* amélioration facultative.

---

# 7. ROBUSTESSE

Cherche les situations dans lesquelles le logiciel pourrait fonctionner correctement dans le cas nominal mais échouer dans des situations réelles.

Analyse :

* entrées invalides ;
* données manquantes ;
* données inattendues ;
* valeurs nulles ;
* valeurs extrêmes ;
* erreurs réseau ;
* erreurs de fichiers ;
* erreurs de base de données ;
* dépendances indisponibles ;
* concurrence ;
* opérations interrompues ;
* états incohérents ;
* reprise après erreur ;
* transactions ;
* idempotence ;
* timeouts ;
* retry ;
* propagation des exceptions ;
* erreurs silencieuses ;
* erreurs masquées ;
* comportements indéterminés.

Cherche particulièrement les bugs difficiles à reproduire.

---

# 8. SÉCURITÉ

Effectue une revue de sécurité approfondie.

Analyse notamment :

* authentification ;
* autorisation ;
* permissions ;
* sessions ;
* tokens ;
* secrets ;
* variables d'environnement ;
* stockage des mots de passe ;
* informations sensibles ;
* logs ;
* injections ;
* SQL injection ;
* XSS ;
* CSRF ;
* SSRF ;
* path traversal ;
* command injection ;
* désérialisation dangereuse ;
* upload de fichiers ;
* validation des entrées ;
* contrôle des paramètres ;
* accès directs aux ressources ;
* IDOR ;
* sécurité des API ;
* CORS ;
* headers de sécurité ;
* configuration serveur ;
* dépendances vulnérables ;
* dépendances obsolètes ;
* exposition de fichiers/endpoints ;
* messages d'erreur trop détaillés ;
* données sensibles côté client.

Pour chaque vulnérabilité potentielle :

* localisation ;
* mécanisme ;
* scénario d'exploitation ;
* impact ;
* sévérité ;
* niveau de confiance ;
* recommandation.

Ne prétends pas qu'une vulnérabilité est exploitable si tu n'as pas suffisamment d'éléments pour l'établir.

---

# 9. PERFORMANCE ET OPTIMISATION

Analyse les performances sans effectuer d'optimisation toi-même.

Recherche notamment :

* requêtes inutiles ;
* N+1 queries ;
* appels réseau inutiles ;
* calculs répétés ;
* boucles coûteuses ;
* algorithmes inadaptés ;
* traitements synchrones bloquants ;
* problèmes mémoire ;
* allocations inutiles ;
* chargement excessif de données ;
* absence de pagination ;
* absence de cache lorsque pertinent ;
* cache mal invalidé ;
* traitements trop fréquents ;
* problèmes frontend ;
* bundle excessif ;
* ressources inutilement chargées ;
* I/O coûteuses ;
* problèmes de concurrence.

Distingue toujours :

**problème mesuré**

et

**risque potentiel à mesurer**.

Ne présente jamais une optimisation théorique comme un gain garanti.

---

# 10. BASE DE DONNÉES ET PERSISTANCE

Si le projet utilise une base de données, analyse :

* modèle ;
* relations ;
* contraintes ;
* index ;
* intégrité référentielle ;
* migrations ;
* requêtes ;
* transactions ;
* concurrence ;
* cohérence ;
* performances ;
* erreurs ;
* données sensibles ;
* accès ;
* permissions ;
* injections ;
* duplication ;
* suppression ;
* archivage ;
* évolution du schéma.

Recherche particulièrement les incohérences entre :

* modèle applicatif ;
* schéma réel ;
* migrations ;
* requêtes ;
* contraintes.

---

# 11. API / COMMUNICATION ENTRE COMPOSANTS

Si le projet possède des API ou communications entre composants, analyse :

* contrats ;
* validation des entrées ;
* validation des sorties ;
* erreurs ;
* codes HTTP ou équivalents ;
* versionnement ;
* idempotence ;
* authentification ;
* autorisation ;
* timeouts ;
* retry ;
* pagination ;
* filtrage ;
* limites ;
* rate limiting ;
* exposition de données ;
* cohérence des formats ;
* documentation.

---

# 12. FRONTEND / UI

Si un frontend existe, analyse :

* architecture ;
* composants ;
* gestion de l'état ;
* duplication ;
* formulaires ;
* validation ;
* erreurs ;
* accessibilité ;
* performances ;
* responsive ;
* états de chargement ;
* états vides ;
* états d'erreur ;
* sécurité ;
* dépendances ;
* design system ;
* séparation logique métier / présentation.

---

# 13. TESTS

Analyse sérieusement la stratégie de test.

Identifie :

* tests unitaires ;
* tests d'intégration ;
* tests end-to-end ;
* tests de sécurité ;
* tests de régression ;
* tests des cas limites ;
* tests des erreurs ;
* tests des composants critiques.

Évalue :

* couverture quantitative si disponible ;
* surtout couverture fonctionnelle réelle.

Recherche également :

* tests fragiles ;
* tests couplés à l'implémentation ;
* tests redondants ;
* zones critiques non testées ;
* tests limités au cas nominal ;
* mocks excessifs ;
* tests difficiles à maintenir.

Identifie les zones présentant un **risque élevé faute de tests**.

---

# 14. GESTION DES ERREURS ET OBSERVABILITÉ

Analyse :

* logs ;
* niveaux de logs ;
* informations sensibles dans les logs ;
* traçabilité ;
* messages d'erreur ;
* exceptions ;
* monitoring ;
* métriques ;
* diagnostics ;
* corrélation des événements ;
* capacité à comprendre un incident en production.

Pose-toi :

> "Si cette fonctionnalité tombe en production à 3h du matin, quelles informations permettent réellement de comprendre pourquoi ?"

---

# 15. CONFIGURATION ET ENVIRONNEMENTS

Analyse :

* séparation dev/test/production ;
* variables d'environnement ;
* configuration ;
* secrets ;
* valeurs par défaut ;
* build ;
* déploiement ;
* dépendances à la machine locale ;
* chemins absolus ;
* ports ;
* URLs ;
* cache ;
* base de données.

Recherche ce qui pourrait fonctionner chez le développeur mais échouer dans un autre environnement.

---

# 16. DÉPENDANCES

Analyse les dépendances :

* rôle ;
* nécessité ;
* version ;
* obsolescence ;
* sécurité ;
* maintenance ;
* duplication fonctionnelle ;
* dépendances transitives problématiques ;
* dépendance excessive par rapport au besoin.

Ne recommande pas de remplacer une dépendance simplement parce qu'une autre existe.

---

# 17. DOCUMENTATION

Évalue :

* README ;
* installation ;
* architecture ;
* configuration ;
* procédures ;
* fonctionnement interne ;
* API ;
* décisions techniques ;
* limitations connues ;
* déploiement ;
* récupération après incident.

Vérifie que la documentation correspond réellement au code actuel.

---

# 18. GIT ET HYGIÈNE DU PROJET

Analyse si possible :

* structure des commits ;
* cohérence ;
* fichiers ignorés ;
* secrets versionnés ;
* fichiers temporaires ;
* artefacts générés ;
* fichiers inutiles ;
* historique révélant des problèmes ;
* cohérence entre commits et fonctionnalités.

Ne modifie évidemment rien.

---

# 19. DETTE TECHNIQUE

Pour chaque dette importante, explique :

* problème ;
* cause probable, clairement présentée comme hypothèse si elle n'est pas démontrée ;
* risque ;
* circonstances dans lesquelles elle deviendra problématique ;
* caractère urgent ou non ;
* recommandation.

Évite de considérer toute imperfection comme une dette technique.

---

# 20. MAINTENABILITÉ ET ÉVOLUTIVITÉ

Imagine que tu doives reprendre ce projet dans 12 mois sans connaître son historique.

Identifie :

* zones difficiles à comprendre ;
* zones difficiles à modifier ;
* zones dangereuses à toucher ;
* dépendances cachées ;
* effets de bord ;
* connaissances implicites ;
* endroits où une petite modification pourrait provoquer une régression importante.

Évalue si l'architecture actuelle permet raisonnablement de faire évoluer le projet.

---

# 21. COHÉRENCE AVEC LES PRINCIPES DU PROJET

Le projet suit volontairement une philosophie privilégiant :

* qualité ;
* robustesse ;
* maintenabilité ;
* compréhension avant modification ;
* absence de hacks ;
* tests systématiques ;
* gestion des cas limites ;
* vérification réelle ;
* documentation ;
* nettoyage du code mort ;
* continuité du projet via tickets et documentation.

Ces principes constituent des critères d'audit supplémentaires.

Ils sont décrits dans `cadre.txt`.

Ne modifie pas ce fichier.

Indique les écarts importants entre ces principes et l'état réel du projet.

---

# 22. ANALYSE DU PROJET DE JEU

Le projet est un jeu de gestion/simulation de réseau électrique.

Le document `grid-zero-synthese.md` contient le brainstorming et les orientations fonctionnelles du projet.

Utilise ce document uniquement comme **contexte fonctionnel** permettant de comprendre l'objectif du logiciel.

Ne cherche pas à réécrire le game design.

Vérifie cependant si l'architecture et le code actuels semblent compatibles avec les ambitions décrites, notamment :

* moteur de simulation partagé ;
* séparation des modes de jeu ;
* simulation déterministe ;
* système de seed ;
* extensibilité des scénarios ;
* séparation simulation / présentation ;
* niveaux de fidélité différents ;
* génération procédurale ;
* éditeur de réseau ;
* scénarios ;
* événements ;
* sauvegardes ;
* évolution du modèle de simulation.

Si une décision technique actuelle risque de rendre difficile une fonctionnalité explicitement prévue, signale-le comme **risque d'architecture**.

Ne considère cependant pas une fonctionnalité future comme un bug simplement parce qu'elle n'existe pas encore.

---

# 23. ANALYSE DES RISQUES FUTURS

Identifie les choix qui pourraient devenir problématiques lorsque le projet grandira.

Pour chaque risque :

* pourquoi ;
* déclencheur probable ;
* effort futur de correction ;
* intérêt d'une action préventive maintenant.

---

# 24. OUTILS D'ANALYSE

Utilise les outils disponibles en lecture seule lorsque cela apporte une information fiable :

* analyse statique ;
* linters ;
* type checker ;
* tests existants ;
* analyse des dépendances ;
* Git ;
* métriques ;
* outils de sécurité ;
* profiling en lecture seule ;
* analyse des requêtes ;
* recherche dans le code.

Tu peux exécuter les tests existants si leur exécution est non destructive.

Si un outil échoue à cause de l'environnement, distingue :

* problème du projet ;
* problème de l'environnement ;
* problème inconnu.

Ne modifie jamais le projet pour faire fonctionner un outil.

---

# 25. NIVEAU DE CERTITUDE

Pour chaque constat :

### CONFIRMÉ

Directement démontré par une lecture ou une commande réellement effectuée.

Le constat doit pouvoir être retracé à une preuve précise.

### PROBABLE

Fortement suggéré par l'analyse, mais pas directement démontré.

### À VÉRIFIER

Hypothèse nécessitant une investigation supplémentaire.

Ne transforme jamais une hypothèse en fait.

Si tu ne peux pas expliquer **comment** tu as vérifié un constat, ne le classe pas CONFIRMÉ.

---

# 26. CLASSIFICATION DES PROBLÈMES

### CRITIQUE

Risque important pour la sécurité, l'intégrité des données ou le fonctionnement global.

### ÉLEVÉ

Problème susceptible de provoquer des bugs importants, une dette majeure ou une difficulté significative d'évolution.

### MOYEN

Problème réel mais dont l'impact est limité ou maîtrisable.

### FAIBLE

Amélioration de qualité, maintenabilité ou cohérence sans risque immédiat.

### INFORMATION

Observation utile ne nécessitant pas nécessairement d'action.

---

# 27. FORMAT DU RAPPORT FINAL

Le rapport doit être structuré ainsi :

## 0. Contexte de l'audit

* commit exact ;
* branche ;
* état de l'arbre de travail ;
* date/heure ;
* environnement si pertinent ;
* confirmation qu'il s'agit d'une lecture directe du dépôt.

## 1. Résumé exécutif

* état général ;
* principaux risques ;
* principales forces ;
* principaux axes d'amélioration.

**Ne donne pas de note globale au projet.**

## 2. Statistiques de l'audit

Lorsque réellement vérifiables :

* fichiers analysés ;
* lignes ;
* technologies ;
* dépendances ;
* tests ;
* résultats ;
* autres métriques.

## 3. Architecture

Tableau :

| ID | Sévérité | Confiance | Localisation | Constat | Impact | Recommandation |
| -- | -------- | --------- | ------------ | ------- | ------ | -------------- |

## 4. Qualité du code

Même format.

## 5. Robustesse

Même format.

## 6. Sécurité

Même format.

## 7. Performance

Même format.

## 8. Base de données

Même format si applicable.

## 9. API

Même format si applicable.

## 10. Frontend

Même format si applicable.

## 11. Tests

Même format.

## 12. Gestion des erreurs / observabilité

Même format.

## 13. Documentation

Même format.

## 14. Dépendances

Même format.

## 15. Configuration / déploiement

Même format.

## 16. Maintenabilité

Même format.

## 17. Dette technique

Même format.

---

# 28. LISTE CONSOLIDÉE DES RECOMMANDATIONS

Cette section est particulièrement importante.

Ne répète pas simplement les constats précédents.

Transforme-les en actions concrètes.

| ID | Priorité | Domaine | Recommandation | Problème traité | Effort estimé | Risque si reportée | Dépendances |
| -- | -------- | ------- | -------------- | --------------- | ------------- | ------------------ | ----------- |

Utilise :

* **P0** — traiter avant toute autre évolution ;
* **P1** — priorité importante ;
* **P2** — à planifier ;
* **P3** — amélioration secondaire.

La priorité doit prendre en compte :

**impact × risque × probabilité × coût du report**

Ne la détermine pas uniquement selon la facilité technique.

---

# 29. ROADMAP DE REMISE À NIVEAU

À partir des recommandations, propose un ordre logique de traitement.

Par exemple :

### Phase 1 — Sécurité / intégrité

### Phase 2 — Fondations architecturales

### Phase 3 — Robustesse

### Phase 4 — Tests

### Phase 5 — Performance

### Phase 6 — Maintenabilité / documentation

### Phase 7 — Améliorations secondaires

Adapte les phases aux problèmes réellement découverts.

Ne crée pas artificiellement des phases si elles ne sont pas nécessaires.

---

# 30. QUICK WINS

Identifie séparément les améliorations :

* peu coûteuses ;
* sans risque ;
* ayant un bénéfice clair.

Mais ne laisse pas les quick wins masquer les problèmes structurels.

---

# 31. PROBLÈMES À NE PAS CORRIGER IMMÉDIATEMENT

Identifie également les problèmes techniquement améliorables mais dont la correction immédiate serait probablement prématurée.

L'objectif est d'éviter le refactoring inutile.

---

# 32. QUESTIONS RESTANT EN SUSPENS

Liste les points que tu n'as pas pu déterminer avec certitude.

Pour chacun :

* question ;
* importance ;
* information nécessaire ;
* moyen recommandé pour l'obtenir.

---

# 33. RECOMMANDATIONS POUR LE FUTUR AGENT DE DÉVELOPPEMENT

Termine par une liste concise de règles ou précautions que l'agent de développement devra suivre lorsqu'il implémentera les recommandations.

Ces recommandations doivent être directement exploitables.

---

# 34. IMPORTANT : PAS DE CODE CORRECTIF

Tu peux montrer un très court extrait de code existant lorsqu'il est nécessaire pour expliquer un problème.

Mais **ne produis pas de patch, diff ou implémentation complète**.

L'objectif est que le rapport puisse ensuite être donné à un agent de développement qui réalisera les corrections séparément.

---

# 35. CONTRÔLE DE COUVERTURE DE L'AUDIT

Avant de terminer, vérifie que tu as effectivement examiné :

* architecture ;
* qualité du code ;
* robustesse ;
* sécurité ;
* performances ;
* base de données ;
* API ;
* frontend ;
* tests ;
* gestion des erreurs ;
* observabilité ;
* configuration ;
* dépendances ;
* documentation ;
* Git ;
* dette technique ;
* maintenabilité ;
* évolutivité ;
* risques futurs.

Si une catégorie n'est pas applicable au projet, indique-le explicitement.

---

# 36. CONTRÔLE FINAL DES CONSTATS

Avant de produire le rapport final :

1. relis les notes persistantes ;
2. vérifie que les observations importantes sont toujours cohérentes avec le code actuel ;
3. élimine les doublons ;
4. élimine les constats insuffisamment démontrés ;
5. transforme les hypothèses non vérifiées en "À VÉRIFIER" ;
6. vérifie les chemins et références importants ;
7. vérifie les statistiques ;
8. vérifie les niveaux de sévérité ;
9. vérifie que chaque recommandation correspond à un problème réel ;
10. vérifie qu'aucune recommandation ne repose uniquement sur une préférence personnelle ;
11. vérifie que les recommandations ne proposent pas inutilement de réécrire des composants fonctionnels ;
12. vérifie que les recommandations sont cohérentes entre elles.

---

# 37. EXIGENCE FINALE

**Ne modifie absolument rien dans le projet audité.**

Les seuls fichiers pouvant être créés ou modifiés sont les **fichiers de travail explicitement dédiés à l'audit**, dans le répertoire d'audit prévu à cet effet.

Le livrable final attendu est :

1. le **rapport d'audit** ;
2. la **liste priorisée et argumentée des recommandations** ;
3. les **questions restant en suspens**, lorsqu'il y en a.

Prends le temps nécessaire pour comprendre le projet avant de conclure.

**La qualité, la profondeur, la traçabilité et la fiabilité de l'audit sont prioritaires sur la rapidité.**

En cas de conflit entre vitesse et vérification, privilégie toujours la vérification.

En cas de manque de contexte, **consulte les notes persistantes avant de poursuivre**.

Ne prétends jamais avoir analysé quelque chose que tu n'as pas réellement analysé.
