import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const authUrl = new URL('../src/auth.js', import.meta.url);
const popupUrl = new URL('../src/popup.js', import.meta.url);
const buildUrl = new URL('../scripts/build.js', import.meta.url);

test('Clerk Sync Host uses the LinkVault web origin and is included in host permissions', async () => {
  const [auth, popup, build] = await Promise.all([
    readFile(authUrl, 'utf8'),
    readFile(popupUrl, 'utf8'),
    readFile(buildUrl, 'utf8'),
  ]);

  assert.match(auth, /syncHost:\s*WEB_APP_ORIGIN/);
  assert.match(popup, /syncHost:\s*WEB_APP_ORIGIN/);
  assert.match(popup, /!WEB_APP_ORIGIN/);
  assert.doesNotMatch(auth, /syncHost:\s*CLERK_FRONTEND_API/);
  assert.doesNotMatch(popup, /syncHost:\s*CLERK_FRONTEND_API/);
  assert.match(build, /webOrigin\s*\?\s*\[`\$\{webOrigin\}\/\*`\]/);
});
