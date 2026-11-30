export type UserRole = 'admin' | 'warden' | 'faculty' | 'student' | 'vendor' | 'guard';

export interface User {
  id: number;
  username: string;
  role: UserRole;
  role_label: string;
  full_name: string;
  home_block?: string | null;
  home_block_name?: string | null;
  home_block_anchor?: string | null;
  department?: string | null;
  is_active?: boolean;
  is_expired?: boolean;
  is_locked?: boolean;
  must_change_password?: boolean;
  expires_at?: string | null;
  last_login_at?: string | null;
  permissions: string[];
  landing_page: string;
}

export interface RoleMeta {
  role: UserRole;
  label: string;
  permissions: string[];
}

export interface CampusBlock {
  id: string;
  name: string;
  group: string;
  anchor: string;
  is_reference: boolean;
}

export interface ZoneCatalogItem {
  zone_id: string;
  name: string;
  category: string;
  operational_capacity: number;
  theoretical_capacity: number;
  camera_id: string;
  nearby_landmarks: string[];
}

export interface CampusConditions {
  holiday?: boolean;
  holiday_names?: string[];
  weekend?: boolean;
  exam_day?: boolean;
  exam_names?: string[];
  bell_window?: boolean;
  events_now?: Array<{ name: string; venue_block?: string; expected_vehicles?: number }>;
  events_soon?: Array<{ name: string; venue_block?: string; expected_vehicles?: number }>;
}

export interface ZoneRankItem {
  zone_id: string;
  name: string;
  category: string;
  score: number;
  predicted_count: number;
  operational_capacity: number;
  available_spaces: number;
  occupancy_rate: number;
  saturation_probability: number;
  walking_distance_meters: number;
  walking_time_minutes: number;
  status: 'AVAILABLE' | 'FILLING_FAST' | 'SATURATED' | 'CLOSED' | 'FULL';
  camera_age_seconds: number;
  override_reason?: string | null;
  p_free?: number | null;
  likely_full: boolean;
  predicted_low?: number | null;
  predicted_high?: number | null;
  confidence?: 'high' | 'medium' | 'low' | 'demo' | null;
  count_source?: 'camera' | 'simulated' | 'profile' | null;
  forecast_basis?: 'live' | 'blended' | 'calendar' | null;
}

export interface RecommendationResponse {
  destination: string;
  horizon_minutes: number;
  recommended_zones: ZoneRankItem[];
  counterfactual_tip?: string | null;
  requested_block?: string | null;
  requested_block_name?: string | null;
  destination_source?: 'home_block' | 'selected' | null;
  uses_adjacent_block: boolean;
  data_mode?: 'live' | 'demo' | 'estimated' | null;
  conditions?: CampusConditions | null;
  arrival_time?: string | null;
  forecast_basis?: 'live' | 'blended' | 'calendar' | null;
}

export interface NavigateResponse {
  status: string;
  zone_id: string;
  active_in_flight_count: number;
  message: string;
}

export interface PredictionResponse {
  zone_id: string;
  zone_name: string;
  horizon_minutes: number;
  predicted_vehicle_count: number;
  predicted_low?: number | null;
  predicted_high?: number | null;
  operational_capacity: number;
  available_spaces: number;
  occupancy_rate: number;
  saturation_probability: number;
  p_free?: number | null;
  status: string;
  confidence_level: string;
  lag_source: string;
  stream_frozen?: boolean;
}

export interface SnapshotAlert {
  zone_id: string;
  name: string;
  severity: 'critical' | 'warning' | string;
  type: string;
  message: string;
}

export interface OverrideItem {
  zone_id: string;
  zone_name?: string;
  status: 'CLOSED' | 'FULL';
  reason?: string;
  set_by: string;
  set_at: string;
  expires_at?: string | null;
}

export interface SnapshotZone {
  zone_id: string;
  name: string;
  camera_id: string;
  category: string;
  operational_capacity: number;
  predicted_vehicle_count: number;
  predicted_low?: number | null;
  predicted_high?: number | null;
  available_spaces: number;
  occupancy_rate: number;
  saturation_probability: number;
  p_free?: number | null;
  current_count: number;
  current_occupancy_rate: number;
  status: 'AVAILABLE' | 'FILLING_FAST' | 'SATURATED' | 'CLOSED' | 'FULL';
  camera_age_seconds: number;
  camera_status: 'live' | 'stale' | 'offline' | 'demo' | string;
  count_source?: 'camera' | 'simulated' | 'profile' | null;
  confidence?: string | null;
  stream_frozen: boolean;
  override?: OverrideItem | null;
}

export interface SnapshotResponse {
  alerts: SnapshotAlert[];
  timestamp: string;
  total_capacity: number;
  total_occupied: number;
  total_available: number;
  campus_occupancy_rate: number;
  is_peak_hour: boolean;
  data_mode: 'live' | 'demo' | 'estimated';
  zones_by_source: Record<string, number>;
  calendar_context: CampusConditions;
  model: {
    version?: string;
    trained_on?: string;
  };
  zones: SnapshotZone[];
}

export interface ReportCategory {
  id: string;
  label: string;
}

export interface ViolationReport {
  id: number;
  created_at: string;
  reporter_id: number;
  reporter_username: string;
  zone_id: string;
  zone_name: string;
  category: string;
  category_label: string;
  vehicle_number?: string | null;
  description: string;
  status: 'open' | 'resolved';
  resolved_by?: string | null;
  resolved_at?: string | null;
  resolution_note?: string | null;
}

