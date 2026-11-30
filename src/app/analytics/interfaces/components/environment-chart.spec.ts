import { TestBed } from '@angular/core/testing';
import { EnvironmentChart } from './environment-chart';
import { EnvironmentalPoint } from '../../domain/analytics';

describe('Discrete environmental charts', () => {
  const point = (temperature: number | null, humidity: number | null = null): EnvironmentalPoint => ({ device_id: 'device', cellar_id: null,
    timestamp: '2026-11-27T12:00:00Z', temperature, humidity, thresholds: null, is_out_of_bounds: null, reason: null });
  it('preserves zero, excludes null values, and retains unknown historical thresholds', () => {
    TestBed.configureTestingModule({ imports: [EnvironmentChart] });
    const fixture = TestBed.createComponent(EnvironmentChart);
    fixture.componentRef.setInput('points', [point(0), point(null), point(20)]);
    fixture.componentRef.setInput('start', '2026-11-27T00:00:00Z'); fixture.componentRef.setInput('end', '2026-11-28T00:00:00Z');
    fixture.detectChanges();
    expect(fixture.componentInstance.dots.map(d => d.value)).toEqual([0, 20]);
    expect(fixture.componentInstance.dots.every(d => d.low === null && d.high === null)).toBe(true);
    expect(fixture.nativeElement.querySelectorAll('circle')).toHaveLength(2);
    expect(fixture.nativeElement.querySelectorAll('polyline')).toHaveLength(0);
  });
  it('keeps constant series finite and metrics independent', () => {
    const chart = new EnvironmentChart(); chart.points = [point(10, 0), point(10, 0)];
    chart.start = '2026-11-27T00:00:00Z'; chart.end = '2026-11-28T00:00:00Z'; chart.metric = 'humidity'; chart.ngOnChanges();
    expect(chart.dots.map(d => d.value)).toEqual([0, 0]); expect(chart.dots.every(d => Number.isFinite(d.y))).toBe(true);
  });
  it('does not color humidity as outside solely because temperature triggered the combined flag', () => {
    const chart = new EnvironmentChart();
    chart.points = [{ ...point(30, 60), is_out_of_bounds: true, thresholds: { min_temp: 12, max_temp: 18, min_humidity: 50, max_humidity: 70 } }];
    chart.start = '2026-11-27T00:00:00Z'; chart.end = '2026-11-28T00:00:00Z'; chart.metric = 'humidity'; chart.ngOnChanges();
    expect(chart.dots[0].outside).toBe(false);
    chart.metric = 'temperature'; chart.ngOnChanges(); expect(chart.dots[0].outside).toBe(true);
  });
  it('sorts samples, includes limits in scale and draws measurement and threshold lines', () => {
    const chart = new EnvironmentChart();
    const thresholds = { min_temp: 12, max_temp: 18, min_humidity: null, max_humidity: null };
    chart.points = [{ ...point(15), timestamp: '2026-11-27T14:00:00Z', thresholds }, { ...point(14), thresholds }];
    chart.start = '2026-11-27T00:00:00Z'; chart.end = '2026-11-28T00:00:00Z'; chart.ngOnChanges();
    expect(chart.minimum).toBe(12); expect(chart.maximum).toBe(18);
    expect(chart.dots.map(d => d.value)).toEqual([14, 15]); expect(chart.measurementPath).toContain('L');
    expect(chart.lowPath).not.toBe(''); expect(chart.highPath).not.toBe('');
  });
  it('breaks lines at missing measurements and never invents unknown thresholds', () => {
    const chart = new EnvironmentChart();
    chart.points = [point(12), { ...point(null), timestamp: '2026-11-27T13:00:00Z' }, { ...point(15), timestamp: '2026-11-27T14:00:00Z' }];
    chart.start = '2026-11-27T00:00:00Z'; chart.end = '2026-11-28T00:00:00Z'; chart.ngOnChanges();
    expect(chart.measurementPath).not.toContain('L'); expect(chart.lowPath).toBe(''); expect(chart.highPath).toBe('');
  });
});
