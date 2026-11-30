import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { apiBaseUrlFromEnvironment } from './build-config.mjs';

const apiBaseUrl = apiBaseUrlFromEnvironment();
const targetPath = resolve('src/environments/environment.generated.ts');
const targetDir = dirname(targetPath);

const contents = `export const environment = {
  production: true,
  apiBaseUrl: ${JSON.stringify(apiBaseUrl)},
} as const;
`;

await mkdir(targetDir, { recursive: true });
await writeFile(targetPath, contents, 'utf8');
