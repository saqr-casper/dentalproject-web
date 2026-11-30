import { defineConfig } from 'astro/config';

// Pages build to /about/index.html, /product/<slug>/index.html, /product-category/<path>/index.html:
// served as /about/, /product/<slug>/…, the same addresses as the current WordPress site, so existing
// links and search results keep working.
export default defineConfig({
  site: 'https://dentalproject.ma',
  build: { format: 'directory' },
  trailingSlash: 'ignore',
});
