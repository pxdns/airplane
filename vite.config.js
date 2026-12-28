import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { live } from './api/_live.js';

// `npm run build` makes the site in dist/. `npm run build:single` makes one self-contained HTML file in dist-single/.
// Link previews need a full address, which Vercel provides at build time.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const ogUrl = { name: 'og-url', transformIndexHtml: (html) => (host ? html.replace('content="./og.jpg"', `content="https://${host}/og.jpg"`) : html) };

// The same /api/live that Vercel runs, for `npm run dev` and `npm run preview`
const serve = (server) => { server.middlewares.use('/api/live', async (req, res) => { const { status, body } = await live(new URL(req.url, 'http://x').searchParams); res.statusCode = status; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(body)); }); };
const api = { name: 'live-api', configureServer: serve, configurePreviewServer: serve };

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'single' ? [viteSingleFile()] : [ogUrl, api],
  build: { outDir: mode === 'single' ? 'dist-single' : 'dist', copyPublicDir: mode !== 'single', chunkSizeWarningLimit: 900 },
}));
