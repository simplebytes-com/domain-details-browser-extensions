import { readFile } from 'node:fs/promises';
import process from 'node:process';
import metadata from '../package.json' with { type: 'json' };

for (const name of ['EDGE_PRODUCT_ID', 'EDGE_CLIENT_ID', 'EDGE_API_KEY']) {
  if (!process.env[name]) throw new Error(`Missing required environment variable: ${name}`);
}

const submit = process.argv.includes('--submit');
const packagePath = process.env.EDGE_PACKAGE_PATH ??
  `.output/${metadata.name}-${metadata.version}-edge.zip`;
const root = 'https://api.addons.microsoftedge.microsoft.com/v1';
const product = `${root}/products/${process.env.EDGE_PRODUCT_ID}`;
const headers = {
  authorization: `ApiKey ${process.env.EDGE_API_KEY}`,
  'x-clientid': process.env.EDGE_CLIENT_ID,
};

async function requireAccepted(response, action) {
  const body = await response.text();
  if (!response.ok) throw new Error(`${action} failed (${response.status}): ${body}`);
  return { body, location: response.headers.get('location') };
}

const uploadResponse = await fetch(`${product}/submissions/draft/package`, {
  method: 'POST',
  headers: { ...headers, 'content-type': 'application/zip' },
  body: await readFile(packagePath),
});
const upload = await requireAccepted(uploadResponse, 'Edge package upload');
console.log(JSON.stringify({ action: 'upload', packagePath, operation: upload.location, response: upload.body }, null, 2));

if (submit) {
  const notes = process.env.EDGE_CERTIFICATION_NOTES ??
    'Version 2.0.0. Test marketplace extraction at https://www.afternic.com/forsale/seocourse.com. No account is required.';
  const publishResponse = await fetch(`${product}/submissions`, {
    method: 'POST',
    headers: { ...headers, 'content-type': 'application/json' },
    body: JSON.stringify({ notes }),
  });
  const publish = await requireAccepted(publishResponse, 'Edge review submission');
  console.log(JSON.stringify({ action: 'submit', operation: publish.location, response: publish.body }, null, 2));
} else {
  console.log('Package uploaded as a draft. Re-run with --submit to submit it for certification.');
}
