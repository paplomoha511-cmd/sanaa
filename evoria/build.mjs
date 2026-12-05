// Construit le site dans dist/ : copie les pages et regroupe le JavaScript (Three.js inclus).
import { build } from 'esbuild';
import { cpSync, mkdirSync, rmSync } from 'node:fs';

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist/assets', { recursive: true });
for (const f of ['index.html', 'style.css', 'admin.html', 'admin.js']) cpSync(f, `dist/${f}`);
await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2020',
  outfile: 'dist/assets/app.js',
});
console.log('dist/ prêt');
