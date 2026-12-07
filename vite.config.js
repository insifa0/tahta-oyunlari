import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const VIRTUAL_MANIFEST_ID = 'virtual:apps-manifest';
const RESOLVED_VIRTUAL_MANIFEST_ID = `\0${VIRTUAL_MANIFEST_ID}`;

function discoverApps(rootDir) {
  const appsDir = path.join(rootDir, 'apps');
  if (!fs.existsSync(appsDir)) {
    return [];
  }

  const entries = fs.readdirSync(appsDir, { withFileTypes: true });
  const apps = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const slug = entry.name;
    const appDir = path.join(appsDir, slug);
    const manifestPath = path.join(appDir, 'app.json');
    const htmlPath = path.join(appDir, 'index.html');

    if (!fs.existsSync(manifestPath) || !fs.existsSync(htmlPath)) {
      continue;
    }

    const raw = fs.readFileSync(manifestPath, 'utf8');
    const meta = JSON.parse(raw);
    const resolvedSlug = meta.slug || slug;

    apps.push({
      ...meta,
      slug: resolvedSlug,
      dirName: slug,
      href: `/apps/${slug}/`,
      htmlPath,
      manifestPath,
    });
  }

  apps.sort((a, b) => {
    const orderA = typeof a.order === 'number' ? a.order : 9999;
    const orderB = typeof b.order === 'number' ? b.order : 9999;
    if (orderA !== orderB) return orderA - orderB;
    return String(a.title || a.slug).localeCompare(String(b.title || b.slug), 'tr');
  });

  return apps;
}

function toPublicManifest(apps) {
  return apps.map(({ htmlPath, manifestPath, dirName, ...rest }) => rest);
}

function appsAutoDiscoveryPlugin() {
  let rootDir = __dirname;

  return {
    name: 'apps-auto-discovery',
    config(userConfig, { command }) {
      const apps = discoverApps(rootDir);
      const input = {
        main: path.resolve(rootDir, 'index.html'),
      };

      for (const app of apps) {
        input[`apps/${app.dirName}`] = app.htmlPath;
      }

      return {
        base: '/',
        build: {
          rollupOptions: {
            input,
          },
        },
      };
    },
    resolveId(id) {
      if (id === VIRTUAL_MANIFEST_ID) {
        return RESOLVED_VIRTUAL_MANIFEST_ID;
      }
      return null;
    },
    load(id) {
      if (id === RESOLVED_VIRTUAL_MANIFEST_ID) {
        const apps = toPublicManifest(discoverApps(rootDir));
        return `export default ${JSON.stringify(apps, null, 2)};`;
      }
      return null;
    },
    configureServer(server) {
      const appsDir = path.join(rootDir, 'apps');
      server.watcher.add(appsDir);

      const invalidateManifest = (filePath) => {
        if (
          filePath &&
          (filePath.endsWith(`${path.sep}app.json`) || filePath.endsWith('/app.json'))
        ) {
          const mod = server.moduleGraph.getModuleById(RESOLVED_VIRTUAL_MANIFEST_ID);
          if (mod) {
            server.moduleGraph.invalidateModule(mod);
          }
          server.ws.send({ type: 'full-reload' });
        }
      };

      server.watcher.on('add', invalidateManifest);
      server.watcher.on('change', invalidateManifest);
      server.watcher.on('unlink', invalidateManifest);
    },
    generateBundle() {
      const apps = toPublicManifest(discoverApps(rootDir));
      this.emitFile({
        type: 'asset',
        fileName: 'apps.json',
        source: JSON.stringify(apps, null, 2),
      });
    },
  };
}

export default defineConfig({
  plugins: [appsAutoDiscoveryPlugin()],
});
