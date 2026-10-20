// Évolutions réglementaires du DPE : coefficient de conversion de l'électricité (jalons datés) et interdictions de location.
// Les calculs eux-mêmes (EP avec 2,3 / 1,9 / 1,7) viennent du moteur Open3CL ; ce module les met en regard des dates.
// Sources (à revérifier sur Légifrance avant toute décision) :
//  - 2,3 -> 1,9 au 01/01/2026 : arrêté du 13 août 2025 (JO du 26/08/2025), https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000052134589 (lien cité par le moteur Open3CL).
//  - 1,9 -> 1,7 au 01/01/2027 : arrêté du 19 août 2026 (JORF n° 0198 du 26/08/2026, texte 28, NOR VLOL2617030A), https://www.legifrance.gouv.fr/jorf/id/JORFTEXT000054747079
//    (art. 1 : annexe 3 de l'arrêté du 31/03/2021 ; art. 3-4 : attestation ADEME de la nouvelle étiquette pour les DPE existants ; art. 5 : abroge l'arrêté du 13/08/2025 ;
//    art. 6 : entrée en vigueur le 01/01/2027). Seuils des classes inchangés ; le moteur Open3CL implémente ce coefficient.
//  - Non pris en compte : arrêté du 11 juin 2026 (JORF n° 0188 du 13/08/2026, NOR VLOL2607636A, JORFTEXT000054673312), en vigueur le 01/01/2027 : mention « A0 », affichage des énergies renouvelables,
//    déperditions de renouvellement d'air détaillées (alignement directive UE 2024/1275), sans changement de seuils signalé.
//  - Interdictions de location : loi Climat et Résilience (loi n° 2021-1104 du 22 août 2021) et décret n° 2023-796 du 18 août 2023 : classe G depuis le 01/01/2025,
//    F à partir du 01/01/2028, E à partir du 01/01/2034 (métropole). Un projet d'assouplissement annoncé en 2026 n'est pas voté : non pris en compte.

export const LETTRES = 'ABCDEFG';

/** Jalons du coefficient de conversion de l'électricité en énergie primaire. `cle` = champ de `summarize().energie`. */
export const JALONS = [
  {
    id: 'avant2026',
    libelle: 'Jusqu’au 31 décembre 2025',
    debut: null,
    fin: '2025-12-31',
    coefficient: 2.3,
    cleEp: 'kwhEpM2_2_3',
    cleClasse: 'classeAvec2_3',
    source: 'Méthode 3CL-DPE 2021 (coefficient historique)'
  },
  {
    id: '2026',
    libelle: 'Depuis le 1er janvier 2026',
    debut: '2026-01-01',
    fin: '2026-12-31',
    coefficient: 1.9,
    cleEp: 'kwhEpM2_2026',
    cleClasse: 'classe2026',
    source: 'Arrêté du 13 août 2025 (JO du 26/08/2025)'
  },
  {
    id: '2027',
    libelle: 'À partir du 1er janvier 2027',
    debut: '2027-01-01',
    fin: null,
    coefficient: 1.7,
    cleEp: 'kwhEpM2_2027',
    cleClasse: 'classe2027',
    source: 'Arrêté du 19 août 2026 (JO du 26/08/2026, NOR VLOL2617030A)'
  }
];

/** Interdictions de location (décence énergétique), cumulatives : à partir de `debut`, les logements de classe `classe` ou pire ne sont plus louables. */
export const INTERDICTIONS_LOCATION = [
  { debut: '2025-01-01', classe: 'G' },
  { debut: '2028-01-01', classe: 'F' },
  { debut: '2034-01-01', classe: 'E' }
];

const estDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d)) && !Number.isNaN(Date.parse(d));

/** Statut d'un jalon à une date : 'passé', 'en vigueur' ou 'à venir'. */
export function statutJalon(jalon, date) {
  if (!estDate(date)) throw new Error(`Date invalide : ${date}`);
  if (jalon.debut && date < jalon.debut) return 'à venir';
  if (jalon.fin && date > jalon.fin) return 'passé';
  return 'en vigueur';
}

/** Jalon applicable à une date. */
export function jalonA(date) {
  if (!estDate(date)) throw new Error(`Date invalide : ${date}`);
  return JALONS.find((j) => (!j.debut || date >= j.debut) && (!j.fin || date <= j.fin));
}

/** Plus mauvaise de deux étiquettes. */
export const pire = (a, b) => LETTRES[Math.max(LETTRES.indexOf(a), LETTRES.indexOf(b))];

/** Classe la plus mauvaise encore louable à une date (ex. 2026 -> 'F'), ou null si aucune interdiction ne s'applique. */
export function pireClasseInterdite(date) {
  if (!estDate(date)) throw new Error(`Date invalide : ${date}`);
  const actives = INTERDICTIONS_LOCATION.filter((i) => date >= i.debut);
  if (!actives.length) return null;
  // la classe interdite la plus « haute » : E interdit => E, F, G interdites
  return actives.map((i) => i.classe).sort((a, b) => LETTRES.indexOf(a) - LETTRES.indexOf(b))[0];
}

/** Un logement d'étiquette `classe` peut-il être mis en location à cette date ? */
export function locationInterdite(classe, date) {
  const seuil = pireClasseInterdite(date);
  return seuil !== null && LETTRES.indexOf(classe) >= LETTRES.indexOf(seuil);
}

/**
 * Résultats du logement pour chaque jalon réglementaire.
 * @param result sortie de `summarize()` ; @param date date du jour (AAAA-MM-JJ)
 */
export function frise(result, date) {
  const classeGes = result.climat.classe;
  const lignes = JALONS.map((j) => {
    const classe = result.energie[j.cleClasse];
    return {
      id: j.id,
      libelle: j.libelle,
      coefficient: j.coefficient,
      source: j.source,
      statut: statutJalon(j, date),
      ep: result.energie[j.cleEp],
      classeEnergie: classe,
      classeGes,
      finale: pire(classe, classeGes)
    };
  });
  const inchange = lignes.every((l) => l.ep === lignes[0].ep);
  return { lignes, inchange };
}

/**
 * Situation du logement vis-à-vis des interdictions de location à chaque échéance, avec l'étiquette applicable à cette date
 * (coefficient en vigueur à la date de l'échéance).
 */
export function echeancesLocation(result, date) {
  const classeGes = result.climat.classe;
  return INTERDICTIONS_LOCATION.map((i) => {
    const j = jalonA(i.debut);
    const finale = pire(result.energie[j.cleClasse], classeGes);
    return {
      debut: i.debut,
      classeInterdite: i.classe,
      coefficient: j.coefficient,
      finale,
      interdite: locationInterdite(finale, i.debut),
      passee: i.debut <= date
    };
  });
}
