import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const manifestUrl = new URL('../manifest.json', import.meta.url);

test('uses Manifest V3 with narrow development API access and required production assets', async () => {
  const manifest = JSON.parse(await readFile(manifestUrl, 'utf8'));

  assert.equal(manifest.manifest_version, 3);
  assert.deepEqual(manifest.host_permissions, ['http://localhost:8080/api/*']);
  assert.deepEqual(Object.keys(manifest.icons).sort(), ['128', '16', '32', '48']);
  assert.equal(manifest.action.default_icon['128'], 'icon-128.png');
  assert.ok(manifest.permissions.includes('activeTab'));
  assert.ok(manifest.permissions.includes('contextMenus'));
  assert.ok(manifest.permissions.includes('storage'));
  assert.ok(manifest.permissions.includes('notifications'));
  assert.ok(manifest.permissions.includes('cookies'));
  assert.equal(manifest.permissions.includes('tabs'), false);
  assert.equal(manifest.background.service_worker, 'src/service-worker.js');
  assert.equal(manifest.content_scripts, undefined);
});
