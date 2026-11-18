import { readFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const browsers = ['chrome', 'edge', 'firefox', 'safari'];

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function generatedFile(directory, prefix, suffix) {
  const files = await readdir(directory);
  const name = files.find((file) => file.startsWith(prefix) && file.endsWith(suffix));
  assert(name, `Missing ${prefix}*${suffix} in ${directory}`);
  return resolve(directory, name);
}

for (const browser of browsers) {
  const output = resolve(`.output/${browser}-mv3`);
  const html = await readFile(resolve(output, 'popup.html'), 'utf8');
  const css = await readFile(await generatedFile(resolve(output, 'assets'), 'popup-', '.css'), 'utf8');
  const javascript = await readFile(await generatedFile(resolve(output, 'chunks'), 'popup-', '.js'), 'utf8');

  assert(!html.includes('Domain research where you browse'), `${browser}: duplicate popup branding returned`);
  assert(!html.includes('class="header"'), `${browser}: duplicate popup header returned`);
  assert(html.includes('<summary>Privacy</summary>'), `${browser}: collapsed privacy control is missing`);
  assert(css.includes('width:min(420px,100vw)'), `${browser}: responsive popup width is missing`);
  assert(css.includes('min-width:0'), `${browser}: narrow-width overflow protection is missing`);
  assert(css.includes('overflow-x:hidden'), `${browser}: horizontal overflow protection is missing`);
  assert(javascript.includes('X-Extension-Client'), `${browser}: marketplace extension identity header is missing`);

  console.log(`${browser}: popup regression checks passed`);
}
