export const SITE = {
  name: 'Dental Project',
  tagline: 'Vente du matériel et consommable dentaire',
  title: 'Dental Project – vente du matériel et consommable dentaire',
  description:
    'Dental Project, Casablanca : vente du matériel et consommable dentaire. Dentisterie digitale, units, stérilisation, lasers, radiologie, implantologie, fraises, endodontie et consommables.',
};

export const CONTACT = {
  // The current footer and the 2024-2025 catalogue (the old contact page still says "24, rue Mausolée").
  street: '100, boulevard Moulay Idriss Ier',
  district: 'Quartier des Hôpitaux',
  city: 'Casablanca',
  zip: '20250',
  email: 'info@dentalproject.ma',
  tel: '+212 522 47 37 13',
  telHref: 'tel:+212522473713',
  hours: [
    { days: 'Lundi à Vendredi', time: '9h00 à 18h' },
    { days: 'Samedi', time: '9h à 13h' },
  ],
  maps: 'https://www.google.com/maps/search/?api=1&query=Dental+Project+100+boulevard+Moulay+Idriss+1er+Casablanca',
  // The map the current contact page embeds (the "Dental Project" pin).
  embed:
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3324.253878123794!2d-7.619204684948676!3d33.57275698073913!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0xda7d2af53a9f835%3A0x441ff5dcd987ccc3!2sDental+Project!5e0!3m2!1sfr!2sma!4v1561077110738!5m2!1sfr!2sma',
  // From the 2024-2025 catalogue (last page).
  tel2: '+212 522 47 34 01',
  tel2Href: 'tel:+212522473401',
  sav: '+212 662 864 082',
  savHref: 'tel:+212662864082',
};

/** The Rabat agency, from the 2024-2025 catalogue. */
export const RABAT = {
  street: '57, rue Napoli – L’Océan',
  city: 'Rabat',
  tel: '05 30 02 00 09',
  telHref: 'tel:+212530020009',
  email: 'dprabat@dentalproject.ma',
  maps: 'https://www.google.com/maps/search/?api=1&query=57+rue+Napoli+Oc%C3%A9an+Rabat',
};

/** "Nos Services", from the catalogue's presentation page. */
export const SERVICES = [
  { title: 'Services techniques', text: 'Un Service Après Vente qui répond le plus efficacement possible à toutes vos demandes.', icon: 'wrench' },
  { title: 'Formation', text: 'Des formations organisées en collaboration avec des Institutions Universitaires et des praticiens spécialisés.', icon: 'student' },
  { title: 'Conception de cabinets', text: 'Un accompagnement dans les différentes étapes de votre projet, de l’installation complète au petit équipement.', icon: 'chair' },
  { title: 'Livraison', text: 'Un service de livraison pour vos équipements et vos consommables.', icon: 'truck' },
  { title: 'Financement', text: 'Parlez-nous de votre projet : notre équipe vous présente les solutions de financement.', icon: 'handshake' },
] as const;

/** The Dental College university programme, from the catalogue (page 115). */
export const COLLEGE = {
  title: 'Programme Diplômes Universitaires Maroc 2024-2025',
  partners: 'Università degli Studi di Genova · Dental College',
  email: 'inscription@dentalcollege.ma',
  phones: ['06 61 30 96 29', '06 62 76 87 31'],
  programmes: [
    { title: 'Diplôme Universitaire d’Implantologie Orale', image: '/img/formations/implantologie-orale.webp' },
    { title: 'Diplôme Universitaire de Dentisterie Digitale', image: '/img/formations/dentisterie-digitale.webp' },
    { title: 'Diplôme Universitaire de Dentisterie Laser', image: '/img/formations/dentisterie-laser.webp' },
    { title: 'Diplôme Universitaire Européen de Dentisterie Esthétique et Restauratrice Avancées', image: '/img/formations/dentisterie-esthetique.webp' },
    { title: 'Diplôme Universitaire d’Endodontie Clinique et Restauratrice Avancées', image: '/img/formations/endodontie.webp' },
    { title: 'Diplôme Universitaire de Parodontologie', image: '/img/formations/parodontologie.webp' },
    { title: 'Diplôme Universitaire de Chirurgie Orale', image: '/img/formations/chirurgie-orale.webp' },
    { title: 'Diplôme Universitaire Chirurgie Osseuse Pré-implantaire', image: '/img/formations/chirurgie-osseuse-pre-implantaire.webp' },
    { title: 'Formation théorique, pratique et clinique en Orthodontie', image: '/img/formations/orthodontie.webp' },
  ],
};