export interface CameraItem {
  camera_id: string;
  zone_id: string;
  zone_name: string;
  label: string;
  source_type: string;
  source_url?: string | null;
  enabled: boolean;
  active_roi_version?: number | null;
  active_roi_points: number;
}

export interface RoiVersion {
  id?: number;
  camera_id: string;
  version: number;
  polygon: number[][];
  image_width?: number | null;
  image_height?: number | null;
  note?: string;
  created_by: string;
  created_at: string;
  is_active: boolean;
}

export interface ModelMetricsRow {
  Model: string;
  Horizon: string;
  Split?: string;
  MAE?: number | null;
  RMSE?: number | null;
  R2?: number | null;
  Inflection_MAE?: number | null;
  PR_AUC?: number | null;
  Recall?: number | null;
  Accuracy?: number | null;
}

export interface MetricsResponse {
  saturation?: Record<string, unknown> | null;
  models: ModelMetricsRow[];
  ml_ready: boolean;
  xgboost_h15: {
    mae?: number | null;
    r2?: number | null;
    inflection_mae?: number | null;
  };
  saturation_classifier: {
    pr_auc?: number | null;
    recall?: number | null;
    accuracy?: number | null;
  };
}

export interface HeatmapResponse {
  kind: string;
  day_type?: string;
  date?: string;
  zone_id?: string;
  cols: number[];
  rows: string[];
  row_ids?: string[];
  values: number[][];
  data_source: string;
}

export interface DemandForecastRow {
  zone_id: string;
  zone_name: string;
  date: string;
  weekday: string;
  first_time_above_75?: string | null;
  peak_time: string;
  peak_occupancy: number;
  peak_vehicles: number;
  hours_above_90: number;
  hourly: number[];
}

export interface DemandForecastResponse {
  start: string;
  days: number;
  zone_id?: string | null;
  scenario: {
    exam_dates: string[];
    event_dates: string[];
    holiday_dates: string[];
  };
  calendar_entries_applied: CalendarEntry[];
  forecast: DemandForecastRow[];
}

export interface ZoneAnalysisResponse {
  zone_id: string;
  zone_name: string;
  category: string;
  capacity: number;
  data_source: string;
  mean_occupancy: number;
  p95_occupancy: number;
  share_time_saturated: number;
  weekday_profile: number[];
  weekend_profile: number[];
  weekday_peak_hour: number;
  weekday_peak_occupancy: number;
  typical_fill_hour?: number | null;
  typical_drain_hour?: number | null;
  weekend_to_weekday_ratio: number;
}

export interface ExplainFeatureItem {
  feature: string;
  value?: number | string;
  effect_cars: number;
}

export interface ExplainResponse {
  zone_id: string;
  horizon_minutes: number;
  lag_source: string;
  base_value: number;
  predicted: number;
  contributions: ExplainFeatureItem[];
}

export interface CalendarImpact {
  zone_id: string;
  name: string;
  extra_vehicles: number;
  extra_occupancy_pct: number;
}

export interface CalendarEntry {
  id: number;
  kind: 'event' | 'exam' | 'holiday';
  name: string;
  start: string;
  end: string;
  venue_block?: string | null;
  expected_vehicles?: number | null;
  notes?: string;
  created_by?: string;
  impact?: CalendarImpact[];
}

export interface ModelStatusResponse {
  loaded: boolean;
  error?: string | null;
  meta: {
    version?: string;
    trained_at?: string;
    data_source?: string;
    data_from?: string;
    data_to?: string;
    rows?: number;
    zones?: number;
    features?: number;
    intervals?: string;
    libraries?: Record<string, string>;
    notes?: string;
  };
  backtest: Record<string, {
    MAE?: number;
    persistence_MAE?: number;
    skill_vs_persistence_pct?: number;
    interval_coverage?: number;
    free_slot_brier?: number;
    free_slot_brier_climatology?: number;
  }>;
  regime_metrics: Array<{
    horizon: string;
    regime: string;
    rows: number;
    MAE: number;
    persistence_MAE: number;
    skill_vs_persistence_pct: number;
  }>;
  data_mode: {
    mode: string;
    zones_by_source?: Record<string, number>;
  };
  zones: Array<{
    zone_id: string;
    name: string;
    count_source: string;
    camera_status: string;
    age_seconds: number;
    current_count: number;
    confidence: string;
    frozen: boolean;
  }>;
  live_accuracy: {
    window_days: number;
    scored_forecasts: number;
    horizons: Record<string, {
      n: number;
      MAE: number;
      training_MAE?: number;
      mae_vs_training?: number;
      bias: number;
      interval_coverage: number;
      free_slot_brier: number;
    }>;
    drift: {
      status: string;
      detail: string;
    };
  };
}

export interface SystemHealth {
  status: string;
  service: string;
  campus: string;
  total_monitored_zones: number;
  forecast_horizons_minutes: number[];
  ml_model: {
    xgboost_loaded: boolean;
    error?: string | null;
    version?: string;
    trained_on?: string;
  };
  data_mode: string;
  yolo_model: {
    loaded: boolean;
    server_side: boolean;
    note?: string;
  };
  timestamp: string;
}

export interface AuditEntry {
  id: number;
  ts: string;
  actor_username?: string | null;
  action: string;
  target?: string | null;
  detail?: Record<string, unknown> | null;
  ip?: string | null;
}
