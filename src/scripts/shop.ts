/**
 * The shop's interactions: the basket (kept in the visitor's browser and sent to Dental Project by
 * e-mail), the search palette, the catalogue filters, the product gallery.
 */

type QuoteItem = { slug: string; name: string; img: string; href: string; qty: number; price?: number; option?: string };
const KEY = 'dentalproject-panier';

const read = (): QuoteItem[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]');
  } catch {
    return [];
  }
};
const write = (items: QuoteItem[]) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {}
  window.dispatchEvent(new CustomEvent('quotechange'));
};

function renderCount() {
  const n = read().reduce((s, i) => s + i.qty, 0);
  document.querySelectorAll<HTMLElement>('[data-quote-count]').forEach((el) => {
    el.textContent = String(n);
    el.hidden = n === 0;
  });
}
renderCount();
window.addEventListener('quotechange', renderCount);
window.addEventListener('storage', (e) => e.key === KEY && renderCount());

// A short confirmation at the bottom of the screen.
let toastTimer = 0;
function toast(html: string) {
  let el = document.querySelector<HTMLElement>('.toast');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    document.body.append(el);
  }
  el.innerHTML = html;
  el.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el!.classList.remove('is-on'), 3200);
}

function add(item: Omit<QuoteItem, 'qty'>, qty = 1) {
  const items = read();
  const same = items.find((i) => i.slug === item.slug && (i.option ?? '') === (item.option ?? ''));
  if (same) same.qty += qty;
  else items.push({ ...item, qty });
  write(items);
  toast(`<strong>Ajouté à votre panier</strong><a href="/cart/">Voir mon panier →</a>`);
}

document.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-quote-add]');
  if (!btn) return;
  e.preventDefault();
  const scope = btn.closest('[data-buy]');
  const qty = Number(scope?.querySelector<HTMLInputElement>('[data-qty]')?.value || 1);
  const option = scope?.querySelector<HTMLSelectElement>('[data-option]')?.value || undefined;
  const price = Number(btn.dataset.quotePrice) || undefined;
  add({ slug: btn.dataset.quoteAdd!, name: btn.dataset.quoteName!, img: btn.dataset.quoteImg || '', href: btn.dataset.quoteHref || '', price, option }, Math.max(1, qty));
  btn.classList.add('is-added');
  setTimeout(() => btn.classList.remove('is-added'), 1200);
});

// Quantity steppers.
document.querySelectorAll<HTMLElement>('[data-stepper]').forEach((s) => {
  const input = s.querySelector<HTMLInputElement>('input')!;
  s.querySelectorAll<HTMLButtonElement>('button').forEach((b) =>
    b.addEventListener('click', () => {
      input.value = String(Math.max(1, Number(input.value || 1) + Number(b.dataset.step)));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }),
  );
});

