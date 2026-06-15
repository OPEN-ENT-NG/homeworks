/**
 * Test setup: preload the homeworks i18n bundle synchronously.
 *
 * The app loads translations asynchronously over HTTP (i18next-http-backend),
 * which is non-deterministic in unit tests. Adding the bundle directly to the
 * i18n instance guarantees translations are available on first render, so
 * components render real labels instead of raw keys.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import i18n from '../i18n';

const fr = JSON.parse(
  readFileSync(
    resolve(process.cwd(), '../backend/src/main/resources/i18n/fr.json'),
    'utf-8',
  ),
);

i18n.addResourceBundle('fr', 'homeworks', fr, true, true);
