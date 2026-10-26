// Aides à la saisie (T-0070) : un bloc par section du formulaire, affiché dans un « Aide à la saisie » repliable en tête de la section.
// Chaque aide : `but` (à quoi sert la section, ce qu'elle change), `trouver` (où relever l'information), `saisir` (procédure pas à pas, dans l'ordre des champs),
// `attention` (pièges fréquents et valeurs par défaut). Texte brut : l'interface l'échappe. Les intitulés de champs cités sont ceux du formulaire (un test vérifie
// que chaque section de l'interface a son aide).
export const AIDES = {
  mode: {
    titre: 'Choisir le niveau de détail',
    but: 'Le mode simple pose une douzaine de questions et reconstitue la maison avec des hypothèses courantes. Le mode avancé décrit chaque mur, plancher, fenêtre et équipement.',
    trouver: [
      'Un ancien DPE, les plans et les factures de travaux suffisent pour le mode simple.',
      'Pour le mode avancé, prévoyez un mètre (ou un télémètre laser) et une visite des combles, de la cave ou du vide sanitaire.'
    ],
    saisir: [
      'Commencez par le mode simple : la maison reconstituée sert de point de départ.',
      'Passez en mode avancé pour corriger ce qui s’écarte de la réalité (murs de plusieurs types, fenêtres différentes, chauffage mixte…).'
    ],
    attention: [
      'Le mode simple est approximatif : une isolation « je ne sais pas » donne une fourchette statistique plutôt qu’un chiffre exact.',
      'Le résultat reste une estimation sans valeur légale, même en mode avancé.'
    ]
  },
  logement: {
    titre: 'Le logement',
    but: 'Le code postal fixe la zone climatique (besoins de chauffage), l’altitude et l’année de construction fixent les hypothèses par défaut, la surface et les niveaux fixent les volumes. Ce sont les données qui pèsent sur tout le calcul.',
    trouver: [
      'Code postal et altitude : l’adresse ; l’altitude de la commune se lit sur une carte (Géoportail) ou sur la fiche de la commune.',
      'Année de construction : acte de vente, permis de construire, ancien DPE, mairie ou cadastre.',
      'Surface habitable : acte de vente, ancien DPE ou plans ; à défaut, mesurez.'
    ],
    saisir: [
      'Code postal : saisissez les 5 chiffres ; la zone climatique s’affiche sous le champ.',
      'Altitude : choisissez la classe de la commune (moins de 400 m, 400 à 800 m, plus de 800 m). En zones H1a, H2a et H2b la classe « plus de 800 m » n’existe pas dans la méthode.',
      'Surface habitable : la surface totale de la maison, tous niveaux chauffés ensemble. Reprenez-la d’un document (acte de vente, ancien DPE, plans) ; à défaut, mesurez chaque pièce côté intérieur et additionnez. Sont comptés les pièces, couloirs et placards ; hors murs, cloisons, escaliers, embrasures et parties de moins de 1,80 m de hauteur, sans garage, cave, combles non aménagés ni terrasse. Il n’est pas utile de saisir les pièces une à une dans l’outil.',
      'Niveaux chauffés : rez-de-chaussée, étages et combles aménagés habités comptent chacun pour un niveau.',
      'Hauteur sous plafond : mesurez dans une pièce courante ; la méthode utilise 2,5 m par défaut.',
      'Plancher intermédiaire lourd : cochez si les planchers d’étage sont en béton (dalle, entrevous et poutrelles béton) ; laissez décoché pour un plancher bois. Refends : longueur cumulée de la jonction entre les murs porteurs intérieurs et les murs extérieurs.'
    ],
    attention: [
      'Surface habitable et surface de plancher ne sont pas la même chose : prenez la surface habitable.',
      'Les seuils des étiquettes dépendent de la surface pour les petits logements.',
      'Un plancher intermédiaire lourd et des refends créent des ponts thermiques ; en cas de doute, ne cochez rien.'
    ]
  },
  murs: {
    titre: 'Murs',
    but: 'Les murs sont l’un des premiers postes de déperdition. Chaque mur est décrit par sa taille, ce qu’il y a derrière (extérieur, garage, voisin…), sa structure et son isolation.',
    trouver: [
      'Dimensions : plans, ou mesure au mètre ou au télémètre laser, façade par façade.',
      'Matériau et épaisseur : observation de l’embrasure d’une fenêtre ou d’une porte (épaisseur totale), matière visible (pierre, brique, parpaing), ancien DPE ou plans.',
      'Isolation : factures et devis de travaux (épaisseur, résistance R, année), garantie décennale, ancien DPE ; à défaut, sondage d’une prise ou d’un interrupteur.'
    ],
    saisir: [
      'Un mur par façade, ou par ensemble de façades identiques (même matériau, même isolation, même voisinage).',
      'Longueur et hauteur mesurées côté intérieur (dimensions intérieures, comme la surface habitable) et non arête à arête depuis l’extérieur : longueur du mur dans la maison, hauteur = hauteur sous plafond de chaque niveau, tous niveaux cumulés, jusqu’à l’égout du toit ; pour un pignon, renseignez aussi la hauteur au faîtage.',
      'Donne sur : extérieur, local non chauffé (garage, cellier, sous-sol), véranda, ou « Mitoyen : logement chauffé voisin » (aucune déperdition).',
      'Matériau de structure et épaisseur du mur hors isolant et doublage ; doublage intérieur (plâtre, brique…) s’il existe.',
      'Isolation : choisissez le mode selon l’information la plus sûre, dans cet ordre de préférence : U connu (étude thermique), résistance R, épaisseur d’isolant, année d’isolation, « isolé mais inconnu », et en dernier recours « je ne sais pas » (valeur selon l’année de construction).',
      'Surface opaque (facultatif) : saisissez-la seulement si vous l’avez relevée ; sinon elle vaut la surface brute moins les fenêtres et portes du mur.'
    ],
    attention: [
      'Pour un mur sur local non chauffé, la méthode réduit les déperditions : ne le déclarez pas « extérieur ».',
      '« Isolé, caractéristiques inconnues » et « je ne sais pas » ne sont pas équivalents : le second suppose la pratique de l’époque de construction.',
      'Les enduits isolants (chaux-chanvre, enduit correcteur) ne se cochent que s’ils sont avérés.',
      'La méthode 3CL ne fixe pas explicitement la convention de mesure ; les DPE réels suivent les dimensions intérieures (surface du plancher bas égale à la surface habitable, périmètre des murs de l’ordre de celui d’un rectangle de même surface). Mesurer à l’extérieur surestimerait les surfaces de murs d’environ 5 à 10 %.'
    ]
  },
  plancher_bas: {
    titre: 'Plancher bas',
    but: 'Le plancher bas perd de la chaleur vers le sol, un vide sanitaire, une cave ou un garage. Sa déperdition dépend aussi de la surface en contact avec le sol et de son isolation.',
    trouver: ['Plans, visite de la cave, du vide sanitaire ou du garage (isolant visible sous la dalle).', 'Factures d’isolation en sous-face ; ancien DPE.'],
    saisir: [
      'Sous le plancher : terre-plein (dalle sur le sol), vide sanitaire, sous-sol ou local non chauffé, garage, ou logement chauffé (aucune déperdition).',
      'Surface : surface au sol du niveau bas chauffé (l’emprise de la maison, mesurée à l’intérieur), pas la surface habitable totale. Elle lui est égale pour une maison de plain-pied ; sur les DPE réels elle vaut environ 60 % de la surface habitable pour deux niveaux et 45 % pour trois niveaux ou plus.',
      'Périmètre : demandé pour terre-plein, vide sanitaire et sous-sol ; c’est la longueur de dalle en contact avec l’extérieur, sans les murs mitoyens.',
      'Type de plancher : dalle béton, entrevous et poutrelles, plancher bois…',
      'Isolation : isolant en sous-face (cave, vide sanitaire) = par l’extérieur ; isolant au-dessus de la dalle, sous la chape = par l’intérieur.'
    ],
    attention: [
      'Un plancher « non isolé » n’est pas traité comme « isolation inconnue » : avec une dalle béton, la méthode compte aussi la masse thermique.',
      'Si plusieurs parties diffèrent (garage, cave, terre-plein), ajoutez un plancher par partie.'
    ]
  },
  toiture: {
    titre: 'Toiture et plafond',
    but: 'La toiture est souvent le meilleur levier d’amélioration : une maison mal isolée perd beaucoup par les combles.',
    trouver: [
      'Visite des combles : mesurez l’épaisseur d’isolant avec une règle, notez sa nature et sa position (sur le plancher ou sous les rampants).',
      'Factures de travaux d’isolation ; ancien DPE.'
    ],
    saisir: [
      'Un élément par partie différente : rampants aménagés, plafond sous combles perdus, toit-terrasse (voir l’aide « Comment décrire des combles aménagés ? »).',
      'Au-dessus du plafond : combles perdus (ventilés, tuiles classiques en général « fortement ventilés »), toiture directement sur l’extérieur, ou logement chauffé au-dessus.',
      'Surface : surface au sol pour des combles perdus ; surface suivant la pente pour des rampants. L’ensemble de la toiture et des plafonds représente à peu près la surface du niveau bas (autant que le plancher bas) pour une maison de plain-pied ou à étage sans débord.',
      'Isolation : épaisseur d’isolant mesurée en cm, ou résistance R de la facture ; par l’intérieur (sous les rampants, sous le plafond) ou par l’extérieur (sur le plancher des combles, sarking, toit-terrasse).'
    ],
    attention: [
      'Mesurez l’isolant à plusieurs endroits : son épaisseur n’est pas toujours uniforme.',
      'Les combles aménagés ne se décrivent pas comme des combles perdus : l’isolation est sous les rampants.'
    ]
  },
  fenetres: {
    titre: 'Fenêtres',
    but: 'Les fenêtres laissent passer la chaleur mais apportent aussi des gains solaires l’hiver ; leur orientation et leurs protections comptent autant que leur isolation.',
    trouver: [
      'Mesures au mètre, menuiseries par menuiserie ; plans ; factures de pose (type de vitrage, menuiserie, gaz).',
      'Marquages sur l’intercalaire (entre deux vitrages) : épaisseur de lame, gaz (« Ar » pour argon), éventuellement « Low-e ».'
    ],
    saisir: [
      'Une ligne par ensemble de fenêtres identiques sur le même mur : même vitrage, même menuiserie, mêmes dimensions.',
      'Dans le mur : le mur auquel elles appartiennent (l’orientation en découle) ; largeur et hauteur de la baie, dormant compris, vues de l’intérieur ; nombre d’éléments identiques.',
      'Type : fenêtre battante ou coulissante, porte-fenêtre ; vitrage : simple, double, triple ou survitrage ; menuiserie : PVC, bois, aluminium avec ou sans rupture de pont thermique.',
      'Fermeture : volet roulant, battant, persienne… ; pose : nu intérieur, nu extérieur ou en tunnel (position de la fenêtre dans l’épaisseur du mur).',
      'Gaz et épaisseur de lame : seulement en double ou triple vitrage ; cochez « isolation renforcée » si le vitrage est peu émissif (test du briquet : les reflets de la flamme sont de couleurs différentes selon les faces).'
    ],
    attention: [
      'Ne confondez pas dimensions de la vitre et dimensions de la baie.',
      'En cas de doute sur le gaz, choisissez « inconnu » (traité comme de l’air).',
      'Les portes-fenêtres se comptent ici, pas dans « Portes ».'
    ]
  },
  portes: {
    titre: 'Portes',
    but: 'La porte d’entrée et les portes donnant sur un garage ou un local non chauffé comptent pour une petite part des déperditions, mais une porte ancienne et mal jointée se remarque.',
    trouver: ['Mesure de la porte (une porte standard fait environ 0,9 m × 2,1 m, soit 1,9 m²).', 'Fiche du fabricant ou facture pour la valeur U éventuelle.'],
    saisir: [
      'Dans le mur : le mur où se trouve la porte ; surface d’une porte et nombre de portes identiques.',
      'Type : pleine ou vitrée, matériau (bois, PVC, métal), isolée ou non.',
      'U de la porte : seulement si un document le donne ; sinon la valeur par défaut du type est utilisée.',
      'Pose et joints d’étanchéité : comme pour les fenêtres.'
    ],
    attention: [
      'Une porte vitrée sur l’extérieur se compte en porte vitrée, pas en fenêtre.',
      'Une porte de garage ne se décrit que si le garage est dans le volume chauffé.'
    ]
  },
  ponts: {
    titre: 'Ponts thermiques',
    but: 'Les ponts thermiques sont les jonctions où l’isolation est interrompue (plancher / mur, menuiserie / mur…). Par défaut ils sont déduits de la géométrie avec les valeurs forfaitaires de la méthode.',
    trouver: ['Une étude thermique ou un ancien DPE (liste des ponts avec longueurs et valeurs k).'],
    saisir: [
      'Laissez « déduits » pour une estimation courante.',
      '« Modifier la liste des ponts » : la liste déduite devient modifiable. Pour chaque pont : type de liaison, mur concerné, longueur et valeur k (W/m·K). Laissez k vide pour la valeur forfaitaire.',
      '« Revenir aux ponts déduits » annule votre liste.'
    ],
    attention: [
      'Ne saisissez une valeur k que si elle est justifiée par un document : une valeur trop faible fausse l’étiquette.',
      'Une liste saisie remplace entièrement les ponts déduits : complétez-la pour toutes les liaisons.'
    ]
  },
  ventilation: {
    titre: 'Ventilation',
    but: 'La ventilation détermine le débit d’air renouvelé, donc les pertes par renouvellement d’air, et la consommation des auxiliaires (ventilateurs).',
    trouver: [
      'Repérez les bouches d’extraction (cuisine, salle de bains, WC) et les entrées d’air en haut des fenêtres ; le caisson de VMC se trouve souvent dans les combles.',
      'Facture ou notice du système (type, année d’installation).'
    ],
    saisir: [
      'Système : aération par les fenêtres seulement, entrées d’air avec extraction naturelle, VMC simple flux (autoréglable ou hygroréglable A ou B), VMC double flux, ventilation hybride…',
      'Pour une VMC, choisissez la période d’installation : « après 2012 » donne des ventilateurs plus sobres que les VMC plus anciennes.',
      '« Logement exposé sur plusieurs façades » : cochez dans presque tous les cas (maison isolée, ou mitoyenne d’un ou de deux côtés avec façades avant et arrière libres) ; décochez seulement si une seule façade est exposée.'
    ],
    attention: [
      'Des entrées d’air sans extraction mécanique ne forment pas une VMC.',
      'Une VMC double flux demande un échangeur : repérez deux réseaux de gaines.'
    ]
  },
  chauffage: {
    titre: 'Chauffage',
    but: 'Le type de générateur, son année et ses émetteurs fixent le rendement et l’énergie consommée : ce sont les informations qui pèsent le plus sur l’étiquette énergie et sur l’étiquette climat.',
    trouver: [
      'Plaque signalétique du générateur (marque, modèle, puissance, année de fabrication), carnet d’entretien, facture d’installation.',
      'Émetteurs : radiateurs en fonte (anciens), panneaux acier, plancher chauffant, convecteurs électriques…'
    ],
    saisir: [
      'Type de chauffage, puis modèle et année d’installation (la méthode distingue les générateurs par tranches d’années).',
      'Émetteurs (chauffage à eau) : radiateurs, plancher chauffant, ventilo-convecteurs ; âge des émetteurs ; « départ à haute température » si la chaudière chauffe à 65 °C ou plus (radiateurs fonte, anciennes chaudières).',
      'Programmation : aucune, programmateur central, par pièce, avec détection de présence.',
      'Puissance, ventouse, hors volume chauffé : facultatif ; SCOP ou COP d’une pompe à chaleur : fiche technique du fabricant, sinon valeur forfaitaire.',
      'Appoint bois : cochez si un poêle, insert ou foyer fermé chauffe une partie de la maison en plus. Deuxième installation : si deux parties de la maison ont des systèmes différents, renseignez la surface chauffée par chacune.'
    ],
    attention: [
      'Si l’année exacte est inconnue, prenez la tranche la plus plausible ; les différences de rendement entre tranches sont parfois importantes.',
      'Ne cochez « appoint bois » que si l’appoint chauffe réellement : un poêle décoratif ne compte pas.',
      'Le chauffage électrique dans la salle de bain s’ajoute séparément.'
    ]
  },
  ecs: {
    titre: 'Eau chaude sanitaire',
    but: 'L’eau chaude devient l’un des premiers postes de consommation dans un logement bien isolé ; son générateur et la longueur du réseau comptent.',
    trouver: ['Plaque du chauffe-eau ou du ballon (volume en litres, année) ; facture.', 'Pour un chauffe-eau thermodynamique : fiche technique (COP).'],
    saisir: [
      'Si la chaudière du chauffage produit aussi l’eau chaude, cochez « le même appareil que le chauffage ».',
      'Sinon : type de production (ballon électrique, chauffe-eau gaz, thermodynamique, solaire non géré), modèle ou année et volume du ballon.',
      'Réseau long : cochez si les points d’eau sont éloignés du ballon (rendement de distribution plus faible). « Ballon hors volume chauffé » : garage, cellier.',
      'Autre production : si une partie de la maison a son propre chauffe-eau, ajoutez-la avec la surface desservie.'
    ],
    attention: [
      'Un ballon hors volume chauffé a un rendement de distribution unique : « réseau long » est alors sans effet.',
      'Le solaire thermique n’est pas géré par l’outil.'
    ]
  },
  veranda: {
    titre: 'Véranda ou loggia fermée',
    but: 'Une véranda non chauffée agit comme un espace tampon : elle réduit les déperditions des murs qui la bordent, selon son vitrage et son orientation.',
    trouver: ['Plans ; mesure de la surface vitrée (toiture et parois) ; facture de pose.'],
    saisir: [
      'Cochez « véranda » puis indiquez l’orientation, la surface vitrée totale, la menuiserie et le vitrage.',
      'Dans « Murs », choisissez « Donne sur : véranda ou loggia fermée » pour chaque mur qui la borde ; sans cela la véranda n’est pas prise en compte.',
      'Cochez « mur isolé » si le mur entre le logement et la véranda est isolé.'
    ],
    attention: ['Une véranda chauffée fait partie du logement : décrivez-la en murs et fenêtres, pas ici.']
  },
  clim: {
    titre: 'Climatisation',
    but: 'Le refroidissement est compté dans la consommation, mais en France métropolitaine son poids reste faible.',
    trouver: ['Plaque de l’unité extérieure ou facture (type, année).'],
    saisir: [
      'Cochez « climatisation » si le logement est équipé d’une pompe à chaleur réversible.',
      'Choisissez le type (air/air, air/eau), l’année d’installation et la surface refroidie (vide : tout le logement).'
    ],
    attention: ['Seuls les systèmes fixes (pompe à chaleur réversible) sont proposés.']
  },
  pv: {
    titre: 'Électricité photovoltaïque',
    but: 'La production solaire consommée sur place réduit la consommation d’énergie du logement dans la méthode.',
    trouver: ['Facture ou contrat de l’installation : puissance en kWc, nombre de modules, orientation, inclinaison.'],
    saisir: [
      'Cochez « panneaux solaires photovoltaïques ».',
      'Nombre de panneaux (un panneau fait environ 1,6 m², soit environ 0,3 kWc), orientation, inclinaison (15° à 45° pour une toiture classique).'
    ],
    attention: ['Seule la part autoconsommée entre dans le calcul : l’effet sur l’étiquette est limité.', 'La revente du surplus n’est pas valorisée.']
  },
  simple_logement: {
    titre: 'Le logement (mode simple)',
    but: 'Ces cinq informations fixent la zone climatique, les hypothèses selon l’époque de construction et les volumes de la maison reconstituée.',
    trouver: ['Adresse, acte de vente ou ancien DPE (année, surface), plans.'],
    saisir: [
      'Code postal, altitude, année de construction, surface habitable, nombre de niveaux chauffés.',
      'La maison est reconstituée comme un rectangle sur le nombre de niveaux indiqué.'
    ],
    attention: ['Surface habitable : hors garage, cave, combles non aménagés ; voir l’aide du mode avancé pour la définition.']
  },
  simple_isolation: {
    titre: 'Isolation (mode simple)',
    but: 'Murs, combles et toiture sont les trois informations qui font le plus varier le résultat en mode simple.',
    trouver: ['Ancien DPE (qualité d’isolation), factures de travaux (épaisseurs), visite des combles pour mesurer l’isolant.'],
    saisir: [
      'Murs : cherchez d’abord un document (ancien DPE, facture d’isolation, plans du permis) ; à défaut, regardez l’épaisseur du mur à l’embrasure d’une fenêtre ou d’une porte et sondez une prise de courant : un doublage avec laine visible indique une isolation. Choisissez « moins de 10 cm » pour un doublage mince, « 10 cm ou plus » pour une isolation épaisse (laine de 10 cm et plus, isolation par l’extérieur).',
      'Type de combles : combles perdus (grenier non habité, on marche sur le plancher) ou combles aménagés (pièces sous les rampants).',
      'Isolation de la toiture : en combles perdus, soulevez la trappe et mesurez l’épaisseur de laine ou de ouate avec une règle ; en combles aménagés, relevez l’épaisseur sous les rampants (facture, ou sondage derrière une trappe).',
      'Si vous n’avez aucune information fiable, laissez « je ne sais pas » : l’outil retient alors la pratique courante de l’époque de construction et affiche une fourchette.'
    ],
    attention: ['« Je ne sais pas » est une réponse acceptée : le résultat s’accompagne alors d’une fourchette statistique plutôt que d’un chiffre précis.']
  },
  simple_fenetres: {
    titre: 'Fenêtres et ventilation (mode simple)',
    but: 'Le type de vitrage et le nombre de fenêtres par façade donnent la surface vitrée ; la ventilation détermine le renouvellement d’air.',
    trouver: ['Comptez les fenêtres de chaque façade (une porte-fenêtre compte pour une fenêtre) ; vitrage : épaisseur et marquage sur l’intercalaire.'],
    saisir: [
      'Vitrage : un double vitrage se reconnaît à la double réflexion d’une flamme ou d’un stylo posé contre la vitre ; les doubles vitrages récents portent une inscription sur l’intercalaire. Si les fenêtres sont mixtes, choisissez le vitrage le plus fréquent.',
      'Ventilation : fenêtres seules (aucune bouche), entrées d’air en haut des fenêtres avec extraction naturelle, VMC simple flux (bouches dans la cuisine et la salle de bains reliées à un caisson), VMC double flux (deux réseaux de gaines et un échangeur).',
      'Nombre de fenêtres par façade : comptez les fenêtres et portes-fenêtres de chaque façade (une porte-fenêtre compte pour une fenêtre) ; la ligne d’indication rappelle le nombre habituel pour votre surface.'
    ],
    attention: [
      'Les fenêtres sont comptées comme des éléments standard de 1,2 m × 1,2 m : si les vôtres sont très grandes ou très petites, passez en mode avancé.'
    ]
  },
  simple_chauffage: {
    titre: 'Chauffage et eau chaude (mode simple)',
    but: 'Le générateur de chauffage, son année et l’eau chaude donnent l’essentiel de la consommation et des émissions.',
    trouver: ['Plaque signalétique du générateur, facture d’installation, carnet d’entretien.'],
    saisir: [
      'Chauffage principal : l’appareil qui chauffe l’essentiel de la maison (chaudière, pompe à chaleur, poêle, radiateurs électriques…).',
      'Modèle et année d’installation : plaque signalétique, carnet d’entretien ou facture ; à défaut l’année approximative de remplacement de l’appareil (pas celle de la construction de la maison).',
      'Eau chaude : cochez « même appareil » si la chaudière produit aussi l’eau chaude (ballon relié à la chaudière) ; sinon indiquez le chauffe-eau (électrique, thermodynamique, gaz…) et son année ou son volume.'
    ],
    attention: ['Pour plusieurs systèmes, utilisez « Préciser » (deuxième installation, appoint bois) ou passez en mode avancé.']
  },
  simple_preciser: {
    titre: 'Préciser (mode simple)',
    but: 'Informations facultatives qui affinent le résultat quand vous les connaissez.',
    trouver: ['Visite de la cave ou du vide sanitaire (plancher bas), plans (mitoyenneté), fiche du chauffage (émetteurs).'],
    saisir: [
      'Isolation du plancher bas : isolé, non isolé ou inconnu.',
      'Maison mitoyenne : un ou deux pignons contre des logements chauffés (ils ne déperdent pas).',
      'Émetteurs, appoint bois, réseau d’eau chaude long, deuxième installation de chauffage, climatisation, photovoltaïque : cochez ou renseignez ce qui existe.',
      'Fourchette automatique : active par défaut ; décochez pour ne voir que le résultat central.'
    ],
    attention: ['Ne renseignez que ce que vous savez : un champ laissé vide reprend la valeur par défaut.']
  }
};

/** Identifiants des aides (une par section du formulaire). */
export const IDS_AIDES = Object.keys(AIDES);

/** Sections vérifiées par le test : chaque titre de section de l'interface doit pointer vers une aide. */
export function aideValide(a) {
  return !!(
    a &&
    a.titre &&
    a.but &&
    Array.isArray(a.trouver) &&
    a.trouver.length &&
    Array.isArray(a.saisir) &&
    a.saisir.length &&
    Array.isArray(a.attention) &&
    a.attention.length
  );
}
