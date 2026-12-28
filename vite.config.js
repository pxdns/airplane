import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { live } from './api/_live.js';
import { world, flight } from './api/_world.js';

const pages = ['index', 'globe', 'flights', 'compare', 'nearby', 'hangar', 'fly'];
const part = (n) => readFileSync(new URL(`./partials/${n}.html`, import.meta.url), 'utf8');
// Link previews need a full address, which Vercel provides at build time.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const layout = { name: 'layout', transformIndexHtml: { order: 'pre', handler: (html) => { const h = html.replace('<!--head-->', part('head')).replace('<!--top-->', part('top')).replace('<!--bottom-->', part('bottom')); return host ? h.replace('content="./og.jpg"', `content="https://${host}/og.jpg"`) : h; } } };
// The same /api routes that Vercel runs, for `npm run dev` and `npm run preview`
const serve = (server) => { for (const [path, fn] of Object.entries({ live, world, flight })) server.middlewares.use(`/api/${path}`, async (req, res) => { const { status, body } = await fn(new URL(req.url, 'http://x').searchParams); res.statusCode = status; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)); }); };
const api = { name: 'api', configureServer: serve, configurePreviewServer: serve };

export default defineConfig({ base: './', appType: 'mpa', plugins: [layout, api], build: { chunkSizeWarningLimit: 900, assetsInlineLimit: 2048, rollupOptions: { input: pages.map((p) => `${p}.html`) } } });
