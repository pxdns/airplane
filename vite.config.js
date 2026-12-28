import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build` makes the site in dist/. `npm run build:single` makes one self-contained HTML file in dist-single/.
// Link previews need a full address, which Vercel provides at build time.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const ogUrl = { name: 'og-url', transformIndexHtml: (html) => (host ? html.replace('content="./og.jpg"', `content="https://${host}/og.jpg"`) : html) };

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'single' ? [viteSingleFile()] : [ogUrl],
  build: { outDir: mode === 'single' ? 'dist-single' : 'dist', copyPublicDir: mode !== 'single', chunkSizeWarningLimit: 900 },
}));
