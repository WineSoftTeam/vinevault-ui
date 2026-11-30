import { pathToFileURL } from 'node:url';

/** HTTP smoke only, not an authenticated browser or backend integration test. */
export async function smokeCheck(site, request = fetch) {
  let origin;
  try { origin = new URL(site); } catch { throw new Error('FRONTEND_URL must be a public HTTPS origin.'); }
  if (origin.protocol !== 'https:' || origin.username || origin.password || origin.search || origin.hash || origin.pathname !== '/') {
    throw new Error('FRONTEND_URL must be an HTTPS origin without credentials, path, query or fragment.');
  }
  for (const path of ['/', '/analytics']) {
    const response = await request(new URL(path, origin), { signal: AbortSignal.timeout(15000), redirect: 'error' });
    if (response.status !== 200) throw new Error(`Frontend ${path}: expected HTTP 200, got ${response.status}.`);
    const html = await response.text();
    if (!response.headers.get('content-type')?.includes('text/html') || !html.includes('<app-root')) {
      throw new Error(`Frontend ${path}: Angular HTML shell not found.`);
    }
    // A SPA rewrite may return 200 for a missing JS file; verify its type too.
    if (path === '/') {
      const script = html.match(/<script\b[^>]*\bsrc="([^"]+\.js)"[^>]*>/i)?.[1];
      if (!script) throw new Error('Frontend: no JavaScript entry found.');
      const assetUrl = new URL(script, origin);
      if (assetUrl.origin !== origin.origin) throw new Error('Frontend: unexpected external JavaScript entry.');
      const asset = await request(assetUrl, { signal: AbortSignal.timeout(15000), redirect: 'error' });
      if (asset.status !== 200 || !/(javascript|ecmascript)/i.test(asset.headers.get('content-type') ?? '')) {
        throw new Error('Frontend: JavaScript entry missing or served as HTML.');
      }
      await asset.body?.cancel();
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await smokeCheck(process.env.FRONTEND_URL);
    console.log('Frontend smoke OK: /, /analytics and JavaScript entry.');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
