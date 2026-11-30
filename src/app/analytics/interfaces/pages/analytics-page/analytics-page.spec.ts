import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, input, output, signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { HttpErrorResponse, HttpHeaders, HttpResponse } from '@angular/common/http';
import { BehaviorSubject, Subject, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { AnalyticsPage } from './analytics-page';
import { AnalyticsApiService } from '../../../infrastructure/analytics-api.service';
import { AnalyticsResponse, EnvironmentalPoint, EnvironmentalReport } from '../../../domain/analytics';
import { WorkspaceContextService, WorkspaceSelection } from '../../../../shared/services/workspace-context.service';
import { WorkspaceAccessService } from '../../../../shared/services/workspace-access.service';
import { HeaderComponent } from '../../../../shared/components/header/header';
import { SidebarComponent } from '../../../../shared/components/sidebar/sidebar';
import { InventoryFileDownloadService } from '../../../../inventory/interfaces/services/inventory-file-download';
import { ownerAccess } from '../../../../shared/testing/workspace.fixtures';
import { LocalizedDatePipe, TranslatePipe } from '../../../../core/i18n/i18n.module';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { AssistantService } from '../../../../assistant/assistant.service';

@Component({ selector: 'app-header', template: '' })
class HeaderStub { showWorkspaceSwitcher = input(false); isSidebarOpen = input(false); sidebarToggleRequested = output(); }
@Component({ selector: 'app-sidebar', template: '' })
class SidebarStub { isOpen = input(false); closeRequested = output(); }

const space = { ...ownerAccess, id: { value: 'space-1' }, name: 'Home' };
const cellar = { id: { value: 'cellar-1' }, spaceId: space.id, name: 'Principal' };
const thresholds = { min_temp: 12, max_temp: 18, min_humidity: null, max_humidity: null };
const point = (device_id = 'device-1', cellar_id: string | null = 'cellar-1'): EnvironmentalPoint => ({ device_id, cellar_id, timestamp: '2026-11-27T12:00:00Z', temperature: 0, humidity: null, is_out_of_bounds: null, reason: null, thresholds: null });
function history(): EnvironmentalReport {
  return { space_id: space.id.value, cellar_id: null, start: '2026-11-27T00:00:00Z', end: '2026-11-28T00:00:00Z',
    sampling_mode: 'events_deadband_heartbeat', statistics_basis: 'stored_points_not_time_weighted', legacy_points_have_unknown_thresholds: true,
    thresholds: null, thresholds_scope: 'per_sensor', points: [point()], points_truncated: true, sensors_truncated: true, incidents_truncated: true,
    active_incidents: [], sensors: [{ device_id: 'device-1', cellar_id: null, thresholds, temperature: 0, humidity: null,
      last_reading_at: '2026-11-27T23:00:00Z', last_communication_at: '2026-11-28T00:00:00Z', is_stale: true, is_online: true, is_out_of_bounds: null }],
    summary: { temperature: { min: 0, max: 20, avg: 10 }, humidity: { min: null, max: null, avg: null }, total_points: 9000,
      total_incidents: 50, active_incidents_count: 25, unmonitored_cellars: 2, last_reading_at: null, is_stale: true } };
}
function response(): AnalyticsResponse {
  return { environment: history(), inventory: { space_id: 'space-1', cellar_id: null, as_of: '2026-11-28T00:00:00Z',
    total_references: 120, total_bottles: 0, estimated_total_value: '0.00', currency: null, price_basis: 'purchase_price',
    bottles_without_price: 0, references_without_price: 1, valuation_is_partial: true, references_without_recorded_exits: 100,
    movement_coverage: 'recorded_exits_only', rotation_window_days: 30, default_low_stock_threshold: 3, replenishment_rule: '',
    by_type: [{ value: null, total_references: 120, total_bottles: 0 }], by_country: [], distributions_truncated: true,
    stagnant: [], stagnant_total: 30, replenishment: [], replenishment_total: 40, lists_truncated: true } };
}

describe('Analytics page', () => {
  let fixture: ComponentFixture<AnalyticsPage>;
  let page: AnalyticsPage;
  let selection: ReturnType<typeof signal<WorkspaceSelection>>;
  let changes: BehaviorSubject<WorkspaceSelection>;
  const api = { inventory: vi.fn(), history: vi.fn(), export: vi.fn() };
  const access = { can: vi.fn(), hasFeature: vi.fn() };
  const download = { download: vi.fn() };
  const assistant = { chat: vi.fn() };
  beforeEach(async () => {
    selection = signal<WorkspaceSelection>({ space, cellar }); changes = new BehaviorSubject(selection());
    api.inventory.mockReset().mockReturnValue(of(response())); api.history.mockReset().mockReturnValue(of(history())); api.export.mockReset().mockReturnValue(new Subject());
    access.can.mockReset().mockReturnValue(true); access.hasFeature.mockReset().mockReturnValue(true); download.download.mockReset();
    assistant.chat.mockReset().mockReturnValue(of({ reply: 'Análisis del ámbito' }));
    await TestBed.configureTestingModule({ imports: [AnalyticsPage], providers: [provideRouter([]),
      { provide: AnalyticsApiService, useValue: api }, { provide: WorkspaceAccessService, useValue: access },
      { provide: InventoryFileDownloadService, useValue: download },
      { provide: AssistantService, useValue: assistant },
      { provide: WorkspaceContextService, useValue: { selection, selectionChanges: changes.asObservable(), cellars: signal([cellar]), loading: signal(false), error: signal(''), ensureLoaded: vi.fn() } },
    ] }).overrideComponent(AnalyticsPage, { remove: { imports: [HeaderComponent, SidebarComponent] }, add: { imports: [HeaderStub, SidebarStub, TranslatePipe, LocalizedDatePipe] } }).compileComponents();
    fixture = TestBed.createComponent(AnalyticsPage); page = fixture.componentInstance; fixture.detectChanges();
  });
  const text = () => (fixture.nativeElement as HTMLElement).textContent!;
  it('loads deterministic analytics on Free without requiring an AI feature', () => {
    expect(api.inventory).toHaveBeenCalledWith({ spaceId: 'space-1' });
    expect(api.history).toHaveBeenCalledWith({ spaceId: 'space-1' }, { period: '7d' });
    expect(access.hasFeature).not.toHaveBeenCalledWith('stock_analysis');
  });
  it('localizes analytics and dates into English without changing server data', () => {
    const i18n = TestBed.inject(I18nService); i18n.setLanguage('en'); fixture.detectChanges();
    expect(text()).toContain('Analytics'); expect(text()).toContain('Current inventory');
    expect(text()).toContain('Partial valuation'); expect(text()).not.toContain('Valoración parcial');
    i18n.setLanguage('es');
  });
  it('shows server aggregates, zero value, null metrics and incomplete coverage explicitly', () => {
    expect(page.history()?.summary.total_points).toBe(9000); expect(page.inventory()?.stagnant_total).toBe(30);
    for (const fragment of ['0.00', 'Valoración parcial', 'Moneda no informada', 'Respuesta parcial', 'Distribuciones parciales', 'Listas parciales', 'Sin cava asignada', 'Lectura antigua o ausente', 'Comparación con límites no disponible', '— %']) expect(text()).toContain(fragment);
    expect(text()).not.toContain('S/');
  });
  it('renders references and bottles as distinct labelled KPIs, including zero stock', () => {
    const cards = [...(fixture.nativeElement as HTMLElement).querySelectorAll('.kpi-grid:first-of-type .card')];
    const references = cards.find(card => card.querySelector('h3')?.textContent?.includes('Referencias / etiquetas distintas'));
    const bottles = cards.find(card => card.querySelector('h3')?.textContent?.includes('Botellas en existencia'));
    expect(references?.querySelector('strong')?.textContent?.trim()).toBe('120');
    expect(bottles?.querySelector('strong')?.textContent?.trim()).toBe('0');
    expect(references).not.toBe(bottles);
  });
  it('shows stale warnings from server state and removes them when readings are recent', () => {
    const warning = 'Cobertura ambiental incompleta o lecturas antiguas';
    expect(text()).toContain(warning); expect(text()).toContain('Lectura antigua o ausente');
    const report = history();
    report.summary.is_stale = false;
    report.sensors = report.sensors.map(sensor => ({ ...sensor, is_stale: false }));
    api.history.mockReturnValue(of(report)); page.loadHistory(); fixture.detectChanges();
    expect(text()).not.toContain(warning); expect(text()).not.toContain('Lectura antigua o ausente');
    expect(text()).toContain('Lectura reciente');
  });
  it('switches to the selected cellar without changing global workspace selection', () => {
    page.scopeMode = 'cellar'; page.refresh();
    expect(api.inventory).toHaveBeenLastCalledWith({ spaceId: 'space-1', cellarId: 'cellar-1' });
    expect(selection().cellar).toBe(cellar);
  });
  it('fails closed on mismatched cellar links and missing read permission', () => {
    page.scopeMode = 'cellar'; selection.set({ space, cellar: { ...cellar, spaceId: { value: 'other' } } });
    api.inventory.mockClear(); page.refresh(); expect(api.inventory).not.toHaveBeenCalled(); expect(page.inventory()).toBeNull();
    access.can.mockReturnValue(false); page.scopeMode = 'space'; page.refresh(); expect(api.inventory).not.toHaveBeenCalled();
  });
  it('reloads only history for presets and rejects invalid custom ranges locally', () => {
    const inventoryCalls = api.inventory.mock.calls.length;
    page.period = '24h'; page.changePeriod(); expect(api.history).toHaveBeenLastCalledWith({ spaceId: 'space-1' }, { period: '24h' });
    page.period = 'custom'; page.changePeriod(); const count = api.history.mock.calls.length;
    page.customStart = 'invalid'; page.applyCustomRange(); expect(api.history).toHaveBeenCalledTimes(count); expect(page.rangeError()).not.toBe('');
    page.customStart = '2026-01-01T00:00'; page.customEnd = '2026-01-02T00:00'; page.applyCustomRange();
    expect(api.history.mock.lastCall?.[1].start).toMatch(/Z$/); expect(api.inventory).toHaveBeenCalledTimes(inventoryCalls);
  });
  it('keeps historical series separate by both device and original cellar', () => {
    api.history.mockReturnValue(of({ ...history(), points: [point(), point('device-2'), point('device-1', 'old-cellar'), point('device-1', null)] }));
    page.loadHistory(); expect(page.series()).toHaveLength(4); expect(page.series().every(s => s.points.length === 1)).toBe(true);
  });
  it('keeps independent inventory and history errors', () => {
    api.history.mockReturnValue(throwError(() => new Error('offline'))); page.refresh();
    expect(page.inventory()).not.toBeNull(); expect(page.historyError()).not.toBe(''); expect(page.historyLoading()).toBe(false);
    api.history.mockReturnValue(of(history())); api.inventory.mockReturnValue(throwError(() => new Error())); page.refresh();
    expect(page.history()).not.toBeNull(); expect(page.inventoryError()).not.toBe('');
  });
  it('cancels late responses and exports when workspace changes', () => {
    const late = new Subject<AnalyticsResponse>(); api.inventory.mockReturnValue(new Subject<AnalyticsResponse>()).mockReturnValueOnce(late); page.refresh(); page.exportCsv();
    selection.set({ space: { ...space, id: { value: 'space-2' } }, cellar: null }); changes.next(selection());
    expect(page.exporting()).toBe(false); late.next(response()); expect(page.inventory()?.space_id).not.toBe('space-1');
    fixture.destroy(); expect(late.observed).toBe(false);
  });
  it('prevents duplicate export and uses the shared download boundary', () => {
    const result = new Subject<HttpResponse<Blob>>(); api.export.mockReturnValue(result);
    page.exportCsv(); page.exportCsv(); expect(api.export).toHaveBeenCalledTimes(1);
    const file = new HttpResponse({ body: new Blob(['csv']), headers: new HttpHeaders({ 'Content-Disposition': 'attachment; filename="server.csv"' }) }); result.next(file); result.complete();
    expect(download.download).toHaveBeenCalledWith(expect.objectContaining({ body: file.body }), expect.stringMatching(/^vinevault-reporte-\d{4}-\d{2}-\d{2}\.csv$/)); expect(page.exporting()).toBe(false);
    expect(download.download.mock.lastCall?.[0].headers.has('Content-Disposition')).toBe(false);
  });
  it('checks export capability inside the handler', () => {
    access.hasFeature.mockReturnValue(false); page.exportCsv(); expect(api.export).not.toHaveBeenCalled();
  });
  it('decodes oversized Blob errors without downloading an error file', async () => {
    api.export.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 413, error: new Blob(['{}']) })));
    page.exportCsv(); await fixture.whenStable(); expect(page.exportError()).toContain('demasiado grande'); expect(download.download).not.toHaveBeenCalled();
  });
  it('analyzes the exact dashboard scope and never starts AI automatically', () => {
    expect(assistant.chat).not.toHaveBeenCalled();
    page.analysisQuestion = ' Consulta '; page.analyze();
    expect(assistant.chat).toHaveBeenLastCalledWith({ spaceId: 'space-1' }, 'SOMMELIER_ANALYSIS', 'Consulta', []);
    expect(page.analysis()).toBe('Análisis del ámbito');
    page.scopeMode = 'cellar'; page.refresh(); page.analyze();
    expect(assistant.chat.mock.lastCall?.[0]).toEqual({ spaceId: 'space-1', cellarId: 'cellar-1' });
  });
  it('keeps metrics and CSV available on empty AI responses and quota failures', () => {
    assistant.chat.mockReturnValue(of({ reply: ' ' })); page.analyze();
    expect(page.analysisError()).toContain('no devolvió contenido');
    assistant.chat.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 429 }))); page.analyze();
    expect(page.analysisError()).toContain('cuota'); expect(page.analysisLoading()).toBe(false);
    expect(page.inventory()).not.toBeNull(); expect(page.history()).not.toBeNull();
  });
  it('renders AI loading and controlled outage without hiding inventory or environmental history', () => {
    const pending = new Subject<{ reply: string }>(); assistant.chat.mockReturnValue(pending);
    page.analyze(); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.analysis-card').getAttribute('aria-busy')).toBe('true');
    expect(text()).toContain('Consultando IA…');
    pending.error(new HttpErrorResponse({ status: 503 })); fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.analysis-card [role="alert"]').textContent).toContain('La IA no está disponible');
    expect(fixture.nativeElement.querySelector('.analysis-card').getAttribute('aria-busy')).toBe('false');
    expect(text()).toContain('Botellas en existencia'); expect(text()).toContain('Histórico ambiental');
    expect(page.inventoryError()).toBe(''); expect(page.historyError()).toBe('');
  });
  it('cancels AI on scope changes and denies requests without feature permission', () => {
    const late = new Subject<{ reply: string }>(); assistant.chat.mockReturnValue(late);
    page.analyze(); page.analyze(); expect(assistant.chat).toHaveBeenCalledTimes(1);
    page.scopeMode = 'cellar'; page.refresh(); late.next({ reply: 'Old scope' });
    expect(late.observed).toBe(false); expect(page.analysis()).toBe(''); expect(page.analysisLoading()).toBe(false);
    access.hasFeature.mockReturnValue(false); page.analyze(); expect(assistant.chat).toHaveBeenCalledTimes(1);
  });
});
