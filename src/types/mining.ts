export type DataMode = 'DEMO' | 'REAL';

export type UserRole = 'ADMIN' | 'MINE_MANAGER' | 'GEOLOGIST' | 'OPERATOR';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export type MineType = 'Underground' | 'Opencast' | 'Mixed';

export interface Mine {
  id: string;
  name: string;
  code: string;
  district: string;
  state: 'Madhya Pradesh' | 'Maharashtra';
  type: MineType;
  lat: number;
  lng: number;
  leaseAreaHa: number;
  certifiedReserveMt: number;
  aiEstimatedResourceMt: number;
  avgMnGradePct: number;
  monthlyTargetTonnes: number;
  actualProductionTonnes: number;
  predictedProductionTonnes: number;
  equipmentAvailabilityPct: number;
  explorationPotentialScore: number;
  primaryFormation: string;
  activeShaftsOrPits: number;
  status: 'Operational' | 'Constrained' | 'Maintenance Window';
  ndviAvg: number;
  ndwiAvg: number;
  bsiAvg: number;
  lstCelsius: number;
  rainfallMm: number;
  soilMoisturePct: number;
}

export interface Borehole {
  id: string;
  mineId: string;
  code: string;
  lat: number;
  lng: number;
  elevationM: number;
  totalDepthM: number;
  oreInterceptFromM: number;
  oreInterceptToM: number;
  oreThicknessM: number;
  mnGradePct: number;
  feGradePct: number;
  pGradePct: number;
  formation: string;
  rockDensity: number;
  recoveryFactor: number;
  drilledDate: string;
  verified: boolean;
}

export interface ExplorationZone {
  id: string;
  mineId: string;
  name: string;
  areaHa: number;
  centerLat: number;
  centerLng: number;
  polygonOffsets: Array<[number, number]>;
  ndvi: number;
  ndwi: number;
  bsi: number;
  lstCelsius: number;
  rainfallMm: number;
  soilMoisturePct: number;
  geologicalUnit: string;
  perspectivityIndex: number;
  priorityTier: 'High' | 'Moderate' | 'Low';
  boreholeCount: number;
  notes: string;
}

export interface MonthlyProductionRecord {
  month: string;
  mineId: string;
  targetTonnes: number;
  actualTonnes: number;
  predictedTonnes: number;
  rainfallMm: number;
  equipmentAvailabilityPct: number;
  crusherUptimePct: number;
  blastingDelayHrs: number;
  workforceAvailabilityPct: number;
  avgGradePct: number;
  shortfallRisk: 'Low' | 'Moderate' | 'High' | 'Critical';
}

export type EquipmentCategory = 'Excavator' | 'Dumper' | 'Drill' | 'Crusher' | 'Loader' | 'Hoist';
export type EquipmentStatus = 'Active' | 'Standby' | 'Maintenance' | 'Breakdown';

export interface MaintenanceRecord {
  id: string;
  date: string;
  type: 'Preventive' | 'Corrective' | 'Inspection';
  summary: string;
  technician: string;
  downtimeHrs: number;
}

export interface EquipmentUnit {
  id: string;
  name: string;
  category: EquipmentCategory;
  mineId: string;
  mineName: string;
  status: EquipmentStatus;
  operatingHours: number;
  hoursSinceService: number;
  fuelConsumptionLph: number;
  temperatureC: number;
  availabilityPct: number;
  utilizationPct: number;
  downtimeHrs: number;
  healthScore: number;
  breakdownRiskPct: number;
  nextServiceDueHrs: number;
  lastMaintenanceDate: string;
  maintenanceHistory: MaintenanceRecord[];
}

export type RecommendationStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'REJECTED'
  | 'MODIFIED';

export type PriorityLevel = 'Critical' | 'High' | 'Medium' | 'Low';

export interface AIRecommendation {
  id: string;
  mineId: string;
  mineName: string;
  category: 'Fleet' | 'Blasting' | 'Grade Control' | 'Maintenance' | 'Crusher' | 'Haulage';
  problem: string;
  solution: string;
  reason: string;
  priority: PriorityLevel;
  expectedImpactTonnes: number;
  estimatedRecoveryDesc: string;
  implementationTime: string;
  supportingData: string[];
  confidencePct: number | null;
  status: RecommendationStatus;
  createdAt: string;
  updatedAt: string;
  actualOutcomeTonnes?: number;
  outcomeNotes?: string;
}

