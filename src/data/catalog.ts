import rawProducts from './catalog.json';
import rawCats from './categories.json';

/**
 * The shop: every product and category of dentalproject.ma (WooCommerce), captured as JSON by
 * scripts/catalog/build_data.mjs. Pages build from these helpers, so the catalogue stays
 * editable in one place.
 */

export type Product = {
  id: number;
  name: string;
  slug: string;
  path: string;
  sku: string;
  brand: string | null;
  cats: number[];
  short: string;
  desc: string;
  excerpt: string;
  price: number | null;
  regular: number | null;
  range: [number, number] | null;
  onSale: boolean;
  inStock: boolean;
  options: { name: string; values: string[] }[];
  images: { src: string; alt: string }[];
};

export type Category = {
  id: number;
  name: string;
  slug: string;
  parent: number;
  path: string;
};

/** Display names: a few of the shop's carry small typos. */
const NAMES: Record<string, string> = {
  'hygiene-et-desinfection': 'Hygiène et Désinfection',
  fraise: 'Fraise diamantée',
  'les-supports-de-fraises-haute-performance': 'Les supports de fraises haute performance',
};

/** Product names typed in capitals in the shop, shown in title case (the slug and address stay). */
const SMALL = new Set(['de', 'du', 'des', 'et', 'à', 'a', 'au', 'pour', 'le', 'la', 'les', 'en', 'avec', 'sans']);
const tidy = (name: string) =>
  name.length > 6 && name === name.toUpperCase() && /\p{Lu}{4}/u.test(name)
    ? name
        .split(' ')
        .map((w, i) => {
          const low = w.toLowerCase();
          if (i > 0 && SMALL.has(low)) return low;
          // References and short codes (001-014M, LX5, DV, MTA) stay as typed.
          if (/\d/.test(w) || w.length <= 3) return w;
          return low.charAt(0).toUpperCase() + low.slice(1);
        })
        .join(' ')
    : name;

export const PRODUCTS = (rawProducts as Product[]).map((p) => ({ ...p, name: tidy(p.name) }));
export const CATEGORIES: Category[] = (rawCats as Category[])
  .filter((c) => c.slug !== 'uncategorized')
  .map((c) => ({ ...c, name: NAMES[c.slug] ?? c.name }));

const byId = new Map(CATEGORIES.map((c) => [c.id, c]));
export const catById = (id: number) => byId.get(id);
export const catBySlug = (slug: string) => CATEGORIES.find((c) => c.slug === slug)!;
export const children = (id: number) => CATEGORIES.filter((c) => c.parent === id).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
// WordPress addresses end with a slash: /product/<slug>/, /product-category/<path>/.
export const catHref = (c: Category) => `${c.path}/`;
export const productHref = (p: Product) => `${p.path}/`;

function descendants(id: number) {
  const out = new Set([id]);
  const stack = [id];
  while (stack.length) {
    for (const k of children(stack.pop()!)) {
      out.add(k.id);
      stack.push(k.id);
    }
  }
  return out;
}

/** Products filed in a category or any of its subcategories; in stock first, priced first. */
export function productsIn(id: number) {
  const ids = descendants(id);
  return sortProducts(PRODUCTS.filter((p) => p.cats.some((c) => ids.has(c))));
}
export function sortProducts(list: Product[]) {
  return [...list].sort((a, b) => Number(b.inStock) - Number(a.inStock) || Number(!!b.images.length) - Number(!!a.images.length) || Number(!!b.price) - Number(!!a.price));
}

/** Root → category, for breadcrumbs. */
export function trail(c: Category) {
  const out: Category[] = [];
  let cur: Category | undefined = c;
  while (cur) {
    out.unshift(cur);
    cur = cur.parent ? byId.get(cur.parent) : undefined;
  }
  return out;
}

/** The deepest category a product is filed in (its "home" in the catalogue). */
export function mainCategory(p: Product) {
  const cs = p.cats.map((id) => byId.get(id)).filter(Boolean) as Category[];
  return cs.sort((a, b) => trail(b).length - trail(a).length)[0];
}

/** The brands most present in a category, for the menu notes and category cards. */
export function brandsIn(c: Category, n = 3) {
  const count = new Map<string, number>();
  for (const p of productsIn(c.id)) if (p.brand) count.set(p.brand, (count.get(p.brand) ?? 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1]).slice(0, n).map(([b]) => b);
}

/** The shop's top-level categories, in two families (the current "Produits" menu, split in two). */
export const EQUIPMENT = ['dentisterie-digitale', 'unit-dentaire', 'microscope-et-loupes', 'lasers', 'sterilisation', 'radiologie', 'compresseur-et-aspiration', 'petit-equipement'];
export const CONSUMABLES = [
  'implantologie-et-chirurgie',
  'tokuyama-dental',
  'fraise-et-polissage',
  'endodontie',
  'hygiene-et-desinfection',
  'accessoires-nichro',
  'usage-unique-et-accessoires',
  'empreinte',
  'instruments',
  'covid-19',
];

/** A category's picture: the first product photo inside it. */
export function coverOf(c: Category) {
  return productsIn(c.id).find((p) => p.images.length)?.images[0].src ?? null;
}

const fmt = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const money = (v: number) => `${fmt.format(v).replace(/ /g, ' ')} MAD`;
export function priceLabel(p: Product) {
  if (p.range) return `${money(p.range[0])} – ${money(p.range[1])}`;
  if (p.price) return money(p.price);
  return null;
}

export const bySlug = (slug: string) => PRODUCTS.find((p) => p.slug === slug)!;
