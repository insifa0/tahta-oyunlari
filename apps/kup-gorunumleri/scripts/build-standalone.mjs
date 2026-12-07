import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const appDir = path.resolve(__dirname, '..');
const workspaceRoot = path.resolve(appDir, '..', '..');

async function buildStandalone() {
  const result = await esbuild.build({
    entryPoints: [path.join(appDir, 'src/main.js')],
    bundle: true,
    minify: true,
    format: 'iife',
    target: ['es2020'],
    outdir: path.join(workspaceRoot, 'dist-standalone'),
    write: false,
  });

  let jsBundle = '';
  let cssBundle = '';

  for (const file of result.outputFiles) {
    if (file.path.endsWith('.js')) {
      jsBundle = file.text;
    } else if (file.path.endsWith('.css')) {
      cssBundle = file.text;
    }
  }

  if (!cssBundle) {
    cssBundle = fs.readFileSync(path.join(appDir, 'src/styles.css'), 'utf8');
  }

  const safeJs = jsBundle.replace(/<\/script>/gi, '<\\/script>');
  const safeCss = cssBundle.replace(/<\/style>/gi, '<\\/style>');

  const html = `<!DOCTYPE html>
<html lang="tr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
    <title>Birim Küpler 3B — 6 Yön Görünümü</title>
    <style>${safeCss}</style>
  </head>
  <body>
    <div id="app"></div>
    <script>${safeJs}</script>
  </body>
</html>
`;

  const outDir = path.join(workspaceRoot, 'standalone');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'kup-gorunumleri.html');
  fs.writeFileSync(outPath, html, 'utf8');
  const sizeKb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
  console.log(`Standalone offline HTML generated: ${outPath} (${sizeKb} KB)`);
}

buildStandalone().catch((err) => {
  console.error('Standalone build failed:', err);
  process.exit(1);
});
