import { CONSUMABLES, EQUIPMENT, brandsIn, catBySlug, catHref, productsIn } from './catalog';

/** The header's menus, built from the shop's own categories (with their live product counts). */
const link = (slug: string) => {
  const c = catBySlug(slug);
  const brands = brandsIn(c, 2);
  return { label: c.name, href: catHref(c), note: `${productsIn(c.id).length} produits${brands.length ? ` · ${brands.join(', ')}` : ''}` };
};

export type NavItem = {
  label: string;
  href: string;
  all?: { label: string; note: string };
  children?: { label: string; href: string; note: string }[];
};

export const NAV: NavItem[] = [
  {
    label: 'Équipements',
    href: '/shop/',
    all: { label: 'Tout le catalogue', note: 'Plus de 500 produits, équipements et consommables' },
    children: EQUIPMENT.map(link),
  },
  {
    label: 'Consommables',
    href: '/shop/',
    all: { label: 'Tout le catalogue', note: 'Plus de 500 produits, équipements et consommables' },
    children: CONSUMABLES.map(link),
  },
  { label: 'Présentation', href: '/about/' },
  { label: 'Catalogue', href: '/catalogue/' },
  {
    label: 'Actualités',
    href: '/promotion/',
    children: [
      { label: 'Promotion', href: '/promotion/', note: 'Les offres du moment' },
      { label: 'Formations', href: '/formations/', note: 'Avec des institutions universitaires' },
      { label: 'Événements', href: '/evenements/', note: 'Salons, congrès et rencontres' },
    ],
  },
];
