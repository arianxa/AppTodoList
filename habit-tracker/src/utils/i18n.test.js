const test = require('node:test');
const assert = require('node:assert/strict');
const { getText } = require('./i18n');

test('returns Spanish translations by default', () => {
  assert.equal(getText('settings', 'es'), 'Ajustes');
});

test('returns English translations when requested', () => {
  assert.equal(getText('settings', 'en'), 'Settings');
});