export type AlertType =
  | 'Production Shortfall'
  | 'Equipment Failure'
  | 'Maintenance Warning'
  | 'Weather Risk'
  | 'Exploration Anomaly'
  | 'Operational Delay';

export interface OperationalAlert {
  id: string;
  mineId: string;
  mineName: string;
  type: AlertType;
  priority: PriorityLevel;
  title: string;
  description: string;
  recommendedAction: string;
  timestamp: string;
  status: 'Active' | 'Acknowledged' | 'Resolved';
  acknowledgedBy?: string;
  resolvedAt?: string;
  unread: boolean;
}

export interface NotificationChannelConfig {
  emailEnabled: boolean;
  emailRecipients: string;
  whatsappEnabled: boolean;
  whatsappNumber: string;
  minPriority: PriorityLevel;
  lastDispatchTest?: string;
}

export interface ReservePredictionInput {
  mineId: string;
  boreholeId: string;
  drillingDepthM: number;
  oreThicknessM: number;
  mnGradePct: number;
  formation: string;
  areaHa: number;
  rockDensity: number;
  recoveryFactor: number;
}

export interface ReserveBlockVoxel {
  x: number;
  y: number;
  z: number;
  mnGradePct: number;
  tonnes: number;
  formation: string;
}

export interface ReservePredictionResult {
  mineId: string;
  mineName: string;
  boreholeId: string;
  dataMode: DataMode;
  certifiedReserveMt: number;
  aiEstimatedResourceTonnes: number;
  aiEstimatedRecoverableTonnes: number;
  avgMnGradePct: number;
  estimatedOreVolumeM3: number;
  confidenceInterval95: {
    lowerTonnes: number;
    upperTonnes: number;
    supported: boolean;
    sampleCount: number;
    note: string;
  };
  depthProfile: Array<{ depthM: number; mnGradePct: number; rockType: string }>;
  blockModel: ReserveBlockVoxel[];
  historicalComparison: Array<{ year: string; certifiedMt: number; aiEstimateMt: number }>;
  modelInfo: {
    algorithm: string;
    calibrationBasis: string;
    limitations: string;
  };
  dataQuality: {
    score: number;
    issues: string[];
    status: 'Validated' | 'Warning';
  };
}

export type ForecastModelName = 'Random Forest' | 'XGBoost' | 'SARIMA' | 'Linear Regression';

export interface ForecastInput {
  mineId: string;
  horizon: 'daily' | 'weekly' | 'monthly';
  model: ForecastModelName;
  historicalProductionTonnes: number;
  monthlyTargetTonnes: number;
  dailyProductionTonnes: number;
  rainfallMm: number;
  soilMoisturePct: number;
  blastingDelayHrs: number;
  excavatorAvailabilityPct: number;
  dumperAvailabilityPct: number;
  crusherUptimePct: number;
  equipmentDowntimeHrs: number;
  workforceAvailabilityPct: number;
  oreGradePct: number;
}

export interface ForecastModelMetric {
  model: ForecastModelName;
  predictedTonnes: number;
  mae: number;
  rmse: number;
  mapePct: number;
  r2: number;
}

export interface ForecastResult {
  mineId: string;
  mineName: string;
  horizon: 'daily' | 'weekly' | 'monthly';
  selectedModel: ForecastModelName;
  dataMode: DataMode;
  predictedProductionTonnes: number;
  targetTonnes: number;
  expectedShortfallTonnes: number;
  achievementPct: number;
  shortfallRisk: 'Low' | 'Moderate' | 'High' | 'Critical';
  uncertaintyRange: { lower: number; upper: number };
  series: Array<{
    label: string;
    actual: number | null;
    predicted: number;
    target: number;
    lowerBound: number;
    upperBound: number;
  }>;
  modelComparison: ForecastModelMetric[];
}

