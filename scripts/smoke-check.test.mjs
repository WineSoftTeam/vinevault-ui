import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { smokeCheck } from './smoke-check.mjs';

const shell = () => new Response('<app-root></app-root><script src="main-test.js" type="module"></script>', { headers: { 'content-type': 'text/html' } });

test('checks the SPA root, deep link and actual JavaScript entry without credentials', async () => {
  const paths = [];
  await smokeCheck('https://ui.example.com', async (url, options) => {
    paths.push(url.pathname);
    assert.equal(options.redirect, 'error');
    return url.pathname.endsWith('.js') ? new Response('', { headers: { 'content-type': 'text/javascript' } }) : shell();
  });
  assert.deepEqual(paths, ['/', '/main-test.js', '/analytics']);
});

test('fails on a missing SPA, an HTTP error or a rewritten missing asset', async () => {
  await assert.rejects(smokeCheck('https://ui.example.com', async () => new Response('', { status: 503 })), /503/);
  await assert.rejects(smokeCheck('https://ui.example.com', async () => new Response('Not Angular', { headers: { 'content-type': 'text/html' } })), /shell not found/);
  await assert.rejects(smokeCheck('https://ui.example.com', async () => shell()), /JavaScript entry/);
});

test('rejects credential-bearing smoke targets before accessing the network', async () => {
  await assert.rejects(smokeCheck('https://user:private@ui.example.com'), /without credentials/);
});
