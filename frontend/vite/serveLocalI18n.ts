import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';

/**
 * Dev-only plugin: serves the homeworks i18n bundle from the local backend
 * resources instead of proxying `/homeworks/i18n` to the remote backend.
 *
 * Without it, the dev proxy forwards `/homeworks/i18n` to the recette backend,
 * which may not yet expose translation keys added locally — those keys would
 * then render as raw keys in dev. Serving the local `fr.json` guarantees dev
 * always uses the current source of truth.
 *
 * @param rootDir the frontend root (`__dirname`), used to locate the backend
 * i18n resources.
 */
export function serveLocalI18n(rootDir: string): Plugin {
  return {
    name: 'serve-local-i18n',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/homeworks/i18n', (_req, res) => {
        const filePath = resolve(
          rootDir,
          '../backend/src/main/resources/i18n/fr.json',
        );
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(readFileSync(filePath, 'utf-8'));
      });
    },
  };
}
