import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, OnChanges } from '@angular/core';
import { I18nModule } from '../../../core/i18n/i18n.module';
import { EnvironmentalPoint } from '../../domain/analytics';

/** Discrete events, not interpolated continuous measurements. Each instance has one historical assignment. */
@Component({
  selector: 'app-environment-chart', standalone: true, imports: [CommonModule, I18nModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <figure>
      <figcaption>{{ (metric === 'temperature' ? 'Temperatura' : 'Humedad') | t }} · {{ unit }}</figcaption>
      <p *ngIf="!dots.length">{{ 'Sin puntos para esta métrica.' | t }}</p>
      <svg *ngIf="dots.length" viewBox="0 0 640 180" role="img" [attr.aria-label]="(metric === 'temperature' ? 'Temperatura' : 'Humedad') | t">
        <text x="2" y="18">{{ maximum | number:'1.0-2' }}</text>
        <text x="2" y="150">{{ minimum | number:'1.0-2' }}</text>
        <path d="M 50 14 V 150 H 626" />
        <circle *ngFor="let dot of dots" [attr.cx]="dot.x" [attr.cy]="dot.y" r="3" [class.outside]="dot.outside">
          <title>{{ dot.point.timestamp }} · {{ dot.value }} {{ unit }} · {{ 'Límites históricos' | t }}: {{ dot.low ?? '—' }} / {{ dot.high ?? '—' }}</title>
        </circle>
      </svg>
      <div class="axis"><span>{{ start | localizedDate:'short' }}</span><span>{{ end | localizedDate:'short' }}</span></div>
      <p class="legend" *ngIf="dots.length">{{ 'Ámbar: métrica fuera de sus límites históricos conocidos.' | t }}</p>
      <details *ngIf="dots.length" (toggle)="showPoints = $any($event.target).open">
        <summary>{{ 'Ver puntos y límites históricos' | t }}</summary>
        <div class="point-table" *ngIf="showPoints"><table>
          <thead><tr><th>{{ 'Fecha del punto' | t }}</th><th>{{ 'Valor medido' | t }}</th><th>{{ 'Límites históricos' | t }}</th></tr></thead>
          <tbody><tr *ngFor="let dot of dots"><td>{{ dot.point.timestamp | localizedDate:'medium' }}</td><td>{{ dot.value }} {{ unit }}</td><td>{{ dot.low ?? '—' }} / {{ dot.high ?? '—' }}</td></tr></tbody>
        </table></div>
      </details>
    </figure>
  `,
  styles: [`:host{display:block;min-width:0}figure{margin:0}figcaption{color:#d4af37;font-size:13px}svg{width:100%;display:block;fill:#8dd9ce}text{font-size:12px;fill:#b6c2ce}path{stroke:#394651;fill:none}.outside{fill:#ffb685}.axis{display:flex;justify-content:space-between;gap:12px;color:#aab4c0;font-size:11px}p{color:#aab4c0}.legend,details{font-size:12px}summary{cursor:pointer;padding:8px 0;color:#e7ce81}.point-table{overflow:auto;max-height:260px}table{border-collapse:collapse;width:100%}td,th{padding:8px;text-align:left;border-bottom:1px solid #293640}summary:focus-visible{outline:2px solid #d4af37}`],
})
export class EnvironmentChart implements OnChanges {
  @Input({ required: true }) points: readonly EnvironmentalPoint[] = [];
  @Input({ required: true }) metric: 'temperature' | 'humidity' = 'temperature';
  @Input({ required: true }) start = '';
  @Input({ required: true }) end = '';
  minimum = 0; maximum = 0;
  showPoints = false;
  dots: { x: number; y: number; value: number; low: number | null; high: number | null; outside: boolean; point: EnvironmentalPoint }[] = [];
  get unit() { return this.metric === 'temperature' ? '°C' : '%'; }
  ngOnChanges(): void {
    const points = this.points.filter(p => p[this.metric] !== null && Number.isFinite(p[this.metric]) && Number.isFinite(Date.parse(p.timestamp)));
    const values = points.map(p => p[this.metric]!);
    this.minimum = values.length ? Math.min(...values) : 0;
    this.maximum = values.length ? Math.max(...values) : 0;
    const from = Date.parse(this.start), duration = Math.max(1, Date.parse(this.end) - from);
    const span = this.maximum - this.minimum;
    this.dots = points.map(point => {
      const low = (this.metric === 'temperature' ? point.thresholds?.min_temp : point.thresholds?.min_humidity) ?? null;
      const high = (this.metric === 'temperature' ? point.thresholds?.max_temp : point.thresholds?.max_humidity) ?? null;
      return {
        x: 50 + 576 * Math.max(0, Math.min(1, (Date.parse(point.timestamp) - from) / duration)),
        y: span ? 150 - 132 * (point[this.metric]! - this.minimum) / span : 82,
        value: point[this.metric]!, point, low, high,
        outside: (low !== null && point[this.metric]! < low) || (high !== null && point[this.metric]! > high),
      };
    });
  }
}
