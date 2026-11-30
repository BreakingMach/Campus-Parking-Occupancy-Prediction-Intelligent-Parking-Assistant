import type {
  AuditEntry,
  CalendarEntry,
  CameraItem,
  CampusBlock,
  DemandForecastResponse,
  ExplainResponse,
  HeatmapResponse,
  MetricsResponse,
  ModelStatusResponse,
  NavigateResponse,
  OverrideItem,
  PredictionResponse,
  RecommendationResponse,
  ReportCategory,
  RoiVersion,
  RoleMeta,
  SnapshotResponse,
  SystemHealth,
  User,
  ViolationReport,
  ZoneAnalysisResponse,
  ZoneCatalogItem,
} from '../types';

export class ApiError extends Error {
  status: number;
  detail: unknown;

  constructor(message: string, status: number, detail?: unknown) {
    super(message);
    this.status = status;
    this.detail = detail;
  }
}

const STORAGE_KEY = 'LPU_PARKING_API_BASE';

export function getApiBase(): string {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored && stored.trim()) {
    return stored.trim().replace(/\/+$/, '');
  }
  const winBase = (window as unknown as { __API_BASE__?: string }).__API_BASE__;
  if (winBase) {
    return winBase.replace(/\/+$/, '');
  }
  return '';
}

export function setApiBase(url: string): void {
  const cleaned = (url || '').trim().replace(/\/+$/, '');
  if (!cleaned) {
    localStorage.removeItem(STORAGE_KEY);
  } else {
    localStorage.setItem(STORAGE_KEY, cleaned);
  }
}

export function apiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const base = getApiBase();
  return base ? `${base}${cleanPath}` : cleanPath;
}

type UnauthorizedListener = (status: number, detail?: string) => void;
let onAuthIssue: UnauthorizedListener | null = null;

export function registerAuthIssueHandler(fn: UnauthorizedListener | null): void {
  onAuthIssue = fn;
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    form?: FormData;
    skipAuthRedirect?: boolean;
  } = {}
): Promise<T> {
  const init: RequestInit = {
    method: options.method || 'GET',
    credentials: 'include',
    headers: {},
  };

  if (options.form) {
    init.body = options.form;
  } else if (options.body !== undefined) {
    (init.headers as Record<string, string>)['Content-Type'] = 'application/json';
    init.body = JSON.stringify(options.body);
  }

  const res = await fetch(apiUrl(path), init);
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const rawDetail = (data as { detail?: unknown } | null)?.detail;
    const msg =
      typeof rawDetail === 'string'
        ? rawDetail
        : Array.isArray(rawDetail)
        ? rawDetail
            .map((e: { loc?: string[]; msg?: string }) => `${(e.loc || []).slice(-1)[0] || 'field'}: ${e.msg}`)
            .join('; ')
        : `Request failed (HTTP ${res.status})`;

    if (!options.skipAuthRedirect && onAuthIssue) {
      if (res.status === 401) {
        onAuthIssue(401, msg);
      } else if (res.status === 403 && rawDetail === 'password_change_required') {
        onAuthIssue(403, 'password_change_required');
      }
    }
    throw new ApiError(msg, res.status, rawDetail);
  }

  return data as T;
}

// ---------------------------------------------------------------------------
// Health & Reference
// ---------------------------------------------------------------------------

export const fetchHealth = () => apiRequest<SystemHealth>('/api/health', { skipAuthRedirect: true });
export const fetchBlocks = () => apiRequest<CampusBlock[]>('/api/blocks');
export const fetchZones = () => apiRequest<ZoneCatalogItem[]>('/api/zones');
export const fetchRoles = () => apiRequest<RoleMeta[]>('/api/roles');

// ---------------------------------------------------------------------------
// Auth & Account
// ---------------------------------------------------------------------------

export const loginUser = (username: string, password: string) =>
  apiRequest<{ user: User; redirect: string }>('/api/auth/login', {
    method: 'POST',
    body: { username, password },
    skipAuthRedirect: true,
  });

export const logoutUser = () =>
  apiRequest<{ status: string }>('/api/auth/logout', { method: 'POST', skipAuthRedirect: true });

export const fetchMe = () => apiRequest<User>('/api/auth/me', { skipAuthRedirect: true });

export const updateHomeBlock = (home_block: string | null) =>
  apiRequest<User>('/api/auth/me', { method: 'PATCH', body: { home_block } });

export const changePassword = (current_password: string, new_password: string) =>
  apiRequest<{ status: string; redirect: string }>('/api/auth/change-password', {
    method: 'POST',
    body: { current_password, new_password },
  });

// ---------------------------------------------------------------------------
// Predictions, Recommendations & Dispatch
// ---------------------------------------------------------------------------

