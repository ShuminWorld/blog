// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import remarkGfm from 'remark-gfm';

// https://astro.build/config
export default defineConfig({
  site: 'https://shumin.co.kr',

  markdown: {
    remarkPlugins: [remarkGfm],
    shikiConfig: {
      // Dual themes: light/dark switch via .dark class on <html>
      themes: {
        light: 'github-light-high-contrast',
        dark: 'github-dark-high-contrast',
      },
      wrap: true,
    },
  },

  vite: {
    plugins: [tailwindcss()],
    build: {
      rollupOptions: {
        // pagefind assets are generated after build, so exclude from bundle resolution
        external: ['/pagefind/pagefind-ui.js'],
      },
    },
  },

  integrations: [
    mdx({ remarkPlugins: [remarkGfm] }),
    sitemap({
      filter: (page) => !new URL(page).pathname.startsWith('/admin'),
    }),
  ],
});
