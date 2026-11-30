// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import preloadModules from './scripts/preload-modules.mjs';

// Static output deploys to Vercel or Netlify without an adapter.
export default defineConfig({
  // Custom domain (Nov 28, 2026): GitHub Pages serves it at the root, with public/CNAME.
  site: 'https://www.ifynotiffy.com',
  base: '/',
  output: 'static',
  integrations: [mdx(), react(), preloadModules()],
  // The Leta components (step 1.0 light/dark compare) import CSS and fonts from their packages,
  // so the server render bundles them instead of loading them from node_modules.
  vite: {
    resolve: { noExternal: ['@leta-io/components', '@leta-io/design-tokens', '@leta-io/icons'] },
    ssr: { noExternal: ['@leta-io/components', '@leta-io/design-tokens', '@leta-io/icons'] },
  },
  server: {
    host: true,
    port: 4477,
  },
});
