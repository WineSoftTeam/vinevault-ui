/** Only public, credential-free API locations may enter the browser bundle. */
export function apiBaseUrlFromEnvironment(env = process.env) {
  const raw = env.API_BASE_URL?.trim();
  if (!raw) throw new Error('API_BASE_URL is required. Set it in the build process environment.');
  let url;
  try { url = new URL(raw); } catch { throw new Error('API_BASE_URL must be an absolute HTTP(S) URL.'); }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error('API_BASE_URL must be HTTP(S), without credentials, query parameters or fragments.');
  }
  if (!['', '/', '/api/v1', '/api/v1/'].includes(url.pathname)) {
    throw new Error('API_BASE_URL must be a Core origin, optionally ending in /api/v1.');
  }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (env.NETLIFY === 'true' && (url.protocol !== 'https:' || local)) {
    throw new Error('Netlify requires a public HTTPS API_BASE_URL, not localhost.');
  }
  if (url.protocol === 'http:' && !local) {
    throw new Error('HTTP is allowed only for local development builds. Use HTTPS for a remote backend.');
  }
  return url.href.replace(/\/+$/, '');
}
