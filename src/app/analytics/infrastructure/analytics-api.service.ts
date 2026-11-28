import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { API_CONFIG, apiUrl } from '../../api.config';
import { AnalyticsResponse, AnalyticsScope, EnvironmentalReport, HistoryRange } from '../domain/analytics';

@Injectable({ providedIn: 'root' })
export class AnalyticsApiService {
  private readonly http = inject(HttpClient);
  private params(scope: AnalyticsScope): HttpParams {
    let params = new HttpParams().set('space_id', scope.spaceId);
    if (scope.cellarId) params = params.set('cellar_id', scope.cellarId);
    return params;
  }
  inventory(scope: AnalyticsScope) {
    return this.http.get<AnalyticsResponse>(apiUrl(API_CONFIG.endpoints.analyticsInventory), { params: this.params(scope) });
  }
  history(scope: AnalyticsScope, range: HistoryRange) {
    let params = this.params(scope);
    for (const [key, value] of Object.entries(range)) params = params.set(key, value);
    return this.http.get<EnvironmentalReport>(apiUrl(API_CONFIG.endpoints.analyticsHistory), { params });
  }
  export(scope: AnalyticsScope) {
    return this.http.get(apiUrl(API_CONFIG.endpoints.analyticsExport), {
      params: this.params(scope), responseType: 'blob', observe: 'response',
    });
  }
}
