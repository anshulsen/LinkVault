import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const popupUrl = new URL('../popup.html', import.meta.url);
const themeInitUrl = new URL('../theme-init.js', import.meta.url);

test('popup has valid early theme markup and references its built assets', async () => {
  const [html, themeInit] = await Promise.all([
    readFile(popupUrl, 'utf8'),
    readFile(themeInitUrl, 'utf8'),
  ]);

  assert.match(html, /<title>Save to LinkVault<\/title>/);
  assert.match(html, /<script src="theme-init\.js"><\/script>/);
  assert.match(html, /<link rel="stylesheet" href="popup\.css"\s*\/>/);
  assert.match(html, /<script type="module" src="popup\.js"><\/script>/);
  assert.ok(html.indexOf('src="theme-init.js"') < html.indexOf('href="popup.css"'));
  assert.match(themeInit, /document\.documentElement\.dataset\.theme = preference === 'system'/);
  assert.doesNotMatch(html, /<script>\s*[^<]/);
  assert.match(html, /id="auth-prompt"/);
  assert.match(html, /id="save-button"/);
});
