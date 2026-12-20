import archiver from 'archiver';
import dotenv from 'dotenv';
import { build } from 'esbuild';
import { createWriteStream } from 'node:fs';
import { mkdir, readFile, rm, writeFile, copyFile } from 'node:fs/promises';
import { once } from 'node:events';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const extensionRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mode = process.argv.includes('production') ? 'production' : 'development';
const shouldPackage = process.argv.includes('--zip');

dotenv.config({ path: path.join(extensionRoot, `.env.${mode}`) });
dotenv.config({ path: path.join(extensionRoot, '.env') });

function requireOrigin(value, name, { allowLocalhost = false } = {}) {
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`${name} must be a complete HTTPS origin, such as https://app.example.com.`);
  }
  if (parsed.pathname !== '/' || parsed.search || parsed.hash || parsed.username || parsed.password) {
    throw new Error(`${name} must contain only an origin, with no path, query, or credentials.`);
  }
  const localHttp = allowLocalhost && parsed.protocol === 'http:'
    && ['localhost', '127.0.0.1'].includes(parsed.hostname);
  if (parsed.protocol !== 'https:' && !localHttp) {
    throw new Error(`${name} must use HTTPS outside local development.`);
  }
  return parsed.origin;
}

const apiValue = process.env.LINKVAULT_API_ORIGIN || (mode === 'development' ? 'http://localhost:8080' : '');
const webValue = process.env.LINKVAULT_WEB_ORIGIN || '';
const clerkApiValue = process.env.CLERK_FRONTEND_API || '';
const publishableKey = process.env.CLERK_PUBLISHABLE_KEY || '';
const crxPublicKey = process.env.CRX_PUBLIC_KEY || '';

if (mode === 'production') {
  const requiredSettings = [
    ['LINKVAULT_API_ORIGIN', apiValue],
    ['LINKVAULT_WEB_ORIGIN', webValue],
    ['CLERK_FRONTEND_API', clerkApiValue],
    ['CLERK_PUBLISHABLE_KEY', publishableKey],
  ];
  const missing = requiredSettings.filter(([, value]) => !value).map(([name]) => name);
  if (missing.length) {
    throw new Error(`Production packaging requires: ${missing.join(', ')}. Use .env.production.example as a template.`);
  }
  if (!publishableKey.startsWith('pk_live_')) {
    throw new Error('Production builds require the Clerk production publishable key (pk_live_…).');
  }
}

const apiOrigin = requireOrigin(apiValue, 'LINKVAULT_API_ORIGIN', { allowLocalhost: mode === 'development' });
const webOrigin = webValue ? requireOrigin(webValue, 'LINKVAULT_WEB_ORIGIN') : '';
const clerkFrontendApi = clerkApiValue ? requireOrigin(clerkApiValue, 'CLERK_FRONTEND_API') : '';

if (mode === 'production' && (!webOrigin || !clerkFrontendApi)) {
  throw new Error('Production Sync Host requires both the LinkVault web origin and Clerk Frontend API origin.');
}

const manifest = JSON.parse(await readFile(path.join(extensionRoot, 'manifest.json'), 'utf8'));
if (manifest.description.length > 132) {
  throw new Error('The manifest description must be no longer than 132 characters.');
}
manifest.host_permissions = [
  `${apiOrigin}/api/*`,
  ...(webOrigin ? [`${webOrigin}/*`] : []),
  ...(clerkFrontendApi ? [`${clerkFrontendApi}/*`] : []),
];
if (crxPublicKey) manifest.key = crxPublicKey;
else delete manifest.key;
manifest.background.service_worker = 'service-worker.js';
manifest.background.type = 'module';
manifest.action.default_popup = 'popup.html';

const dist = path.join(extensionRoot, 'dist');
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

await build({
  entryPoints: {
    popup: path.join(extensionRoot, 'src/popup.js'),
    'service-worker': path.join(extensionRoot, 'src/service-worker.js'),
  },
  outdir: dist,
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: ['chrome120'],
  define: {
    'process.env.LINKVAULT_API_ORIGIN': JSON.stringify(apiOrigin),
    'process.env.LINKVAULT_WEB_ORIGIN': JSON.stringify(webOrigin),
    'process.env.CLERK_FRONTEND_API': JSON.stringify(clerkFrontendApi),
    'process.env.CLERK_PUBLISHABLE_KEY': JSON.stringify(publishableKey),
  },
});

const popupHtml = await readFile(path.join(extensionRoot, 'popup.html'), 'utf8');
await Promise.all([
  writeFile(path.join(dist, 'popup.html'), popupHtml),
  copyFile(path.join(extensionRoot, 'popup.css'), path.join(dist, 'popup.css')),
  copyFile(path.join(extensionRoot, 'theme-init.js'), path.join(dist, 'theme-init.js')),
  copyFile(path.join(extensionRoot, 'icon-128.png'), path.join(dist, 'icon-128.png')),
  writeFile(path.join(dist, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`),
]);

if (shouldPackage) {
  const artifacts = path.join(extensionRoot, 'artifacts');
  await mkdir(artifacts, { recursive: true });
  const archivePath = path.join(artifacts, `linkvault-chrome-extension-v${manifest.version}.zip`);
  const output = createWriteStream(archivePath);
  const archive = archiver('zip', { zlib: { level: 9 } });
  archive.pipe(output);
  archive.directory(dist, false);
  const archiveClosed = once(output, 'close');
  await archive.finalize();
  await archiveClosed;
  console.log(`Created ${path.relative(extensionRoot, archivePath)}`);
}

console.log(`Built ${mode} extension in ${path.relative(extensionRoot, dist)}`);
