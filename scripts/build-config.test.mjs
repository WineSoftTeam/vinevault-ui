import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { apiBaseUrlFromEnvironment } from './build-config.mjs';

test('requires an explicit API URL rather than silently shipping localhost', () => {
  for (const API_BASE_URL of [undefined, '', '  ']) {
    assert.throws(() => apiBaseUrlFromEnvironment({ API_BASE_URL }), /required/);
  }
});

test('normalizes a public HTTPS origin or the supported API prefix', () => {
  assert.equal(apiBaseUrlFromEnvironment({ API_BASE_URL: ' https://core.example.com/ ', NETLIFY: 'true' }), 'https://core.example.com');
  assert.equal(apiBaseUrlFromEnvironment({ API_BASE_URL: 'https://core.example.com/api/v1/' }), 'https://core.example.com/api/v1');
});

test('rejects credentials and non-public configuration without printing the supplied URL', () => {
  for (const API_BASE_URL of ['not-a-url', 'postgresql://user:private@example.com/db', 'https://user:private@core.example.com',
    'https://core.example.com?key=private', 'https://core.example.com#private', 'https://core.example.com/private', 'http://core.example.com']) {
    assert.throws(() => apiBaseUrlFromEnvironment({ API_BASE_URL }), error => !error.message.includes('private'));
  }
});

test('allows local builds but rejects loopback and HTTP in Netlify builds', () => {
  for (const API_BASE_URL of ['http://localhost:8000', 'http://127.0.0.1:8000', 'http://[::1]:8000', 'https://localhost:8000']) {
    assert.equal(apiBaseUrlFromEnvironment({ API_BASE_URL }), API_BASE_URL);
    assert.throws(() => apiBaseUrlFromEnvironment({ API_BASE_URL, NETLIFY: 'true' }), /public HTTPS/);
  }
});
