import { readFile } from 'node:fs/promises';
import process from 'node:process';
import metadata from '../package.json' with { type: 'json' };

const required = [
  'CHROME_WEBSTORE_CLIENT_ID',
  'CHROME_WEBSTORE_CLIENT_SECRET',
  'CHROME_WEBSTORE_REFRESH_TOKEN',
  'CHROME_WEBSTORE_PUBLISHER_ID',
  'CHROME_WEBSTORE_EXTENSION_ID',
];

for (const name of required) {
  if (!process.env[name]) throw new Error(`Missing required environment variable: ${name}`);
}

const submit = process.argv.includes('--submit');
const packagePath = process.env.CHROME_PACKAGE_PATH ??
  `.output/${metadata.name}-${metadata.version}-chrome.zip`;

async function responseJson(response, action) {
  const body = await response.text();
  if (!response.ok) throw new Error(`${action} failed (${response.status}): ${body}`);
  return body ? JSON.parse(body) : {};
}

const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
  method: 'POST',
  headers: { 'content-type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({
    client_id: process.env.CHROME_WEBSTORE_CLIENT_ID,
    client_secret: process.env.CHROME_WEBSTORE_CLIENT_SECRET,
    refresh_token: process.env.CHROME_WEBSTORE_REFRESH_TOKEN,
    grant_type: 'refresh_token',
  }),
});
const { access_token: accessToken } = await responseJson(tokenResponse, 'OAuth token refresh');
if (!accessToken) throw new Error('OAuth token refresh did not return an access token');

const itemPath = `publishers/${process.env.CHROME_WEBSTORE_PUBLISHER_ID}/items/${process.env.CHROME_WEBSTORE_EXTENSION_ID}`;
const uploadResponse = await fetch(`https://chromewebstore.googleapis.com/upload/v2/${itemPath}:upload`, {
  method: 'POST',
  headers: {
    authorization: `Bearer ${accessToken}`,
    'content-type': 'application/zip',
  },
  body: await readFile(packagePath),
});
const upload = await responseJson(uploadResponse, 'Chrome package upload');
console.log(JSON.stringify({ action: 'upload', packagePath, response: upload }, null, 2));

if (submit) {
  const publishResponse = await fetch(`https://chromewebstore.googleapis.com/v2/${itemPath}:publish`, {
    method: 'POST',
    headers: { authorization: `Bearer ${accessToken}` },
  });
  const publish = await responseJson(publishResponse, 'Chrome review submission');
  console.log(JSON.stringify({ action: 'submit', response: publish }, null, 2));
} else {
  console.log('Package uploaded as a draft. Re-run with --submit to submit it for review.');
}
