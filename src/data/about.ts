import { PRODUCTS } from './catalog';

/** The "Présentation" page of the current site, word for word. */
export const LETTER = {
  greeting: 'Chers Docteurs',
  text: 'De nos jours, la Dentisterie est un domaine qui connait une évolution remarquable… Les praticiens sont toujours en quête des meilleures solutions pour satisfaire les patients les plus exigeants. L’équipe Dental Project, réitère son engagement de vous accompagner dans les différentes étapes de votre projet à travers une panoplie de produits et équipements proposés dans la nouvelle édition de notre catalogue.',
};

export const MISSION_INTRO = 'Notre mission se résume en trois volets :';

export const MISSION = [
  {
    title: 'Vous accompagner au quotidien',
    text: 'Vous accompagner au quotidien dans l’évolution de votre métier en vous proposant les produits les plus innovants et efficaces pour atteindre le résultat souhaité, avec un maximum de confort et de sécurité, tout en offrant les prix les plus compétitifs du marché.',
  },
  {
    title: 'Des formations',
    text: 'Vous assurer une meilleure utilisation des produits par le biais des formations organisées en collaboration avec des Institutions Universitaires et des praticiens spécialisés.',
  },
  {
    title: 'Un Service Après Vente',
    text: 'Vous offrir un Service Après Vente qui répondra le plus efficacement possible à toutes vos demandes.',
  },
];

export const MOTIVATION = 'Notre motivation réside dans la passion que nous portons à notre métier…';

export const VISION = {
  title: 'Donner un sens à la performance.',
  text: 'Nous voulons faire de Dental Project une entreprise véritablement durable en accordant une attention particulière à la satisfaction de nos clients et au dévouement de notre équipe.',
};

export const VALUES = 'L’honnêteté et la sincérité dans tout ce que nous faisons.';

export const CLOSING =
  'En espérant que notre travail répondra à vos attentes, notre équipe reste à votre disposition et aura le plaisir de répondre à toutes vos questions.';

const brands = new Set(PRODUCTS.map((p) => p.brand).filter(Boolean));

/** Figures taken from the site itself: the catalogue's own counts, the home page's reassurances and certification. */
export const FACTS = [
  { value: `${Math.floor(PRODUCTS.length / 50) * 50}+`, label: 'produits dans le catalogue en ligne' },
  { value: `${Math.floor(brands.size / 5) * 5}+`, label: 'marques et fournisseurs confirmés' },
  { value: '99 %', label: 'des clients satisfaits' },
  { value: 'ISO 13485', label: 'Certification NM ISO 13485 V 2016' },
];