export function fetchRecommendations(params: {
  destination?: string;
  horizon_minutes?: number;
  arrive_at?: string | null;
  is_exam_day?: boolean | null;
  is_class_transition?: boolean | null;
}): Promise<RecommendationResponse> {
  const q = new URLSearchParams();
  if (params.destination) q.set('destination', params.destination);
  if (params.horizon_minutes != null) q.set('horizon_minutes', String(params.horizon_minutes));
  if (params.arrive_at) q.set('arrive_at', params.arrive_at);
  if (params.is_exam_day != null) q.set('is_exam_day', String(params.is_exam_day));
  if (params.is_class_transition != null) q.set('is_class_transition', String(params.is_class_transition));
  return apiRequest<RecommendationResponse>(`/api/recommendations?${q.toString()}`);
}

export const postNavigate = (zone_id: string) =>
  apiRequest<NavigateResponse>('/api/navigate', { method: 'POST', body: { zone_id } });

export const postPredict = (payload: {
  zone_id: string;
  horizon_minutes: number;
  current_count: number;
  is_exam_day?: boolean | null;
  is_class_transition?: boolean | null;
  timestamp?: string | null;
}) => apiRequest<PredictionResponse>('/api/predict', { method: 'POST', body: payload });

export function fetchExplain(params: {
  zone_id: string;
  current_count: number;
  horizon_minutes: number;
}) {
  const q = new URLSearchParams({
    zone_id: params.zone_id,
    current_count: String(params.current_count),
    horizon_minutes: String(params.horizon_minutes),
  });
  return apiRequest<ExplainResponse>(`/api/explain?${q.toString()}`);
}

// ---------------------------------------------------------------------------
// Estate Operations, Overrides & Violation Reports
// ---------------------------------------------------------------------------

export const fetchSnapshot = () => apiRequest<SnapshotResponse>('/api/snapshot');

export const fetchOverrides = () => apiRequest<{ overrides: OverrideItem[] }>('/api/overrides');

export const setZoneOverride = (
  zoneId: string,
  payload: { status: 'CLOSED' | 'FULL'; reason: string; minutes: number | null }
) => apiRequest<OverrideItem>(`/api/zones/${encodeURIComponent(zoneId)}/override`, { method: 'PUT', body: payload });

export const clearZoneOverride = (zoneId: string) =>
  apiRequest<{ status: string; zone_id: string }>(`/api/zones/${encodeURIComponent(zoneId)}/override`, {
    method: 'DELETE',
  });

export const fetchReportCategories = () => apiRequest<ReportCategory[]>('/api/reports/categories');

export const fetchReports = (status?: string) => {
  const q = status ? `?status=${encodeURIComponent(status)}` : '';
  return apiRequest<{ reports: ViolationReport[]; open_count: number }>(`/api/reports${q}`);
};

export const createReport = (payload: {
  zone_id: string;
  category: string;
  vehicle_number?: string | null;
  description: string;
}) => apiRequest<ViolationReport>('/api/reports', { method: 'POST', body: payload });

export const resolveReport = (reportId: number, note: string) =>
  apiRequest<ViolationReport>(`/api/reports/${reportId}/resolve`, { method: 'POST', body: { note } });

// ---------------------------------------------------------------------------
// Cameras, ROI & Vision Detection
// ---------------------------------------------------------------------------

export const fetchCameras = () => apiRequest<{ cameras: CameraItem[]; source_types: string[] }>('/api/cameras');

export const updateCamera = (
  cameraId: string,
  payload: { source_type?: string; source_url?: string | null; enabled?: boolean }
) => apiRequest<CameraItem>(`/api/cameras/${encodeURIComponent(cameraId)}`, { method: 'PATCH', body: payload });

export const fetchCameraRoi = (cameraId: string) =>
  apiRequest<{ camera_id: string; active: RoiVersion | null }>(`/api/cameras/${encodeURIComponent(cameraId)}/roi`);

export const fetchCameraRoiHistory = (cameraId: string) =>
  apiRequest<{ camera_id: string; versions: RoiVersion[] }>(`/api/cameras/${encodeURIComponent(cameraId)}/roi/history`);

export const saveCameraRoi = (
  cameraId: string,
  payload: { polygon: number[][]; image_width?: number | null; image_height?: number | null; note?: string }
) => apiRequest<RoiVersion>(`/api/cameras/${encodeURIComponent(cameraId)}/roi`, { method: 'PUT', body: payload });

export const activateCameraRoiVersion = (cameraId: string, version: number) =>
  apiRequest<RoiVersion>(`/api/cameras/${encodeURIComponent(cameraId)}/roi/${version}/activate`, { method: 'POST' });

export const ingestCameraCount = (payload: { zone_id: string; camera_id: string; count: number; source: string }) =>
  apiRequest<{ zone_id: string; zone_total: number; occupancy_rate: number }>('/api/ingest', {
    method: 'POST',
    body: payload,
  });

