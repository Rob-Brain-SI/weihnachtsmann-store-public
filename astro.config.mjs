import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Immer www: Die Weiterleitung ohne www -> www (mit Pfad!) macht eine Cloudflare Redirect Rule, siehe docs/DEPLOY.md.
export default defineConfig({
  site: 'https://www.weihnachtsmann.store',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/go/') && !page.includes('/meine-geschenkliste/'),
      changefreq: 'daily',
    }),
  ],
});
