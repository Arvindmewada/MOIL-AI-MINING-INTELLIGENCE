export type ModuleId =
  | 'dashboard'
  | 'exploration'
  | 'reserves'
  | 'forecasting'
  | 'root-cause'
  | 'equipment'
  | 'recommendations'
  | 'simulation'
  | 'alerts'
  | 'data-management'
  | 'reports'
  | 'geology-3d'
  | 'digital-twin'
  | 'assistant'
  | 'audit-log';

export interface NavItemConfig {
  id: ModuleId;
  label: string;
  shortLabel: string;
  group: 'Overview' | 'Geoscience' | 'Production AI' | 'Operations' | 'Governance';
  description: string;
}

export const NAVIGATION_ITEMS: NavItemConfig[] = [
  {
    id: 'dashboard',
    label: 'Executive Dashboard',
    shortLabel: 'Dashboard',
    group: 'Overview',
    description: 'Enterprise KPIs, mine performance, shortfall heatmaps & alerts',
  },
  {
    id: 'digital-twin',
    label: 'Mining Digital Twin',
    shortLabel: 'Digital Twin',
    group: 'Overview',
    description: 'Live operational topology, bottlenecks & scenario comparison',
  },
  {
    id: 'exploration',
    label: 'Exploration & Satellite GIS',
    shortLabel: 'Exploration GIS',
    group: 'Geoscience',
    description: 'Satellite surface indices, borehole markers & perspectivity zones',
  },
  {
    id: 'reserves',
    label: 'AI Reserve Estimation',
    shortLabel: 'Reserve AI',
    group: 'Geoscience',
    description: 'Certified vs AI resource estimation, depth profiles & CSV import',
  },
  {
    id: 'geology-3d',
    label: '3D Geological Block Model',
    shortLabel: '3D Geology',
    group: 'Geoscience',
    description: 'Interactive 3D orebody geometry, grade voxels & drillholes',
  },
  {
    id: 'forecasting',
    label: 'Shortfall Prediction',
    shortLabel: 'Forecasting',
    group: 'Production AI',
    description: 'Random Forest, XGBoost, SARIMA & Linear Regression forecasts',
  },
  {
    id: 'root-cause',
    label: 'Explainable Root Cause',
    shortLabel: 'Root Cause AI',
    group: 'Production AI',
    description: 'SHAP attribution & engineering drivers of production shortfall',
  },
  {
    id: 'simulation',
    label: 'What-If Simulation',
    shortLabel: 'What-If Engine',
    group: 'Production AI',
    description: 'Interactive sensitivity testing & saved scenario comparison',
  },
  {
    id: 'equipment',
    label: 'Equipment Intelligence',
    shortLabel: 'Fleet Health',
    group: 'Operations',
    description: 'Predictive maintenance, utilization & breakdown risk monitoring',
  },
  {
    id: 'recommendations',
    label: 'Optimization Engine',
    shortLabel: 'AI Optimizer',
    group: 'Operations',
    description: 'Actionable optimization workflow & outcome recovery tracking',
  },
  {
    id: 'alerts',
    label: 'Alerts & Notifications',
    shortLabel: 'Alert Center',
    group: 'Operations',
    description: 'Prioritized operational alerts & email/WhatsApp dispatch config',
  },
  {
    id: 'data-management',
    label: 'Data Management',
    shortLabel: 'Datasets',
    group: 'Governance',
    description: 'CSV/Excel ingestion, column mapping, validation & quality scoring',
  },
  {
    id: 'reports',
    label: 'Reporting & Export',
    shortLabel: 'Reports',
    group: 'Governance',
    description: 'Export PDF, Excel & CSV reports with model & data lineage',
  },
  {
    id: 'assistant',
    label: 'AI Mining Assistant',
    shortLabel: 'AI Assistant',
    group: 'Governance',
    description: 'Natural-language operational Q&A grounded in live project data',
  },
  {
    id: 'audit-log',
    label: 'Audit & Activity Log',
    shortLabel: 'Audit Log',
    group: 'Governance',
    description: 'Immutable trail of model runs, approvals & dataset updates',
  },
];

export const THEME_CONFIG = {
  brandName: 'MOIL AI Intelligence',
  brandSubtitle: 'Manganese Operations & Geoscience Platform',
  colors: {
    navy: '#0B1120',
    charcoal: '#1E293B',
    amberAccent: '#D97706',
    emeraldAccent: '#16A34A',
    crimsonAlert: '#DC2626',
  },
} as const;
