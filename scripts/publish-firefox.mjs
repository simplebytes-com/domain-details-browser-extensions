import { spawnSync } from 'node:child_process';
import process from 'node:process';

for (const name of ['AMO_JWT_ISSUER', 'AMO_JWT_SECRET']) {
  if (!process.env[name]) throw new Error(`Missing required environment variable: ${name}`);
}

const result = spawnSync(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  [
    '--yes',
    'web-ext@10.5.0',
    'sign',
    '--channel=listed',
    '--source-dir=.output/firefox-mv3',
    '--artifacts-dir=.output/firefox-signed',
    '--amo-metadata=store-metadata/firefox-metadata.json',
    `--api-key=${process.env.AMO_JWT_ISSUER}`,
    `--api-secret=${process.env.AMO_JWT_SECRET}`,
  ],
  { stdio: 'inherit' },
);

if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
