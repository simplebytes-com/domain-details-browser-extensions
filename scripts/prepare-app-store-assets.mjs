import { cp, mkdir, readdir, rm } from 'node:fs/promises';
import path from 'node:path';

const iosDestination = 'fastlane/screenshots-ios/en-US';
const macDestination = 'fastlane/screenshots-mac/en-US';

await Promise.all([
  rm('fastlane/screenshots-ios', { recursive: true, force: true }),
  rm('fastlane/screenshots-mac', { recursive: true, force: true }),
]);
await Promise.all([
  mkdir(iosDestination, { recursive: true }),
  mkdir(macDestination, { recursive: true }),
]);

async function copySet(source, destination, prefix) {
  const names = (await readdir(source)).filter((name) => name.endsWith('.png')).sort();
  await Promise.all(names.map((name) => cp(
    path.join(source, name),
    path.join(destination, `${prefix}-${name}`),
  )));
  return names.length;
}

const [iphoneCount, ipadCount, macCount] = await Promise.all([
  copySet('store-graphics/app-store-iphone-6-9', iosDestination, 'iPhone 6.9'),
  copySet('store-graphics/app-store-ipad-13', iosDestination, 'iPad Pro (13-inch)'),
  copySet('store-graphics', macDestination, 'Mac'),
]);

console.log(`Prepared ${iphoneCount + ipadCount} iOS/iPadOS and ${macCount} macOS screenshots.`);