export const detectImage = (form: FormData) =>
  apiRequest<Record<string, unknown>>('/api/detect-image', { method: 'POST', form });

export const detectFrame = (form: FormData) =>
  apiRequest<Record<string, unknown>>('/api/detect-frame', { method: 'POST', form });

// ---------------------------------------------------------------------------
// Analytics, Heatmaps, Demand Forecast & Zone Analysis
// ---------------------------------------------------------------------------

export const fetchMetrics = () => apiRequest<MetricsResponse>('/api/metrics');

export function fetchHeatmap(params: { kind: string; day_type?: string; zone_id?: string; date?: string }) {
  const q = new URLSearchParams({ kind: params.kind });
  if (params.day_type) q.set('day_type', params.day_type);
  if (params.zone_id) q.set('zone_id', params.zone_id);
  if (params.date) q.set('date', params.date);
  return apiRequest<HeatmapResponse>(`/api/heatmap?${q.toString()}`);
}

export function fetchDemandForecast(params: {
  days: number;
  zone_id?: string;
  start?: string;
  exam_dates?: string;
  event_dates?: string;
}) {
  const q = new URLSearchParams({ days: String(params.days) });
  if (params.zone_id) q.set('zone_id', params.zone_id);
  if (params.start) q.set('start', params.start);
  if (params.exam_dates) q.set('exam_dates', params.exam_dates);
  if (params.event_dates) q.set('event_dates', params.event_dates);
  return apiRequest<DemandForecastResponse>(`/api/demand-forecast?${q.toString()}`);
}

export const fetchZoneAnalysis = (zoneId: string) =>
  apiRequest<ZoneAnalysisResponse>(`/api/zone-analysis/${encodeURIComponent(zoneId)}`);

// ---------------------------------------------------------------------------
// Calendar, Model Health & User Admin
// ---------------------------------------------------------------------------

export const fetchCalendar = (days_back = 14, days_ahead = 60) =>
  apiRequest<{ entries: CalendarEntry[]; context_now: Record<string, unknown> }>(
    `/api/calendar?days_back=${days_back}&days_ahead=${days_ahead}`
  );

export const previewCalendar = (payload: Record<string, unknown>) =>
  apiRequest<{ entry: CalendarEntry }>('/api/calendar/preview', { method: 'POST', body: payload });

export const createCalendarEntry = (payload: Record<string, unknown>) =>
  apiRequest<CalendarEntry>('/api/calendar', { method: 'POST', body: payload });

export const deleteCalendarEntry = (entryId: number) =>
  apiRequest<{ status: string }>(`/api/calendar/${entryId}`, { method: 'DELETE' });

export const fetchModelStatus = (days = 7) =>
  apiRequest<ModelStatusResponse>(`/api/model/status?days=${days}`);

export const reloadModel = () =>
  apiRequest<{ status: string; version: string }>('/api/model/reload', { method: 'POST' });

export const fetchUsers = (params?: { role?: string; q?: string }) => {
  const q = new URLSearchParams();
  if (params?.role) q.set('role', params.role);
  if (params?.q) q.set('q', params.q);
  const qs = q.toString();
  return apiRequest<{ users: User[]; counts: Record<string, number>; total: number }>(
    `/api/users${qs ? `?${qs}` : ''}`
  );
};

export const createUserAccount = (payload: Record<string, unknown>) =>
  apiRequest<{ user: User; temporary_password: string }>('/api/users', { method: 'POST', body: payload });

export const updateUserAccount = (userId: number, payload: Record<string, unknown>) =>
  apiRequest<User>(`/api/users/${userId}`, { method: 'PATCH', body: payload });

export const resetUserPassword = (userId: number) =>
  apiRequest<{ user: User; temporary_password: string }>(`/api/users/${userId}/reset-password`, { method: 'POST' });

export const unlockUserAccount = (userId: number) =>
  apiRequest<User>(`/api/users/${userId}/unlock`, { method: 'POST' });

export const deleteUserAccount = (userId: number) =>
  apiRequest<{ status: string }>(`/api/users/${userId}`, { method: 'DELETE' });

export const importUsersCsv = (form: FormData) =>
  apiRequest<{
    created: Array<{ username: string; full_name: string; role: string; home_block?: string; temporary_password: string }>;
    errors: Array<{ line: number; username?: string; error: string }>;
    created_count: number;
    error_count: number;
  }>('/api/users/import', { method: 'POST', form });

export const fetchAuditLog = (params: { limit?: number; offset?: number; actor?: string; action?: string }) => {
  const q = new URLSearchParams();
  if (params.limit != null) q.set('limit', String(params.limit));
  if (params.offset != null) q.set('offset', String(params.offset));
  if (params.actor) q.set('actor', params.actor);
  if (params.action) q.set('action', params.action);
  return apiRequest<{ entries: AuditEntry[] }>(`/api/audit?${q.toString()}`);
}
