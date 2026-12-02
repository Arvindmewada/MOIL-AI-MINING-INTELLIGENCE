import type {
  AIRecommendation,
  AuditLogEntry,
  AuthUser,
  Borehole,
  DashboardSummary,
  DataMode,
  DatasetDomain,
  EquipmentUnit,
  ExplorationZone,
  ForecastInput,
  ForecastResult,
  GeneratedReport,
  Mine,
  NotificationChannelConfig,
  OperationalAlert,
  ReportType,
  ReservePredictionInput,
  ReservePredictionResult,
  RootCauseAnalysisResult,
  SimulationInput,
  SimulationResult,
  UploadedDataset,
  UserRole,
} from '../types/mining';

let inMemoryAuthToken: string | null = null;

export function setAuthToken(token: string | null) {
  inMemoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryAuthToken;
}

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (inMemoryAuthToken) {
    headers.Authorization = `Bearer ${inMemoryAuthToken}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Request failed with status ${res.status}`);
  }
  return data as T;
}

export const api = {
  health: () => apiRequest<{ status: string; dataMode: DataMode }>('/health'),

  authStatus: () =>
    apiRequest<{
      authenticated: boolean;
      user: AuthUser | null;
      adminSetupRequired: boolean;
      envPasscodeConfigured: boolean;
    }>('/api/auth/status'),

  claimAdmin: (payload: { name: string; email: string; password: string; role?: UserRole }) =>
    apiRequest<{ token: string; user: AuthUser }>('/api/auth/claim-admin', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { password: string; role?: UserRole; name?: string }) =>
    apiRequest<{ token: string; user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () => apiRequest<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  setDataMode: (mode: DataMode) =>
    apiRequest<{ dataMode: DataMode }>('/api/mode', {
      method: 'POST',
      body: JSON.stringify({ mode }),
    }),

  getMines: () => apiRequest<{ dataMode: DataMode; mines: Mine[] }>('/api/mines'),

  getExploration: (mineId = 'all') =>
    apiRequest<{
      dataMode: DataMode;
      mines: Mine[];
      zones: ExplorationZone[];
      boreholes: Borehole[];
      disclaimer: string;
    }>(`/api/exploration?mineId=${encodeURIComponent(mineId)}`),

  getDashboardSummary: (filters: {
    mineId?: string;
    dateRange?: string;
    productionType?: string;
    resourceCategory?: string;
    equipmentCategory?: string;
  }) => {
    const params = new URLSearchParams();
    if (filters.mineId) params.set('mineId', filters.mineId);
    if (filters.dateRange) params.set('dateRange', filters.dateRange);
    if (filters.productionType) params.set('productionType', filters.productionType);
    if (filters.resourceCategory) params.set('resourceCategory', filters.resourceCategory);
    if (filters.equipmentCategory) params.set('equipmentCategory', filters.equipmentCategory);
    return apiRequest<DashboardSummary>(`/api/dashboard/summary?${params.toString()}`);
  },

  predictReserve: (input: ReservePredictionInput) =>
    apiRequest<ReservePredictionResult>('/api/reserve/predict', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  forecastProduction: (input: ForecastInput) =>
    apiRequest<ForecastResult>('/api/production/forecast', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  analyzeShortfall: (mineId = 'all') =>
    apiRequest<{
      dataMode: DataMode;
      analysis: Array<{
        mineId: string;
        mineName: string;
        targetTonnes: number;
        actualTonnes: number;
        predictedTonnes: number;
        expectedShortfallTonnes: number;
        shortfallPct: number;
        riskLevel: string;
      }>;
    }>('/api/shortfall/analyze', {
      method: 'POST',
      body: JSON.stringify({ mineId }),
    }),

  analyzeRootCause: (mineId: string) =>
    apiRequest<RootCauseAnalysisResult>('/api/root-cause/analyze', {
      method: 'POST',
      body: JSON.stringify({ mineId }),
    }),

  getEquipment: (mineId = 'all', category = 'all') =>
    apiRequest<{ dataMode: DataMode; equipment: EquipmentUnit[] }>(
      `/api/equipment?mineId=${encodeURIComponent(mineId)}&category=${encodeURIComponent(category)}`
    ),

  updateMaintenance: (payload: {
    equipmentId: string;
    status: EquipmentUnit['status'];
    type: 'Preventive' | 'Corrective' | 'Inspection';
    summary: string;
    technician: string;
    downtimeHrs: number;
  }) =>
    apiRequest<{ unit: EquipmentUnit }>('/api/equipment/maintenance', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getRecommendations: (mineId = 'all') =>
    apiRequest<{ recommendations: AIRecommendation[] }>(
      `/api/recommendations?mineId=${encodeURIComponent(mineId)}`
    ),

  generateRecommendations: () =>
    apiRequest<{ addedCount: number; recommendations: AIRecommendation[] }>(
      '/api/recommendations/generate',
      { method: 'POST', body: JSON.stringify({}) }
    ),

  updateRecommendation: (
    id: string,
    payload: {
      status: AIRecommendation['status'];
      solution?: string;
      actualOutcomeTonnes?: number;
      outcomeNotes?: string;
    }
  ) =>
    apiRequest<{ recommendation: AIRecommendation }>(`/api/recommendations/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  getSimulations: () => apiRequest<{ simulations: SimulationResult[] }>('/api/simulations'),

  runSimulation: (input: SimulationInput) =>
    apiRequest<SimulationResult>('/api/simulation/run', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  saveSimulation: (sim: SimulationResult) =>
    apiRequest<{ simulations: SimulationResult[] }>('/api/simulations/save', {
      method: 'POST',
      body: JSON.stringify(sim),
    }),

  getAlerts: (mineId = 'all') =>
    apiRequest<{
      alerts: OperationalAlert[];
      notificationConfig: NotificationChannelConfig;
      unreadCount: number;
    }>(`/api/alerts?mineId=${encodeURIComponent(mineId)}`),

  updateAlert: (id: string, action: 'acknowledge' | 'resolve' | 'markRead') =>
    apiRequest<{ alert: OperationalAlert }>(`/api/alerts/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ action }),
    }),

  updateNotificationConfig: (config: NotificationChannelConfig) =>
    apiRequest<{ notificationConfig: NotificationChannelConfig }>('/api/alerts/config', {
      method: 'POST',
      body: JSON.stringify(config),
    }),

  getDatasets: () =>
    apiRequest<{ dataMode: DataMode; datasets: UploadedDataset[] }>('/api/data/datasets'),

  uploadDataset: (payload: {
    name: string;
    domain: DatasetDomain;
    columns: string[];
    columnMapping: Record<string, string>;
    rows: Array<Record<string, string | number | null>>;
  }) =>
    apiRequest<{ dataset: UploadedDataset }>('/api/data/upload', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  cleanDataset: (id: string) =>
    apiRequest<{ dataset: UploadedDataset }>(`/api/data/datasets/${encodeURIComponent(id)}/clean`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),

  deleteDataset: (id: string) =>
    apiRequest<{ ok: boolean }>(`/api/data/datasets/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  getReports: () => apiRequest<{ reports: GeneratedReport[] }>('/api/reports'),

  generateReport: (payload: {
    type: ReportType;
    mineId: string;
    period: string;
    format: 'PDF' | 'Excel' | 'CSV';
  }) =>
    apiRequest<{ report: GeneratedReport }>('/api/reports/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  queryAssistant: (question: string) =>
    apiRequest<{ answer: string; sources: string[]; model: string }>('/api/assistant/query', {
      method: 'POST',
      body: JSON.stringify({ question }),
    }),

  getAuditLogs: () => apiRequest<{ logs: AuditLogEntry[] }>('/api/audit-logs'),
};
