import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, catchError, distinctUntilChanged, finalize, from, ignoreElements, tap } from 'rxjs';
import { I18nModule } from '../../../../core/i18n/i18n.module';
import { HeaderComponent } from '../../../../shared/components/header/header';
import { SidebarComponent } from '../../../../shared/components/sidebar/sidebar';
import { WorkspaceContextService } from '../../../../shared/services/workspace-context.service';
import { WorkspaceAccessService } from '../../../../shared/services/workspace-access.service';
import { InventoryFileDownloadService, inventoryExportError } from '../../../../inventory/interfaces/services/inventory-file-download';
import { AnalyticsApiService } from '../../../infrastructure/analytics-api.service';
import { AnalyticsScope, EnvironmentalPoint, EnvironmentalReport, HistoryRange, InventoryAnalytics, customHistoryRange } from '../../../domain/analytics';
import { EnvironmentChart } from '../../components/environment-chart';
import { AssistantService } from '../../../../assistant/assistant.service';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-analytics-page', standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, RouterLink, I18nModule, HeaderComponent, SidebarComponent, EnvironmentChart],
  templateUrl: './analytics-page.html', styleUrl: './analytics-page.css',
})
export class AnalyticsPage implements OnInit {
  readonly workspace = inject(WorkspaceContextService);
  readonly access = inject(WorkspaceAccessService);
  private readonly api = inject(AnalyticsApiService);
  private readonly download = inject(InventoryFileDownloadService);
  private readonly assistant = inject(AssistantService);
  private readonly i18n = inject(I18nService);
  private readonly destroyRef = inject(DestroyRef);
  readonly inventory = signal<InventoryAnalytics | null>(null);
  readonly history = signal<EnvironmentalReport | null>(null);
  readonly historyFetchedAt = signal<Date | null>(null);
  readonly inventoryLoading = signal(false);
  readonly historyLoading = signal(false);
  readonly exporting = signal(false);
  readonly inventoryError = signal('');
  readonly historyError = signal('');
  readonly exportError = signal('');
  readonly rangeError = signal('');
  readonly analysisLoading = signal(false);
  readonly analysis = signal('');
  readonly analysisError = signal('');
  analysisQuestion = '';
  readonly series = signal<{ key: string; deviceId: string; cellarId: string | null; points: EnvironmentalPoint[] }[]>([]);
  private inventoryRequest?: Subscription;
  private historyRequest?: Subscription;
  private exportRequest?: Subscription;
  private analysisRequest?: Subscription;
  private generation = 0;
  isSidebarOpen = window.innerWidth > 768;
  scopeMode: 'space' | 'cellar' = 'space';
  period: '24h' | '7d' | '30d' | 'custom' = '7d';
  customStart = '';
  customEnd = '';
  private appliedRange: HistoryRange = { period: '7d' };

