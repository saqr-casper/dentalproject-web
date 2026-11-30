// Turns the WooCommerce Store API dumps of dentalproject.ma into the new site's data files, and downloads the images.
//   node build_data.mjs <site dir>
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
const { parse } = createRequire(process.cwd() + '/')('node-html-parser');

const SITE = process.argv[2];
const RAW = join(process.cwd(), 'raw');
mkdirSync(RAW, { recursive: true });

const products = JSON.parse(readFileSync('api/products.json', 'utf8'));
const cats = JSON.parse(readFileSync('api/cats.json', 'utf8'));
const posts = JSON.parse(readFileSync('api/posts.json', 'utf8')).filter((p) => !p.content.protected && p.status === 'publish');

const ent = (s) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&rsquo;/g, '’').replace(/&lsquo;/g, '‘').replace(/&ldquo;/g, '“').replace(/&rdquo;/g, '”')
    .replace(/&nbsp;/g, ' ').replace(/&laquo;/g, '«').replace(/&raquo;/g, '»').replace(/&hellip;/g, '…')
    .replace(/&ndash;/g, '–').replace(/&mdash;/g, '—').replace(/&quot;/g, '"').replace(/&#039;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const text = (html) => ent(parse(html || '').text).replace(/\s+/g, ' ').trim();
const pathOf = (url) => new URL(url).pathname.replace(/\/$/, '');

// ---------- Categories ----------
const catById = new Map(cats.map((c) => [c.id, c]));
const catOut = cats.map((c) => ({
  id: c.id,
  name: ent(c.name).replace(/\s+/g, ' ').trim(),
  slug: c.slug,
  parent: c.parent,
  path: pathOf(c.permalink), // /product-category/materiel/fauteuils-dentaires
}));

// ---------- Images ----------
const jobs = new Map(); // remote url -> local public path
function pick(img) {
  // The srcset candidate closest to ~900 px wide, else the original.
  const cands = (img.srcset || '')
    .split(',')
    .map((s) => s.trim().split(/\s+/))
    .filter((a) => a.length === 2)
    .map(([u, w]) => ({ u, w: parseInt(w) }))
    .filter((c) => c.w >= 600)
    .sort((a, b) => Math.abs(a.w - 900) - Math.abs(b.w - 900));
  return cands[0]?.u || img.src;
}
function localFor(url, dir) {
  if (jobs.has(url)) return jobs.get(url).out;
  const h = createHash('md5').update(url).digest('hex').slice(0, 10);
  const out = `/img/${dir}/${h}.webp`;
  jobs.set(url, { out, raw: join(RAW, h) });
  return out;
}

// ---------- Rich text ----------
const productPaths = new Set(products.map((p) => pathOf(p.permalink)));
const catPaths = new Set(catOut.map((c) => c.path));
const PAGE_MAP = {
  '': '/', '/about': '/about/', '/contact-v2': '/contact-v2/', '/contact-v1': '/contact-v2/', '/catalogue': '/catalogue/',
  '/formations': '/formations/', '/promotion': '/promotion/', '/evenements': '/evenements/', '/shop': '/shop/',
};
const postPaths = new Set(posts.map((p) => pathOf(p.link)));
// Brochures and product videos uploaded to WordPress: copied as they are into /docs and /media.
const files = new Map(); // remote url -> local public path
function fileFor(url) {
  const u = new URL(url, 'https://dentalproject.ma/');
  u.protocol = 'https:';
  const name = decodeURIComponent(u.pathname.split('/').pop()).replace(/[^\w.-]+/g, '-');
  const out = `/${/\.pdf$/i.test(name) ? 'docs' : 'media'}/${name}`;
  files.set(u.href, out);
  return out;
}
const video = (src, poster, title = '') =>
  `<figure class="embed embed--video"><video src="${fileFor(src)}"${poster ? ` poster="${localFor(new URL(poster, 'https://dentalproject.ma/').href.replace(/^http:/, 'https:'), 'd')}"` : ''} controls preload="none" playsinline></video>${title ? `<figcaption>${esc(title)}</figcaption>` : ''}</figure>`;
function mapHref(href) {
  if (!href || href.startsWith('#')) return null; // in-page anchors (WordPress tables of contents)
  try {
    const u = new URL(href, 'https://dentalproject.ma/');
    if (!/dentalproject\.ma$/.test(u.hostname)) return /^https?:/.test(u.protocol) ? u.href : null;
    const p = u.pathname.replace(/\/$/, '');
    if (/\/wp-content\/uploads\/.+\.(pdf|mp4)$/i.test(p)) return fileFor(u.href);
    if (productPaths.has(p) || catPaths.has(p) || postPaths.has(p)) return p + '/';
    if (p in PAGE_MAP) return PAGE_MAP[p];
    return null;
  } catch {
    return null;
  }
}

const KEEP = new Set(['h2', 'h3', 'h4', 'h5', 'h6', 'p', 'ul', 'ol', 'li', 'strong', 'b', 'em', 'i', 'br', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'a', 'blockquote', 'sup', 'sub', 'hr']);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function clean(html, imgDir) {
  if (!html || !html.trim()) return '';
  const root = parse(html);
  const out = [];
  const walk = (node, acc) => {
    for (const c of node.childNodes) {
      if (c.nodeType === 3) {
        // The settings of a WordPress video playlist, left as bare text by the API.
        if (/^\s*\{"type":"video"/.test(c.rawText)) continue;
        acc.push(esc(ent(c.rawText)));
        continue;
      }
      if (c.nodeType !== 1) continue;
      let tag = c.tagName.toLowerCase();
      if (tag === 'video') {
        const src = c.getAttribute('src') || c.querySelector('source')?.getAttribute('src') || c.querySelector('a')?.getAttribute('href');
        if (src) acc.push(video(src, c.getAttribute('poster')));
        continue;
      }
      if (tag === 'div' && /wp-playlist\b/.test(c.getAttribute('class') || '')) {
        for (const a of c.querySelectorAll('ol a[href$=".mp4"]')) acc.push(video(a.getAttribute('href'), null, text(a.innerHTML)));
        continue;
      }
      if (['script', 'style', 'svg', 'button', 'form', 'noscript', 'input'].includes(tag)) continue;
      if (tag === 'h1') tag = 'h2';
      if (tag === 'img') {
        const src = c.getAttribute('data-src') || c.getAttribute('src');
        if (src && !src.startsWith('data:')) {
          const abs = new URL(src, 'https://dentalproject.ma/').href;
          // Ask for the largest WP size by stripping -WxH, then the picker keeps it modest.
          acc.push(`<img src="${localFor(abs, imgDir)}" alt="${esc(ent(c.getAttribute('alt') || ''))}" loading="lazy" decoding="async">`);
        }
        continue;
      }
      if (tag === 'iframe') {
        const src = c.getAttribute('src') || c.getAttribute('data-src') || '';
        const yt = src.match(/youtube(?:-nocookie)?\.com\/embed\/([\w-]{6,})/);
        if (yt) acc.push(`<div class="embed"><iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}" title="Vidéo" loading="lazy" allowfullscreen></iframe></div>`);
        continue;
      }
      if (!KEEP.has(tag)) {
        walk(c, acc);
        continue;
      }
      if (tag === 'br' || tag === 'hr') {
        acc.push(`<${tag}>`);
        continue;
      }
      const inner = [];
      walk(c, inner);
      const body = inner.join('');
      if (tag === 'a') {
        const h = mapHref(c.getAttribute('href') || '');
        acc.push(h ? `<a href="${esc(h)}"${/^https?:/.test(h) ? ' target="_blank" rel="noopener"' : ''}>${body}</a>` : body);
        continue;
      }
      const plain = body.replace(/<[^>]+>/g, '').replace(/&nbsp;|\s/g, '');
      if (!plain && !/<img|<iframe|<video/.test(body) && !['td', 'th', 'tr'].includes(tag)) continue;
      acc.push(`<${tag}>${body}</${tag}>`);
    }
  };
  walk(root, out);
  return out.join('').replace(/ /g, ' ').replace(/(<br>\s*)+<\/(p|li)>/g, '</$2>').replace(/<p>(<br>\s*)+/g, '<p>').trim();
}

// ---------- Brands ----------
// The shop files most products under a "Fournisseur" attribute; the rest are recognised by name.
const SUPPLIER = {
  'SHINING 3D': 'Shining 3D', 'DOCTOR SMILE': 'Doctor Smile', UNIVET: 'Univet', MEDIN: 'Medin', CITISEN: 'Citisen', HYGITEX: 'Hygitex',
  CITAGENIX: 'Citagenix', 'AB DENTAL': 'AB Dental', DIPLOMAT: 'Diplomat', 'TOKUYAMA DENTAL': 'Tokuyama Dental', Hass: 'HASS', woodpecker: 'Woodpecker',
  mectron: 'Mectron', 'DABI ATLANTE': 'Dabi Atlante', EURONDA: 'Euronda', 'DENTAL DRY': 'Dental Dry', 'DURR DENTAL': 'Dürr Dental', DMEGA: 'Dmega',
  ANGELUS: 'Angelus', Spident: 'Spident', Sanctuary: 'Sanctuary', EVE: 'EVE', 'FALCON SURGICAL': 'Falcon Surgical', LASCOD: 'Lascod',
  ZHERMACK: 'Zhermack', MAXTER: 'Maxter', 'MEDICAL GLOVES': 'Medical Gloves', SOGEVA: 'Sogeva', NICHROMINOX: 'Nichrominox', LUVIS: 'Luvis',
  ACCUTRON: 'Accutron', JINME: 'Jinme', 'BAOLAI MEDICAL': 'Baolai Medical', DANVILLE: 'Danville', KAVO: 'KaVo', TKD: 'TKD',
  'B.A INTERNATIONAL': 'B.A International', 'SAEYANG KRAFIT': 'Saeyang', APIXIA: 'Apixia', ARDET: 'Ardet', 'Dento Viractis': 'Dento Viractis',
  DIVERSEY: 'Diversey', 'DENSIM OPTICS': 'Densim Optics',
};
const BRAND_RULES = [
  ['Shining 3D', /aoralscan|accufab|fabwash|fabcure|aostation/i], ['Megagen', /anyridge|\bst implant|kit chirurgical st\b|\bn2 le fauteuil/i],
  ['Tokuyama Dental', /palfique|estelite|estecem|universal bond|ionotite|curegrace|rebase ii|shield force|sofrliner|aquadist/i],
  ['Diplomat', /diplomat/i], ['Euronda', /euro(safe|seal|sonic)|aquafilter|autoclave/i], ['Doctor Smile', /\bwiser|pluser|simpler|\blws\b/i],
  ['Mectron', /piezosurgery|multipiezo|micropiezo/i], ['Woodpecker', /woodpecker/i], ['Dürr Dental', /tornado|teravac|cyclone/i],
];
const brandOf = (p) => {
  const f = (p.attributes || []).find((a) => a.name === 'Fournisseur')?.terms?.[0]?.name;
  if (f) return SUPPLIER[f] ?? f;
  const name = ent(p.name);
  return BRAND_RULES.find(([, re]) => re.test(name))?.[0] ?? null;
};

// ---------- Products ----------
const money = (minor, unit = 2) => Number(minor) / 10 ** unit;
const prodOut = products.map((p) => {
  const pr = p.prices;
  const u = pr.currency_minor_unit ?? 2;
  const price = money(pr.price, u);
  const regular = money(pr.regular_price, u);
  const range = pr.price_range ? [money(pr.price_range.min_amount, u), money(pr.price_range.max_amount, u)] : null;
  const images = p.images.map((im) => ({ src: localFor(pick(im), 'p'), alt: ent(im.alt || p.name) }));
  return {
    id: p.id,
    name: ent(p.name).replace(/\s+/g, ' ').trim(),
    slug: p.slug,
    path: pathOf(p.permalink), // /produit/<slug>
    sku: p.sku || '',
    brand: brandOf(p),
    cats: p.categories.map((c) => c.id),
    short: clean(p.short_description, 'd'),
    desc: clean(p.description, 'd'),
    excerpt: text(p.short_description || p.description).slice(0, 220),
    price: price || null,
    regular: p.on_sale && regular > price ? regular : null,
    range: range && range[0] !== range[1] ? range : null,
    onSale: !!p.on_sale,
    inStock: !!p.is_in_stock,
    options: (p.attributes || []).filter((a) => a.has_variations && a.terms?.length).map((a) => ({ name: ent(a.name), values: a.terms.map((t) => ent(t.name)) })),
    images,
  };
});

// ---------- Posts ----------
/** Drops the WordPress table of contents: its anchors do not survive the cleaning. */
function stripToc(html) {
  const i = html.indexOf('<p>Table des matières</p>');
  if (i < 0) return html;
  const re = /<\/?ul>/g;
  re.lastIndex = html.indexOf('<ul>', i);
  let depth = 0;
  let m;
  while ((m = re.exec(html))) {
    depth += m[0] === '<ul>' ? 1 : -1;
    if (depth === 0) return (html.slice(0, i) + html.slice(re.lastIndex)).trim();
  }
  return html;
}
const postOut = posts.map((p) => {
  const media = p._embedded?.['wp:featuredmedia']?.[0];
  const sized = media?.media_details?.sizes;
  const best = sized?.large?.source_url || sized?.medium_large?.source_url || media?.source_url;
  const terms = (p._embedded?.['wp:term']?.[0] || []).map((t) => ent(t.name));
  return {
    slug: p.slug,
    path: pathOf(p.link),
    title: text(p.title.rendered),
    date: p.date.slice(0, 10),
    category: terms[0] || 'Conseils',
    excerpt: text(p.excerpt.rendered).replace(/\s*\[…\]$/, '…'),
    image: best ? localFor(best, 'blog') : null,
    html: stripToc(clean(p.content.rendered, 'blog')),
  };
});

writeFileSync(join(SITE, 'src/data/catalog.json'), JSON.stringify(prodOut));
writeFileSync(join(SITE, 'src/data/categories.json'), JSON.stringify(catOut, null, 1));
writeFileSync(join(SITE, 'src/data/posts.json'), JSON.stringify(postOut, null, 1));
console.log(`products ${prodOut.length}, categories ${catOut.length}, posts ${postOut.length}, images ${jobs.size}`);
const brandCount = {};
prodOut.forEach((p) => (brandCount[p.brand || '—'] = (brandCount[p.brand || '—'] || 0) + 1));
console.log(brandCount);

// ---------- Download ----------
const list = [...jobs].map(([url, j]) => ({ url, ...j }));
writeFileSync('image_jobs.json', JSON.stringify(list));
let done = 0, fail = 0;
async function worker() {
  while (list.length) {
    const j = list.shift();
    if (existsSync(j.raw)) { done++; continue; }
    try {
      const r = await fetch(encodeURI(decodeURI(j.url)), { headers: { 'user-agent': 'Mozilla/5.0' } });
      if (!r.ok) throw new Error(r.status);
      writeFileSync(j.raw, Buffer.from(await r.arrayBuffer()));
      done++;
    } catch (e) {
      fail++;
      console.log('fail', j.url, e.message);
    }
  }
}
await Promise.all(Array.from({ length: 10 }, worker));
console.log(`downloaded ${done}, failed ${fail}`);

// Brochures and videos go straight into public/ (no conversion).
for (const [url, out] of files) {
  const dest = join(SITE, 'public', out);
  if (existsSync(dest)) continue;
  mkdirSync(join(dest, '..'), { recursive: true });
  const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0' } });
  if (!r.ok) { console.log('fail', url, r.status); continue; }
  writeFileSync(dest, Buffer.from(await r.arrayBuffer()));
  console.log('file', out);
}
