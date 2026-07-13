import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const output = join(root, 'store-graphics');
const template = join(root, 'scripts', 'store-graphic-template.html');
const appTemplate = join(root, 'scripts', 'store-graphic-app-template.html');
const scenes = [
  ['01-domain-lookup', 'lookup'],
  ['02-marketplace-lander', 'lander'],
  ['03-marketplace-search', 'marketplace'],
  ['04-observed-history', 'history'],
  ['05-private-by-design', 'privacy'],
];

rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });

for (const [name, scene] of scenes) {
  execFileSync('npx', [
    'playwright', 'screenshot',
    '--browser', 'chromium',
    '--viewport-size', '1280,800',
    '--wait-for-timeout', '250',
    `${pathToFileURL(template).href}?scene=${scene}`,
    join(output, `${name}-1280x800.png`),
  ], { cwd: root, stdio: 'inherit' });
}

const appTargets = [
  { name: 'app-store-iphone-6-9', width: 1320, height: 2868 },
  { name: 'app-store-ipad-13', width: 2064, height: 2752 },
];
const appScenes = scenes.slice(0, 5);
for (const target of appTargets) {
  const targetOutput = join(output, target.name);
  mkdirSync(targetOutput, { recursive: true });
  for (const [name, scene] of appScenes) {
    execFileSync('npx', [
      'playwright', 'screenshot',
      '--browser', 'chromium',
      '--viewport-size', `${target.width},${target.height}`,
      '--wait-for-timeout', '250',
      `${pathToFileURL(appTemplate).href}?scene=${scene}&width=${target.width}&height=${target.height}`,
      join(targetOutput, `${name}.png`),
    ], { cwd: root, stdio: 'inherit' });
  }
}

const cards = scenes.map(([name]) => `<figure><img src="../${name}-1280x800.png"><figcaption>${name}</figcaption></figure>`).join('');
const contactPath = join(output, 'contact-sheets', 'index.html');
mkdirSync(dirname(contactPath), { recursive: true });
writeFileSync(contactPath, `<!doctype html><style>body{margin:0;padding:24px;background:#0b1220;color:white;font:14px system-ui}main{display:grid;grid-template-columns:1fr 1fr;gap:20px}figure{margin:0;background:#131f34;padding:10px;border-radius:12px}img{display:block;width:100%}figcaption{padding:8px 2px 2px}</style><main>${cards}</main>`);
execFileSync('npx', [
  'playwright', 'screenshot', '--browser', 'chromium', '--full-page', '--viewport-size', '1280,800',
  '--wait-for-timeout', '250', pathToFileURL(contactPath).href, join(output, 'contact-sheets', 'all-screenshots.png'),
], { cwd: root, stdio: 'inherit' });

const appCards = appTargets.flatMap((target) => appScenes.map(([name]) =>
  `<figure><img src="../${target.name}/${name}.png"><figcaption>${target.name} / ${name}</figcaption></figure>`,
)).join('');
const appContactPath = join(output, 'contact-sheets', 'app-store.html');
writeFileSync(appContactPath, `<!doctype html><style>body{margin:0;padding:24px;background:#0b1220;color:white;font:14px system-ui}main{display:grid;grid-template-columns:repeat(5,1fr);gap:16px}figure{margin:0;background:#131f34;padding:8px;border-radius:10px}img{display:block;width:100%;max-height:540px;object-fit:contain}figcaption{padding:8px 2px 2px;font-size:11px}</style><main>${appCards}</main>`);
execFileSync('npx', [
  'playwright', 'screenshot', '--browser', 'chromium', '--full-page', '--viewport-size', '1800,900',
  '--wait-for-timeout', '250', pathToFileURL(appContactPath).href, join(output, 'contact-sheets', 'app-store-screenshots.png'),
], { cwd: root, stdio: 'inherit' });

console.log(`Generated browser and App Store screenshots plus contact sheets in ${output}`);
