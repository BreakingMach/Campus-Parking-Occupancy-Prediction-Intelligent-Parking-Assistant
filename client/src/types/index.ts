export type UserRole = 'admin' | 'warden' | 'guard' | 'faculty' | 'student' | 'vendor';

export interface User {
  id: number;
  username: string;
  role: UserRole;
  role_label: string;
  full_name: string;
  home_block?: string | null;
  home_block_name?: string | null;
  department?: string | null;
  permissions: string[];
  landing_page: string;
  is_active?: boolean;
}

export interface DemoAccount {
  username: string;
  password?: string;
  role: UserRole;
  role_label: string;
  name: string;
  home_block: string;
  description?: string;
}

export interface CampusBlock {
  id: string;
  name: string;
  anchor?: string;
}

export interface ZoneCatalogItem {
  id: string;
  name: string;
  category: string;
  nearby_landmarks: string[];
  theoretical_capacity: number;
  operational_capacity: number;
  camera_id: string;
  walking_distances_meters: Record<string, number>;
  status?: 'AVAILABLE' | 'FILLING' | 'FULL' | 'CLOSED';
  current_count?: number;
  occupancy_rate?: number;
}

export interface ZoneRankItem {
  zone_id: string;
  zone_name: string;
  score: number;
  predicted_occupancy_rate: number;
  predicted_count: number;
  available_spaces: number;
  walking_distance_meters: number;
  status: 'AVAILABLE' | 'FILLING' | 'FULL' | 'CLOSED';
  saturation_prob: number;
  p_free: number;
  p_walk: number;
  operational_capacity: number;
  category: string;
  camera_id: string;
  override_reason?: string;
}

export interface RecommendationResponse {
  destination: string;
  horizon_minutes: number;
  recommended_zones: ZoneRankItem[];
  counterfactual_tip?: string | null;
  requested_block: string;
  requested_block_name: string;
  destination_source: string;
  uses_adjacent_block: boolean;
  data_mode: 'live' | 'demo' | 'estimated';
  arrival_time: string;
  forecast_basis: 'live' | 'calendar' | 'blended';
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

export interface ZoneSnapshot {
  zone_id: string;
  zone_name: string;
  category: string;
  operational_capacity: number;
  current_count: number;
  available_spaces: number;
  occupancy_rate: number;
  saturation_prob: number;
  status: 'AVAILABLE' | 'FILLING' | 'FULL' | 'CLOSED';
  camera_id: string;
  last_updated: string;
  lag_source: 'observed' | 'estimated';
}
