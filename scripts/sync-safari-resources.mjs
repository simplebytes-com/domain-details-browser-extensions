import { cp, mkdir, readFile, readdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';

const source = resolve('.output/safari-mv3');
const destination = resolve('safari/Domain Details/Shared (Extension)/Resources');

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

await rm(destination, { recursive: true, force: true });
await mkdir(destination, { recursive: true });
await cp(source, destination, { recursive: true });

console.log(`Synced ${source} to ${destination}`);
