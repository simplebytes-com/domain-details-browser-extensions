import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const source = resolve('.output/safari-mv3');
const destination = resolve('safari/Domain Details/Shared (Extension)/Resources');
const mainAppDestination = resolve('../ios-app/native/ios/DomainDetailsSafariExtension/Resources');
const syncMainApp = process.argv.includes('--main-app');

async function filesWithin(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  return (await Promise.all(entries.map(async (entry) => {
    const path = resolve(directory, entry.name);
    return entry.isDirectory() ? filesWithin(path) : [path];
  }))).flat();
}

const builtFiles = await filesWithin(source);
const javascript = builtFiles.filter((path) => path.endsWith('.js'));
const hasAnalyticsProxy = (await Promise.all(javascript.map((path) => readFile(path, 'utf8'))))
  .some((contents) => contents.includes('/i/v0/e/'));

if (!hasAnalyticsProxy) {
  throw new Error('Safari build is missing analytics configuration. Set WXT_PUBLIC_POSTHOG_KEY before syncing.');
}

async function sync(destinationPath) {
  await rm(destinationPath, { recursive: true, force: true });
  await mkdir(destinationPath, { recursive: true });
  await cp(source, destinationPath, { recursive: true });
  const manifestPath = resolve(destinationPath, 'manifest.json');
  const manifest = await readFile(manifestPath, 'utf8');
  await writeFile(manifestPath, `${manifest.trimEnd()}\n`);
  console.log(`Synced ${source} to ${destinationPath}`);
}

await sync(destination);
if (syncMainApp) {
  await sync(mainAppDestination);
}