/** The catalogue's table of contents: section, first page in the PDF, the matching shop category. */
export const CATALOGUE = {
  pdf: '/docs/catalogue-dental-project-2024.pdf',
  title: 'Catalogue 2024-2025',
  pages: 116,
  sections: [
    { label: 'Unit Dentaire', page: 4, cat: 'unit-dentaire' },
    { label: 'Microscope et Loupes', page: 9, cat: 'microscope-et-loupes' },
    { label: 'Lasers', page: 11, cat: 'lasers' },
    { label: 'Dentisterie digitale', page: 16, cat: 'dentisterie-digitale' },
    { label: 'Stérilisation', page: 24, cat: 'sterilisation' },
    { label: 'Radiologie', page: 28, cat: 'radiologie' },
    { label: 'Compresseur et Aspiration', page: 32, cat: 'compresseur-et-aspiration' },
    { label: 'Petit équipement', page: 34, cat: 'petit-equipement' },
    { label: 'Tokuyama Dental', page: 55, cat: 'tokuyama-dental' },
    { label: 'Implantologie et Chirurgie', page: 73, cat: 'implantologie-et-chirurgie' },
    { label: 'Hygiène et Désinfection', page: 82, cat: 'hygiene-et-desinfection' },
    { label: 'Fraise et Polissage', page: 88, cat: 'fraise-et-polissage' },
    { label: 'Endodontie', page: 93, cat: 'endodontie' },
    { label: 'Accessoires Nichrominox', page: 101, cat: 'accessoires-nichro' },
    { label: 'Usage Unique et Accessoires', page: 106, cat: 'usage-unique-et-accessoires' },
    { label: 'Empreinte', page: 111, cat: 'empreinte' },
    { label: 'Instruments', page: 112, cat: 'instruments' },
    { label: 'Formations', page: 115, cat: null },
  ],
};

export const SOCIAL = [
  { name: 'Facebook', href: 'https://www.facebook.com/dpmaroc/' },
  { name: 'Instagram', href: 'https://www.instagram.com/dentalproject.ma/' },
];

/** The Dental Project app, from the current site's "Mobile" page. */
export const APPS = [
  { name: 'Google Play', href: 'https://play.google.com/store/apps/details?id=com.dental.project.ecommerce.mob' },
  { name: 'App Store', href: 'https://apps.apple.com/fr/app/dental-project/id1422780433' },
];

/** The certification shown on the current home page slider. */
export const CERTIFICATION = { label: 'NM ISO 13485 V 2016', body: 'IMANOR', image: '/img/home/iso-13485.webp' };

/** The reassurances of the current home and "Présentation" pages. */
export const PROMISES = [
  { title: 'Service', text: 'de livraison', icon: 'truck' },
  { title: '99 %', text: 'des clients satisfaits', icon: 'spark' },
  { title: 'Satisfait', text: 'ou remboursé', icon: 'return' },
  { title: 'Paiement', text: 'sécurisé', icon: 'shield' },
  { title: 'Fournisseurs', text: 'confirmés', icon: 'handshake' },
] as const;

/** The current home page's three banners (each opens its category). */
export const BANNERS = [
  { kicker: 'Stérilisation', title: 'Le système de protection totale Euronda', href: '/product-category/sterilisation/', image: '/img/home/steril.webp' },
  { kicker: 'Endodontie', title: 'Endodontie avec un seul instrument', href: '/product-category/endodontie/', image: '/img/home/endo-medin.webp' },
  { kicker: 'Hygiène', title: 'Nettoyage et désinfection de matériels et surface', href: '/product-category/hygiene-et-desinfection/', image: '/img/home/desinf.webp' },
];

/** The current home page slider, slide by slide. */
export const SLIDES = [
  {
    kicker: 'Megagen · AnyRidge® · ST™',
    title: 'Solutions de pointe pour les professionnels d’implantologie',
    href: '/product-category/accessoires-nichro/implantologie-et-chirurgie-accessoires-nichro/megagen-implant/',
    image: '/img/home/megagen.webp',
  },
  {
    kicker: 'Installation complète',
    title: 'Pack nouvelle installation à partir de 210.000 Dhs',
    href: '/contact-v2/',
    image: '/img/home/pack-installation.webp',
  },
  { kicker: 'Doctor Smile', title: 'Nouveau Simpler : laser diode pour la dentisterie', href: '/product/simpler/', image: '/img/home/simpler.webp' },
  { kicker: 'Doctor Smile', title: 'Wiser : innovation et design, portable et rechargeable', href: '/product-category/lasers/', image: '/img/home/wiser.webp' },
  { kicker: 'Microcopy · NeoDiamond® · NeoBurr®', title: 'Fraises dentaires stériles', href: '/product-category/fraise-et-polissage/', image: '/img/home/neodiamond.webp' },
  { kicker: 'Tokuyama Dental · Japon', title: 'Composites, adhésifs et ciments Tokuyama', href: '/product-category/tokuyama-dental/', image: '/img/home/tokuyama.webp' },
];

/** "Nos partenaires", the brands on the last page of the 2024-2025 catalogue. */
export const BRANDS = [
  'Tokuyama Dental',
  'Diplomat',
  'Euronda',
  'Doctor Smile',
  'Shining 3D',
  'Megagen',
  'Univet',
  'Dmega',
  'Castellini',
  'Luvis',
  'Dabi Atlante',
  'Dürr Dental',
  'Mectron',
  'Accutron',
  'Saeyang',
  'HASS',
  'Microcopy',
  'Sanctuary',
  'Neomem',
  'Dento-Viractis',
  'Medin',
  'Angelus',
  'Jinme',
  'EVE',
  'Spident',
  'Lascod',
  'Citisen',
  'Nichrominox',
];
