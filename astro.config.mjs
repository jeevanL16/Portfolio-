import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';

const siteUrl = process.env.SITE_URL?.trim() || undefined;

export default defineConfig({
  ...(siteUrl ? { site: siteUrl } : {}),
  output: 'static',
  trailingSlash: 'always',
  integrations: [react(), ...(siteUrl ? [sitemap()] : [])],
  build: {
    inlineStylesheets: 'always',
  },
  compressHTML: true,
  vite: {
    build: {
      cssMinify: true,
    },
  },
});