// ───── The quote page ─────
const list = document.querySelector<HTMLElement>('[data-quote-list]');
if (list) {
  const form = document.querySelector<HTMLFormElement>('[data-quote-form]')!;
  const empty = document.querySelector<HTMLElement>('[data-quote-empty]')!;
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
  const fmt = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const money = (v: number) => `${fmt.format(v).replace(/ | /g, ' ')} MAD`;
  const totalEl = document.querySelector<HTMLElement>('[data-quote-total]');
  // Prices are the catalogue's public prices: the total is indicative, the team confirms it.
  const total = (items: QuoteItem[]) => {
    const priced = items.filter((i) => i.price);
    return { sum: priced.reduce((s, i) => s + i.price! * i.qty, 0), all: priced.length === items.length };
  };
  const draw = () => {
    const items = read();
    empty.hidden = items.length > 0;
    form.hidden = items.length === 0;
    if (totalEl) {
      const t = total(items);
      totalEl.hidden = !t.sum;
      totalEl.querySelector('strong')!.textContent = money(t.sum);
      totalEl.querySelector('small')!.textContent = t.all ? 'Total indicatif, confirmé par notre équipe' : 'Hors produits sur devis : notre équipe vous confirme le total';
    }
    list.innerHTML = items
      .map(
        (i, k) => `<li class="qitem">
          <a class="qitem__media" href="${esc(i.href)}">${i.img ? `<img src="${esc(i.img)}" alt="" loading="lazy">` : ''}</a>
          <div class="qitem__body"><a href="${esc(i.href)}">${esc(i.name)}</a>${i.option ? `<small>${esc(i.option)}</small>` : ''}<small class="qitem__price">${i.price ? money(i.price) : 'Prix sur demande'}</small></div>
          <div class="stepper"><button type="button" data-k="${k}" data-d="-1" aria-label="Moins">−</button><input value="${i.qty}" inputmode="numeric" data-k="${k}" aria-label="Quantité"><button type="button" data-k="${k}" data-d="1" aria-label="Plus">+</button></div>
          <button class="qitem__remove" type="button" data-remove="${k}" aria-label="Retirer">×</button>
        </li>`,
      )
      .join('');
  };
  draw();
  window.addEventListener('quotechange', draw);
  list.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const items = read();
    if (t.dataset.remove) {
      items.splice(Number(t.dataset.remove), 1);
      write(items);
    } else if (t.dataset.d) {
      const it = items[Number(t.dataset.k)];
      it.qty = Math.max(1, it.qty + Number(t.dataset.d));
      write(items);
    }
  });
  list.addEventListener('change', (e) => {
    const t = e.target as HTMLInputElement;
    if (!t.dataset.k) return;
    const items = read();
    items[Number(t.dataset.k)].qty = Math.max(1, Number(t.value) || 1);
    write(items);
  });
  const message = () => {
    const d = new FormData(form);
    const items = read();
    const lines = items.map((i) => `• ${i.qty} × ${i.name}${i.option ? ` (${i.option})` : ''}${i.price ? ` — ${money(i.price)}` : ''}`);
    const t = total(items);
    return [
      'Bonjour,',
      '',
      'Je souhaite commander les produits suivants :',
      ...lines,
      t.sum ? `Total indicatif : ${money(t.sum)}${t.all ? '' : ' (hors produits sur devis)'}` : '',
      '',
      d.get('message') ? String(d.get('message')) : '',
      `Nom : ${d.get('nom') || ''}`,
      `Cabinet / Société : ${d.get('societe') || ''}`,
      `Adresse de livraison : ${d.get('adresse') || ''}`,
      `Ville : ${d.get('ville') || ''}`,
      `Téléphone : ${d.get('tel') || ''}`,
      `E-mail : ${d.get('email') || ''}`,
    ]
      .filter((l, i, a) => !(l === '' && a[i - 1] === ''))
      .join('\n');
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    location.href = `mailto:${form.dataset.quoteMail}?subject=${encodeURIComponent('Commande depuis dentalproject.ma')}&body=${encodeURIComponent(message())}`;
    form.querySelector('[data-sent]')?.removeAttribute('hidden');
  });
}

// ───── Search palette ─────
type Hit = { n: string; u: string; i: string; c: string; p: string; k: string };
const panel = document.querySelector<HTMLElement>('[data-search]');
if (panel) {
  const input = panel.querySelector<HTMLInputElement>('[data-search-input]')!;
  const results = panel.querySelector<HTMLElement>('[data-search-results]')!;
  const hintHTML = results.innerHTML;
  let index: Hit[] | null = null;
  const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const load = async () => {
    if (index) return index;
    const r = await fetch('/search-index.json');
    index = ((await r.json()) as Hit[]).map((h) => ({ ...h, k: norm(`${h.n} ${h.c}`) }));
    return index;
  };
  const open = () => {
    panel.hidden = false;
    requestAnimationFrame(() => panel.classList.add('is-open'));
    document.documentElement.classList.add('search-open');
    input.focus();
    load();
  };
  const close = () => {
    panel.classList.remove('is-open');
    document.documentElement.classList.remove('search-open');
    setTimeout(() => (panel.hidden = true), 250);
  };
  document.querySelectorAll('[data-search-open]').forEach((b) => b.addEventListener('click', open));
  panel.querySelectorAll('[data-search-close]').forEach((b) => b.addEventListener('click', close));
  addEventListener('keydown', (e) => {
    if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !/input|textarea/i.test((e.target as HTMLElement).tagName))) {
      e.preventDefault();
      open();
    } else if (e.key === 'Escape' && !panel.hidden) close();
  });
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
  input.addEventListener('input', async () => {
    const q = norm(input.value.trim());
    if (q.length < 2) {
      results.innerHTML = hintHTML;
      return;
    }
    const words = q.split(/\s+/);
    const hits = (await load()).filter((h) => words.every((w) => h.k.includes(w))).slice(0, 24);
    results.innerHTML = hits.length
      ? hits
          .map(
            (h) => `<a class="hit" href="${esc(h.u)}"><span class="hit__media">${h.i ? `<img src="${esc(h.i)}" alt="" loading="lazy">` : ''}</span><span class="hit__body"><strong>${esc(h.n)}</strong><small>${esc(h.c)}</small></span>${h.p ? `<span class="hit__price">${esc(h.p)}</span>` : ''}</a>`,
          )
          .join('') + `<a class="hit hit--all" href="/shop/?q=${encodeURIComponent(input.value.trim())}">Voir tous les résultats dans le catalogue →</a>`
      : `<p class="search__hint">Aucun produit ne correspond à « ${esc(input.value.trim())} ». <a href="/contact-v2/">Demandez-nous</a> : notre équipe vous oriente vers le bon produit.</p>`;
  });
}

