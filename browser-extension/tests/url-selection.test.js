import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveSaveUrl, validateHttpUrl } from '../src/url-selection.js';

test('uses a pasted HTTP or HTTPS URL instead of the active tab URL', () => {
  assert.deepEqual(
    resolveSaveUrl('  https://example.com/reading  ', 'https://current.example/page'),
    { valid: true, url: 'https://example.com/reading', error: null, source: 'custom' },
  );
});

test('falls back to the active tab URL when the custom field is empty', () => {
  assert.deepEqual(
    resolveSaveUrl('   ', 'https://current.example/page'),
    { valid: true, url: 'https://current.example/page', error: null, source: 'active' },
  );
});

test('accepts valid IPv6 HTTP URLs', () => {
  assert.equal(validateHttpUrl('http://[2001:db8::1]:8080/page').valid, true);
});

test('requires a pasted HTTP(S) URL when the active tab is not a web page', () => {
  const result = resolveSaveUrl('', 'chrome://extensions');

  assert.equal(result.valid, false);
  assert.equal(result.url, null);
  assert.match(result.error, /Paste a valid HTTP or HTTPS link/);
});

test('rejects relative, unsupported, malformed and credential-bearing links', () => {
  assert.equal(validateHttpUrl('/relative/path').valid, false);
  assert.equal(validateHttpUrl('ftp://example.com/file').error, 'Only HTTP and HTTPS links can be saved.');
  assert.equal(validateHttpUrl('https://bad host/').valid, false);
  assert.equal(validateHttpUrl('https://bad_host.example/').valid, false);
  assert.equal(validateHttpUrl('https://example..com/').valid, false);
  assert.match(validateHttpUrl('https://user:pass@example.com/').error, /username or password/);
  assert.equal(validateHttpUrl('https://example.com:/').valid, false);
});
