/**
 * Copies the shared, generated inputs into this repository.
 *
 * Sources of truth (never edit the copies in this repo):
 *   frontend/packages/design/src/tokens.css -> (npm run tokens there) -> tokens.native.js
 *   frontend/website/public/brand/mark.png  -> the brand mark all icons derive from
 *   frontend/packages/core/src, frontend/packages/i18n/src, backend/packages/api/src
 *
 * Run from a workspace where frontend/ and backend/ sit beside go-well/:
 *   npm run sync:shared
 * The copies are committed here because every repository carries its own
 * shared code (EAS builds only ever see this folder).
 */
import { copyFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const frontend = join(root, '..', 'frontend');
const backend = join(root, '..', 'backend');

const jobs = [
  [
    join(frontend, 'packages/design/src/tokens.native.js'),
    join(root, 'shared/design/tokens.native.js'),
  ],
  [
    join(frontend, 'website/public/brand/mark.png'),
    join(root, 'assets/brand-mark.png'),
  ],
];

// Whole-folder copies. Layout is preserved so the api client's relative
// import (../../core/src/errors.js) keeps working inside shared/.
const folders = [
  [join(frontend, 'packages/core/src'), join(root, 'shared/core/src')],
  [join(backend, 'packages/api/src'), join(root, 'shared/api/src')],
  [join(frontend, 'packages/i18n/src'), join(root, 'shared/i18n')],
];

for (const [from, to] of jobs) {
  if (!existsSync(from)) {
    console.error(`missing source: ${from}\nRun this from the workspace where frontend/ and backend/ sit beside go-well/.`);
    process.exit(1);
  }
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(from, to);
  console.log(`synced ${to}`);
}

for (const [fromDir, toDir] of folders) {
  if (!existsSync(fromDir)) {
    console.error(`missing source folder: ${fromDir}`);
    process.exit(1);
  }
  mkdirSync(toDir, { recursive: true });
  for (const name of readdirSync(fromDir)) {
    if (!/\.(js|json)$/.test(name)) continue;
    copyFileSync(join(fromDir, name), join(toDir, name));
  }
  console.log(`synced ${toDir}`);
}