// ───── Catalogue filters (shop, categories, promotions) ─────
const shop = document.querySelector<HTMLElement>('[data-shop]');
if (shop) {
  const grid = shop.querySelector<HTMLElement>('[data-shop-grid]')!;
  const cards = [...grid.querySelectorAll<HTMLElement>('[data-item]')];
  const q = shop.querySelector<HTMLInputElement>('[data-f-q]');
  const sort = shop.querySelector<HTMLSelectElement>('[data-f-sort]');
  const brand = shop.querySelector<HTMLSelectElement>('[data-f-brand]');
  const stock = shop.querySelector<HTMLInputElement>('[data-f-stock]');
  const sale = shop.querySelector<HTMLInputElement>('[data-f-sale]');
  const chips = [...shop.querySelectorAll<HTMLButtonElement>('[data-f-cat]')];
  const count = shop.querySelector<HTMLElement>('[data-f-count]');
  const more = shop.querySelector<HTMLButtonElement>('[data-f-more]');
  const none = shop.querySelector<HTMLElement>('[data-f-none]');
  const PAGE = 24;
  let limit = PAGE;
  let cat = '';
  // A category chip stands for itself and all its subcategories: it carries their ids.
  const ids = new Map(chips.map((c) => [c.dataset.fCat!, new Set(c.dataset.ids!.split(' '))]));
  const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const params = new URLSearchParams(location.search);
  if (q && params.get('q')) q.value = params.get('q')!;
  const press = () => chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.fCat === cat)));
  if (params.get('cat') && ids.has(params.get('cat')!)) {
    cat = params.get('cat')!;
    press();
  }
  const price = (c: HTMLElement) => Number(c.dataset.price);
  const apply = (reset = true) => {
    if (reset) limit = PAGE;
    const words = norm(q?.value.trim() ?? '').split(/\s+/).filter(Boolean);
    const list = cards
      .filter(
        (c) =>
          (!cat || c.dataset.cats!.split(' ').some((id) => ids.get(cat)!.has(id))) &&
          (!words.length || words.every((w) => norm(c.dataset.name!).includes(w))) &&
          (!brand?.value || c.dataset.brand === brand.value) &&
          (!stock?.checked || c.dataset.stock === '1') &&
          (!sale?.checked || c.dataset.sale === '1'),
      )
      .sort((a, b) => {
        const by = sort?.value ?? 'default';
        if (by === 'asc') return (price(a) || 1e12) - (price(b) || 1e12);
        if (by === 'desc') return price(b) - price(a);
        if (by === 'name') return a.dataset.name!.localeCompare(b.dataset.name!, 'fr');
        return Number(a.dataset.order) - Number(b.dataset.order);
      });
    cards.forEach((c) => (c.hidden = true));
    list.forEach((c, i) => {
      grid.append(c);
      c.hidden = i >= limit;
    });
    if (count) count.textContent = `${list.length} produit${list.length > 1 ? 's' : ''}`;
    if (more) more.hidden = list.length <= limit;
    if (none) none.hidden = list.length > 0;
  };
  chips.forEach((chip) =>
    chip.addEventListener('click', () => {
      cat = cat === chip.dataset.fCat ? '' : chip.dataset.fCat!;
      press();
      apply();
    }),
  );
  q?.addEventListener('input', () => apply());
  [sort, brand, stock, sale].forEach((el) => el?.addEventListener('change', () => apply()));
  more?.addEventListener('click', () => {
    limit += PAGE;
    apply(false);
  });
  apply();
}

// ───── Product gallery ─────
document.querySelectorAll<HTMLElement>('[data-gallery]').forEach((g) => {
  const main = g.querySelector<HTMLImageElement>('[data-gallery-main]')!;
  g.querySelectorAll<HTMLButtonElement>('[data-thumb]').forEach((t) =>
    t.addEventListener('click', () => {
      main.src = t.dataset.thumb!;
      g.querySelectorAll('[data-thumb]').forEach((x) => x.setAttribute('aria-current', String(x === t)));
    }),
  );
});

// ───── Category tabs on the home page ─────
document.querySelectorAll<HTMLElement>('[data-tabs]').forEach((tabs) => {
  const buttons = [...tabs.querySelectorAll<HTMLButtonElement>('[data-tab]')];
  const panes = [...tabs.querySelectorAll<HTMLElement>('[data-pane]')];
  buttons.forEach((b) =>
    b.addEventListener('click', () => {
      buttons.forEach((x) => x.setAttribute('aria-selected', String(x === b)));
      panes.forEach((p) => {
        p.hidden = p.dataset.pane !== b.dataset.tab;
        if (!p.hidden) p.querySelectorAll('[data-reveal]').forEach((r) => r.classList.add('is-in'));
      });
    }),
  );
});
