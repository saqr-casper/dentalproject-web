import { PRODUCTS, CATEGORIES, catHref, mainCategory, priceLabel, productHref, productsIn, trail } from '../data/catalog';

/** The search palette's index: every product and category, as compact rows. */
export function GET() {
  const rows = [
    ...CATEGORIES.filter((c) => productsIn(c.id).length).map((c) => ({
      n: c.name,
      u: catHref(c),
      i: '',
      c: `Catégorie · ${trail(c)
        .map((x) => x.name)
        .join(' › ')}`,
      p: `${productsIn(c.id).length} produits`,
    })),
    ...PRODUCTS.map((p) => ({
      n: p.name,
      u: productHref(p),
      i: p.images[0]?.src ?? '',
      c: [p.brand, mainCategory(p)?.name].filter(Boolean).join(' · '),
      p: priceLabel(p) ?? '',
    })),
  ];
  return new Response(JSON.stringify(rows), { headers: { 'content-type': 'application/json' } });
}
