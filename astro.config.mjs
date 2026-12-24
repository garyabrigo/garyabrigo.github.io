// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  // Addresses published before English moved to / and Spanish to /es/.
  redirects: {
    '/en': '/',
    '/en/projects/[id]': '/projects/[id]',
    '/proyectos/[id]': '/es/proyectos/[id]'
  },
  output: 'static',
  site: 'https://garyabrigo.github.io',
  integrations: [sitemap()],
  build: {
    format: 'directory',
  },
});