export interface RootCauseFactor {
  factor: string;
  contributionPct: number;
  estimatedLossTonnes: number;
  shapValueTonnes: number;
  severity: PriorityLevel;
  affectedMine: string;
  plainExplanation: string;
  correctiveAction: string;
}

export interface RootCauseAnalysisResult {
  mineId: string;
  mineName: string;
  baselineTargetTonnes: number;
  actualOrPredictedTonnes: number;
  totalShortfallTonnes: number;
  shapBaseValueTonnes: number;
  factors: RootCauseFactor[];
  executiveNarrative: string;
}

export interface SimulationInput {
  name?: string;
  mineId: string;
  rainfallMm: number;
  equipmentAvailabilityPct: number;
  numDumpers: number;
  excavatorAvailabilityPct: number;
  blastingDelayHrs: number;
  crusherUptimePct: number;
  equipmentDowntimeHrs: number;
  workforceAvailabilityPct: number;
}

export interface SimulationResult {
  id: string;
  name: string;
  mineId: string;
  mineName: string;
  timestamp: string;
  inputs: SimulationInput;
  baselineProductionTonnes: number;
  simulatedProductionTonnes: number;
  monthlyTargetTonnes: number;
  baselineShortfallTonnes: number;
  expectedShortfallTonnes: number;
  shortfallReductionTonnes: number;
  equipmentImpactTonnes: number;
  weatherImpactTonnes: number;
  productionRecoveryPct: number;
  suggestedActions: string[];
  breakdownComparison: Array<{
    metric: string;
    baseline: number;
    simulated: number;
  }>;
}

export type DatasetDomain = 'geological' | 'borehole' | 'production' | 'equipment' | 'weather';

export interface UploadedDataset {
  id: string;
  name: string;
  domain: DatasetDomain;
  uploadedBy: string;
  uploadedAt: string;
  rowCount: number;
  columns: string[];
  columnMapping: Record<string, string>;
  missingValueCount: number;
  duplicateRowCount: number;
  qualityScore: number;
  validationErrors: string[];
  status: 'Valid' | 'Warning' | 'Invalid';
  cleaned: boolean;
  previewRows: Array<Record<string, string | number | null>>;
}

export type ReportType =
  | 'Executive Summary'
  | 'Exploration Report'
  | 'Resource Estimation Report'
  | 'Production Forecasting Report'
  | 'Shortfall Analysis Report'
  | 'Root Cause Report'
  | 'Equipment Utilization Report'
  | 'Recommendation Report'
  | 'Simulation Report';

export interface GeneratedReport {
  id: string;
  title: string;
  type: ReportType;
  mineId: string;
  mineName: string;
  period: string;
  format: 'PDF' | 'Excel' | 'CSV';
  generatedAt: string;
  generatedBy: string;
  dataMode: DataMode;
  modelInfo: string;
  dataSource: string;
  limitations: string;
  summaryMetrics: Array<{ label: string; value: string }>;
  tableHeaders: string[];
  tableRows: Array<Array<string | number>>;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: UserRole;
  action: string;
  module: string;
  details: string;
}

export interface DashboardSummary {
  dataMode: DataMode;
  totalEstimatedResourcesMt: number;
  totalCertifiedReservesMt: number;
  totalMonthlyTargetTonnes: number;
  totalActualProductionTonnes: number;
  totalPredictedProductionTonnes: number;
  achievementPct: number;
  totalShortfallTonnes: number;
  avgEquipmentAvailabilityPct: number;
  avgExplorationPotential: number;
  activeAlertsCount: number;
  criticalAlertsCount: number;
  mines: Mine[];
  monthlyTrends: MonthlyProductionRecord[];
  topRecommendations: AIRecommendation[];
  activeAlerts: OperationalAlert[];
  equipmentByCategory: Array<{
    category: EquipmentCategory;
    count: number;
    avgAvailability: number;
    avgUtilization: number;
    totalDowntimeHrs: number;
  }>;
  shortfallHeatmap: Array<{
    mineId: string;
    mineName: string;
    months: Array<{ month: string; riskScore: number; shortfallTonnes: number }>;
  }>;
}
