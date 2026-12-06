// Construit le site dans dist/ : copie la page, le style et les photos, puis regroupe le JavaScript (Three.js inclus).
import { build } from 'esbuild';
import { cpSync, mkdirSync, rmSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist/assets', { recursive: true });
for (const f of ['index.html', 'style.css']) cpSync(f, `dist/${f}`);
cpSync('img', 'dist/img', { recursive: true });
await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2020',
  outfile: 'dist/assets/app.js',
});
console.log('dist/ prêt');
