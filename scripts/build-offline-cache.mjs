import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';

function files(directory) {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => entry.isDirectory()
    ? files(`${directory}/${entry.name}`) : [`${directory}/${entry.name}`]);
}

const buildId = readFileSync('.next/BUILD_ID', 'utf8').trim();
const staticAssets = files('.next/static')
  .filter(file => !file.endsWith('.map'))
  .map(file => file.replace('.next', '/_next'));
const publicIcons = files('public/icons')
  .filter(file => /\.(png|svg|webp)$/i.test(file))
  .map(file => file.replace(/^public/, ''));

const routes = ['/', '/app', '/privacidad', '/terminos'];
const assets = Array.from(new Set([
  ...routes,
  '/manifest.webmanifest',
  ...publicIcons,
  ...staticAssets,
]));

const worker = readFileSync('scripts/service-worker.js', 'utf8')
  .replace('__BUILD_ID__', buildId)
  .replace('__ROUTES__', JSON.stringify(routes))
  .replace('__ASSETS__', JSON.stringify(assets));

mkdirSync('public', { recursive: true });
writeFileSync('public/sw.js', worker);
console.log(`Offline cache: ${assets.length} assets, build ${buildId}`);
