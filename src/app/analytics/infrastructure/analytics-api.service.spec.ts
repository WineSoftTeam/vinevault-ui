import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AnalyticsApiService } from './analytics-api.service';
import { API_CONFIG, apiUrl } from '../../api.config';

describe('Analytics API contract', () => {
  let api: AnalyticsApiService;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(AnalyticsApiService); http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('requests whole-space inventory without an implicit cellar or time filter', () => {
    api.inventory({ spaceId: 'space' }).subscribe();
    const req = http.expectOne(r => r.url === apiUrl(API_CONFIG.endpoints.analyticsInventory));
    expect(req.request.params.keys()).toEqual(['space_id']);
    expect(req.request.params.get('space_id')).toBe('space'); req.flush({});
  });
  for (const period of ['24h', '7d', '30d'] as const) {
    it(`requests scoped ${period} history`, () => {
      api.history({ spaceId: 'space', cellarId: 'cellar' }, { period }).subscribe();
      const req = http.expectOne(r => r.url === apiUrl(API_CONFIG.endpoints.analyticsHistory));
      expect(req.request.params.get('space_id')).toBe('space');
      expect(req.request.params.get('cellar_id')).toBe('cellar');
      expect(req.request.params.get('period')).toBe(period); req.flush({});
    });
  }
  it('sends explicit dates without a competing period', () => {
    const range = { start: '2026-11-27T00:00:00.000Z', end: '2026-11-28T00:00:00.000Z' };
    api.history({ spaceId: 'space' }, range).subscribe();
    const req = http.expectOne(r => r.url === apiUrl(API_CONFIG.endpoints.analyticsHistory));
    expect(req.request.params.has('period')).toBe(false);
    expect(req.request.params.get('start')).toBe(range.start); expect(req.request.params.get('end')).toBe(range.end); req.flush({});
  });
  it('exports a Blob response with headers and no historical range', () => {
    api.export({ spaceId: 'space', cellarId: 'cellar' }).subscribe(response => expect(response.headers.get('Content-Disposition')).toContain('report.csv'));
    const req = http.expectOne(r => r.url === apiUrl(API_CONFIG.endpoints.analyticsExport));
    expect(req.request.responseType).toBe('blob'); expect(req.request.params.keys()).toEqual(['space_id', 'cellar_id']);
    req.flush(new Blob(['\ufeffname\nWine']), { headers: { 'Content-Disposition': 'attachment; filename="report.csv"' } });
  });
  it('cancels requests on unsubscribe rather than retrying', () => {
    const sub = api.history({ spaceId: 'space' }, { period: '7d' }).subscribe();
    const req = http.expectOne(r => r.url === apiUrl(API_CONFIG.endpoints.analyticsHistory));
    sub.unsubscribe(); expect(req.cancelled).toBe(true);
  });
});
