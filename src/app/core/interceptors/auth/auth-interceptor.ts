import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { StorageService } from '../../services/storage/storage';
import { API_CONFIG } from '../../../api.config';

const AUTH_ENDPOINTS = ['/api/v1/iam/login', '/api/v1/iam/register', '/api/v1/iam/refresh'];

/** Fail closed: URL parsing, exact origin and API path boundaries, never substring matching. */
export function authenticatedApiPath(raw: string, baseUrl: string): string | null {
  try {
    const base = new URL(baseUrl);
    if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password) return null;
    const relative = /^(?:\/api\/v1(?:\/|\?|$)|api\/v1(?:\/|\?|$))/.test(raw);
    // Reject network-path URLs, backslashes and ambiguous whitespace before parsing.
    if (raw.trim() !== raw || raw.includes('\\')) return null;
    if (!relative && !/^https?:\/\//i.test(raw)) return null;
    const target = new URL(raw, `${base.origin}/`);
    const prefix = base.pathname.replace(/\/+$/, '') || '/api/v1';
    if (target.origin !== base.origin || target.username || target.password ||
        !(target.pathname === prefix || target.pathname.startsWith(`${prefix}/`)) ||
        !(target.pathname === '/api/v1' || target.pathname.startsWith('/api/v1/'))) return null;
    return target.pathname.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const storage = inject(StorageService);
  const token =
    storage.get<string>('access_token') ??
    storage.get<string>('accessToken');
  const path = authenticatedApiPath(req.url, API_CONFIG.baseUrl);
  const isAuthEndpoint = path !== null && AUTH_ENDPOINTS.includes(path);

  if (!token || path === null || isAuthEndpoint) {
    return next(req);
  }

  return next(
    req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
      },
    })
  );
};
