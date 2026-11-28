export interface Distribution { value: string | null; total_references: number; total_bottles: number; }
export interface RotationItem {
  id: string; cellar_id: string; name: string; quantity: number; last_exit_at: string | null;
  days_since_registration_or_last_exit: number; exits_last_30_days: number;
  low_stock_threshold: number; suggested_replenishment: number; reason: string | null;
}
export interface InventoryAnalytics {
  space_id: string; cellar_id: string | null; as_of: string; total_references: number; total_bottles: number;
  estimated_total_value: string; bottles_without_price: number; references_without_price: number;
  price_basis: string; currency: string | null; valuation_is_partial: boolean;
  references_without_recorded_exits: number; movement_coverage: string; rotation_window_days: number;
  default_low_stock_threshold: number; replenishment_rule: string; by_type: Distribution[]; by_country: Distribution[];
  distributions_truncated: boolean; stagnant: RotationItem[]; stagnant_total: number;
  replenishment: RotationItem[]; replenishment_total: number; lists_truncated: boolean;
}
export interface EnvironmentalThresholds {
  min_temp: number | null; max_temp: number | null; min_humidity: number | null; max_humidity: number | null;
}
export interface EnvironmentalPoint {
  device_id: string; cellar_id: string | null; timestamp: string; temperature: number | null; humidity: number | null;
  is_out_of_bounds: boolean | null; reason: string | null; thresholds: EnvironmentalThresholds | null;
}
export interface EnvironmentalSensor {
  device_id: string; cellar_id: string | null; thresholds: EnvironmentalThresholds;
  temperature: number | null; humidity: number | null; last_reading_at: string | null;
  last_communication_at: string | null; is_stale: boolean; is_online: boolean; is_out_of_bounds: boolean | null;
}
export interface MetricStatistics { min: number | null; max: number | null; avg: number | null; }
export interface EnvironmentalReport {
  space_id: string; cellar_id: string | null; start: string; end: string; sampling_mode: string;
  statistics_basis: string; legacy_points_have_unknown_thresholds: boolean;
  thresholds: EnvironmentalThresholds | null; thresholds_scope: string;
  sensors: EnvironmentalSensor[]; points: EnvironmentalPoint[]; points_truncated: boolean; sensors_truncated: boolean;
  active_incidents: { id: string; device_id: string; metric: string; threshold_metric: string;
    threshold_value: string | null; actual_value: string | null; occurred_at: string }[];
  incidents_truncated: boolean;
  summary: { temperature: MetricStatistics; humidity: MetricStatistics; total_points: number; total_incidents: number;
    active_incidents_count: number; unmonitored_cellars: number; last_reading_at: string | null; is_stale: boolean };
}
export interface AnalyticsResponse { inventory: InventoryAnalytics; environment: EnvironmentalReport; }
export interface AnalyticsScope { spaceId: string; cellarId?: string; }
export type HistoryRange = { period: '24h' | '7d' | '30d' } | { start: string; end: string };

export function customHistoryRange(start: string, end: string, now = Date.now()): HistoryRange | null {
  if (!start || !end) return null;
  const from = new Date(start).getTime(), to = new Date(end).getTime();
  return Number.isFinite(from) && Number.isFinite(to) && from < to && to <= now && to - from <= 30 * 86400000
    ? { start: new Date(from).toISOString(), end: new Date(to).toISOString() } : null;
}
