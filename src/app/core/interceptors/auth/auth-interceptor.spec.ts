import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { authInterceptor, authenticatedApiPath } from './auth-interceptor';
import { StorageService } from '../../services/storage/storage';
import { API_CONFIG, apiUrl } from '../../../api.config';

describe('JWT destination boundary', () => {
  let token: string | null;
  beforeEach(() => {
    token = 'synthetic-test-token';
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting(),
      { provide: StorageService, useValue: { get: () => token } },
    ] });
  });
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  function check(url: string, authorized: boolean) {
    TestBed.inject(HttpClient).get(url).subscribe();
    const request = TestBed.inject(HttpTestingController).expectOne(url);
    expect(request.request.headers.get('Authorization')).toBe(authorized ? `Bearer ${token}` : null);
    request.flush({});
  }

  it('attaches JWT to the configured backend API', () => check(apiUrl('/api/v1/spaces'), true));
  it('accepts internal root-relative API requests', () => check('/api/v1/spaces', true));
  it('accepts internal API-relative requests', () => check('api/v1/spaces', true));
  it('never attaches JWT to third-party origins', () => check('https://api.externa.com/data', false));
  it('never attaches JWT to third-party API paths', () => check('https://api.externa.com/api/v1/spaces', false));
  it('does not attach JWT outside API paths', () => check(`${new URL(API_CONFIG.baseUrl).origin}/assets/file`, false));
  it('does not attach JWT to login with query parameters', () => check(apiUrl('/api/v1/iam/login?next=spaces'), false));
  it('does not mistake an IAM substring in a query for login', () => check(apiUrl('/api/v1/spaces?next=/api/v1/iam/login'), true));
  it('does not attach a missing token', () => { token = null; check(apiUrl('/api/v1/spaces'), false); });

  for (const url of ['//evil.example/api/v1/spaces', '/api/v1/../assets', '/api/v10/spaces',
    'https://core.example.evil/api/v1/spaces', 'https://core.example@evil.example/api/v1/spaces',
    'https://core.example:444/api/v1/spaces', 'http://core.example/api/v1/spaces',
    '/api/v1/\\evil.example', ' https://core.example/api/v1/spaces']) {
    it(`rejects ambiguous or unauthorized URL: ${url}`, () => {
      expect(authenticatedApiPath(url, 'https://core.example/api/v1')).toBeNull();
    });
  }
  it('supports a configured base ending in /api/v1/', () => {
    expect(authenticatedApiPath('https://core.example/api/v1/spaces', 'https://core.example/api/v1/')).toBe('/api/v1/spaces');
  });
  it('fails closed on malformed configuration', () => {
    expect(authenticatedApiPath('/api/v1/spaces', 'not-a-url')).toBeNull();
  });
});
