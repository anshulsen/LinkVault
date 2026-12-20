import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyTheme,
  getThemePreference,
  resolveTheme,
  saveThemePreference,
} from '../src/theme.js';

test('defaults to System and follows the supplied operating-system preference', () => {
  const storage = { getItem: () => null };
  assert.equal(getThemePreference(storage), 'system');
  assert.equal(resolveTheme('system', false), 'light');
  assert.equal(resolveTheme('system', true), 'dark');
});

test('persists explicit Light and Dark preferences and applies the resolved palette', () => {
  const values = new Map();
  const storage = {
    getItem: (key) => values.get(key) || null,
    setItem: (key, value) => values.set(key, value),
  };
  const root = { dataset: {} };

  assert.equal(saveThemePreference('dark', storage), true);
  assert.equal(getThemePreference(storage), 'dark');
  applyTheme('dark', root, false);
  assert.deepEqual(root.dataset, { themePreference: 'dark', theme: 'dark' });

  saveThemePreference('light', storage);
  applyTheme('light', root, true);
  assert.deepEqual(root.dataset, { themePreference: 'light', theme: 'light' });
});

test('rejects unknown preferences and tolerates unavailable storage', () => {
  assert.equal(saveThemePreference('sepia', { setItem: () => {} }), false);
  assert.equal(getThemePreference({ getItem: () => { throw new Error('storage unavailable'); } }), 'system');
  assert.equal(saveThemePreference('dark', { setItem: () => { throw new Error('storage unavailable'); } }), false);
});