  ngOnInit(): void {
    this.workspace.selectionChanges.pipe(
      distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)), takeUntilDestroyed(this.destroyRef),
    ).subscribe(() => this.refresh());
    this.workspace.ensureLoaded();
    this.destroyRef.onDestroy(() => this.cancel());
  }
  private cancel(): void {
    this.generation++;
    this.inventoryRequest?.unsubscribe(); this.historyRequest?.unsubscribe(); this.exportRequest?.unsubscribe();
    this.analysisRequest?.unsubscribe();
    this.analysisLoading.set(false); this.analysis.set(''); this.analysisError.set(''); this.analysisQuestion = '';
    this.inventoryLoading.set(false); this.historyLoading.set(false); this.exporting.set(false);
  }
  get scope(): AnalyticsScope | null {
    const { space, cellar } = this.workspace.selection();
    if (!space || !this.access.can('READ')) return null;
    if (this.scopeMode === 'cellar' && (!cellar || cellar.spaceId.value !== space.id.value)) return null;
    return { spaceId: space.id.value, ...(this.scopeMode === 'cellar' ? { cellarId: cellar!.id.value } : {}) };
  }
  get contextParams() { return { spaceId: this.scope?.spaceId, wineCellarId: this.scope?.cellarId }; }
  cellarName(id: string | null): string | null { return this.workspace.cellars().find(c => c.id.value === id)?.name ?? id; }
  refresh(): void {
    this.cancel(); this.inventory.set(null); this.history.set(null); this.series.set([]);
    this.inventoryError.set(''); this.historyError.set(''); this.exportError.set('');
    const scope = this.scope;
    if (!scope) return;
    this.inventoryLoading.set(true);
    this.inventoryRequest = this.api.inventory(scope).pipe(finalize(() => this.inventoryLoading.set(false))).subscribe({
      next: response => this.inventory.set(response.inventory),
      error: () => this.inventoryError.set('No se pudo cargar la analítica de inventario.'),
    });
    this.loadHistory();
  }
  changePeriod(): void {
    this.rangeError.set('');
    if (this.period === 'custom') return;
    this.appliedRange = { period: this.period }; this.loadHistory();
  }
  applyCustomRange(): void {
    const range = customHistoryRange(this.customStart, this.customEnd);
    if (!range) { this.rangeError.set('Indica un rango válido, no futuro y de hasta 30 días.'); return; }
    this.rangeError.set(''); this.appliedRange = range; this.loadHistory();
  }
  loadHistory(): void {
    this.historyRequest?.unsubscribe(); this.history.set(null); this.historyFetchedAt.set(null); this.series.set([]); this.historyError.set('');
    const scope = this.scope;
    if (!scope) { this.historyLoading.set(false); return; }
    this.historyLoading.set(true);
    this.historyRequest = this.api.history(scope, this.appliedRange).pipe(finalize(() => this.historyLoading.set(false))).subscribe({
      next: report => {
        this.history.set(report);
        this.historyFetchedAt.set(new Date());
        const groups = new Map<string, { key: string; deviceId: string; cellarId: string | null; points: EnvironmentalPoint[] }>();
        for (const point of report.points) {
          const key = `${point.device_id}:${point.cellar_id ?? ''}`;
          if (!groups.has(key)) groups.set(key, { key, deviceId: point.device_id, cellarId: point.cellar_id, points: [] });
          groups.get(key)!.points.push(point);
        }
        this.series.set([...groups.values()]);
      },
      error: () => this.historyError.set('No se pudo cargar el histórico ambiental. Revisa el rango e inténtalo de nuevo.'),
    });
  }
  exportCsv(): void {
    const scope = this.scope;
    if (!scope || this.exporting() || !this.access.hasFeature('excel_export')) return;
    const generation = this.generation;
    this.exporting.set(true); this.exportError.set('');
    this.exportRequest = this.api.export(scope).pipe(
      catchError(error => from(inventoryExportError(error, 'La exportación no está disponible en este espacio.')).pipe(
        tap(message => { if (generation === this.generation) this.exportError.set(message); }), ignoreElements(),
      )),
      finalize(() => this.exporting.set(false)),
    ).subscribe(response => this.download.download(response.clone({ headers: response.headers.delete('Content-Disposition') }),
      `vinevault-reporte-${new Date().toISOString().slice(0, 10)}.csv`));
  }

  analyze(): void {
    const scope = this.scope;
    if (!scope || this.analysisLoading() || !this.access.hasFeature('sommelier_analysis')) return;
    const generation = this.generation;
    const message = this.analysisQuestion.trim() || this.i18n.t('Analiza el inventario y el estado ambiental de este ámbito. Indica datos insuficientes y prioriza acciones sin inventar información.');
    if (message.length > 2000) return;
    this.analysisLoading.set(true); this.analysis.set(''); this.analysisError.set('');
    this.analysisRequest = this.assistant.chat(scope, 'SOMMELIER_ANALYSIS', message, []).pipe(
      takeUntilDestroyed(this.destroyRef), finalize(() => this.analysisLoading.set(false)),
    ).subscribe({
      next: response => {
        if (generation !== this.generation) return;
        if (typeof response?.reply !== 'string' || !response.reply.trim()) {
          this.analysisError.set('La IA no devolvió contenido. Los indicadores y el CSV siguen disponibles.');
          return;
        }
        this.analysis.set(response.reply.trim());
      },
      error: error => {
        if (generation !== this.generation) return;
        const status = error instanceof HttpErrorResponse ? error.status : 0;
        this.analysisError.set(status === 403
          ? 'Tu plan o permiso no permite análisis de IA en este ámbito.'
          : status === 429
            ? 'La cuota de IA está temporalmente agotada. Puedes seguir consultando los indicadores.'
            : 'La IA no está disponible. Los indicadores y el CSV siguen disponibles; inténtalo más tarde.');
      },
    });
  }
}
