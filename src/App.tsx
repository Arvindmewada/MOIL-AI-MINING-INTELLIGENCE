/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Activity,
  Bell,
  Bot,
  Box,
  Cpu,
  Database,
  FileText,
  GitBranch,
  History,
  Layers,
  LayoutDashboard,
  Map,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Shield,
  Sliders,
  Sun,
  TrendingUp,
  Wrench,
  X,
} from 'lucide-react';
import { NAVIGATION_ITEMS, THEME_CONFIG, type ModuleId } from './config/navigation';
import { api } from './services/api';
import type { AuthUser, DataMode } from './types/mining';
import { DashboardView } from './pages/DashboardView';
import { ExplorationView } from './pages/ExplorationView';
import { ReserveView } from './pages/ReserveView';
import { ForecastingView } from './pages/ForecastingView';
import { RootCauseView } from './pages/RootCauseView';
import { EquipmentView } from './pages/EquipmentView';
import { RecommendationsView } from './pages/RecommendationsView';
import { SimulationView } from './pages/SimulationView';
import { AlertsView } from './pages/AlertsView';
import { DataManagementView } from './pages/DataManagementView';
import { ReportsView } from './pages/ReportsView';
import {
  AssistantPage,
  AuditLogPage,
  DigitalTwinPage,
  Geology3DPage,
} from './pages/AdvancedViews';
import { GlobalSearchModal } from './components/modals/GlobalSearchModal';
import { AuthModal } from './components/modals/AuthModal';

const MODULE_ICONS: Record<ModuleId, React.ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  'digital-twin': Cpu,
  exploration: Map,
  reserves: Layers,
  'geology-3d': Box,
  forecasting: TrendingUp,
  'root-cause': GitBranch,
  simulation: Sliders,
  equipment: Wrench,
  recommendations: Activity,
  alerts: Bell,
  'data-management': Database,
  reports: FileText,
  assistant: Bot,
  'audit-log': History,
};

export default function App() {
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(true);
  const [dataMode, setDataMode] = useState<DataMode>('DEMO');
  const [unreadAlerts, setUnreadAlerts] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Sync Tailwind .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [darkMode]);

  // Initial state & health sync
  const refreshMeta = async () => {
    try {
      const [health, alertRes] = await Promise.all([api.health(), api.getAlerts('all')]);
      setDataMode(health.dataMode);
      setUnreadAlerts(alertRes.unreadCount);
    } catch {
      // Ignore transient init errors
    }
  };

  useEffect(() => {
    void refreshMeta();
  }, [refreshTrigger]);

  // Global keyboard shortcut Cmd/Ctrl+K for search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleModeSwitch = async (mode: DataMode) => {
    try {
      const res = await api.setDataMode(mode);
      setDataMode(res.dataMode);
      setRefreshTrigger((n) => n + 1);
    } catch {
      // Ignore
    }
  };

  const activeConfig =
    NAVIGATION_ITEMS.find((n) => n.id === activeModule) ?? NAVIGATION_ITEMS[0];

  const groups = ['Overview', 'Geoscience', 'Production AI', 'Operations', 'Governance'] as const;

  const renderNavList = (mobile = false) => (
    <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-5">
      {groups.map((grp) => {
        const items = NAVIGATION_ITEMS.filter((i) => i.group === grp);
        return (
          <div key={grp} className="space-y-1">
            {(!sidebarCollapsed || mobile) && (
              <div className="px-2.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                {grp}
              </div>
            )}
            {items.map((item) => {
              const Icon = MODULE_ICONS[item.id];
              const isActive = activeModule === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveModule(item.id);
                    if (mobile) setMobileMenuOpen(false);
                  }}
                  title={item.label}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-slate-900 text-white dark:bg-amber-600 dark:text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {(!sidebarCollapsed || mobile) && (
                    <span className="truncate">{item.label}</span>
                  )}
                </button>
              );
            })}
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] transition-[width] duration-200 ${
          sidebarCollapsed ? 'w-[68px]' : 'w-[256px]'
        }`}
      >
        <div className="h-14 px-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          {!sidebarCollapsed && (
            <span className="font-display font-bold text-sm tracking-tight text-slate-900 dark:text-white truncate">
              {THEME_CONFIG.brandName}
            </span>
          )}
          <button
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Toggle sidebar"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        {renderNavList(false)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-[#0F172A] border-r border-slate-200 dark:border-slate-800 flex flex-col z-10">
            <div className="h-14 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="font-display font-bold text-sm text-slate-900 dark:text-white">
                {THEME_CONFIG.brandName}
              </span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-500"
                aria-label="Close navigation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderNavList(true)}
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <header className="h-14 px-4 lg:px-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] flex items-center justify-between gap-4 sticky top-0 z-30">
          {/* Breadcrumb & Mobile Menu Trigger */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 truncate">
              <span className="hidden sm:inline font-medium text-slate-700 dark:text-slate-300">
                MOIL Operations
              </span>
              <span className="hidden sm:inline">/</span>
              <span className="hidden md:inline">{activeConfig.group}</span>
              <span className="hidden md:inline">/</span>
              <span className="font-semibold text-slate-900 dark:text-white truncate">
                {activeConfig.label}
              </span>
            </div>
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 px-2.5 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Global Search</span>
              <span className="hidden xl:inline font-mono text-[10px] text-slate-400">⌘K</span>
            </button>

            {/* Clear Data Mode Switch (DEMO vs REAL) */}
            <div className="hidden sm:flex items-center p-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px]">
              <button
                onClick={() => void handleModeSwitch('DEMO')}
                className={`px-2 py-1 rounded font-medium whitespace-nowrap ${
                  dataMode === 'DEMO'
                    ? 'bg-white dark:bg-slate-900 text-amber-700 dark:text-amber-400 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Demo Mode
              </button>
              <button
                onClick={() => void handleModeSwitch('REAL')}
                className={`px-2 py-1 rounded font-medium whitespace-nowrap ${
                  dataMode === 'REAL'
                    ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Real Data
              </button>
            </div>

            <button
              onClick={() => setActiveModule('alerts')}
              className="inline-flex items-center px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Operational alerts"
            >
              <Bell className="w-4 h-4" />
              {unreadAlerts > 0 && (
                <span className="ml-1 text-[11px] font-mono font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
                  {unreadAlerts}
                </span>
              )}
            </button>

            <button
              onClick={() => setDarkMode((d) => !d)}
              className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Toggle color theme"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              onClick={() => setAuthModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Shield className="w-3.5 h-3.5 text-amber-600" />
              <span className="hidden md:inline">
                {authUser ? authUser.role : 'Operator Sign-In'}
              </span>
            </button>
          </div>
        </header>

        {/* Active Page Viewport */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">
          {activeModule === 'dashboard' && (
            <DashboardView onNavigate={setActiveModule} refreshTrigger={refreshTrigger} />
          )}
          {activeModule === 'exploration' && (
            <ExplorationView refreshTrigger={refreshTrigger} />
          )}
          {activeModule === 'reserves' && (
            <ReserveView refreshTrigger={refreshTrigger} />
          )}
          {activeModule === 'geology-3d' && (
            <Geology3DPage refreshTrigger={refreshTrigger} />
          )}
          {activeModule === 'digital-twin' && (
            <DigitalTwinPage refreshTrigger={refreshTrigger} />
          )}
          {activeModule === 'forecasting' && (
            <ForecastingView refreshTrigger={refreshTrigger} />
          )}
          {activeModule === 'root-cause' && (
            <RootCauseView refreshTrigger={refreshTrigger} />
          )}
          {activeModule === 'equipment' && (
            <EquipmentView
              refreshTrigger={refreshTrigger}
              authUser={authUser}
              onOpenAuthModal={() => setAuthModalOpen(true)}
            />
          )}
          {activeModule === 'recommendations' && (
            <RecommendationsView refreshTrigger={refreshTrigger} />
          )}
          {activeModule === 'simulation' && (
            <SimulationView refreshTrigger={refreshTrigger} />
          )}
          {activeModule === 'alerts' && (
            <AlertsView
              refreshTrigger={refreshTrigger}
              onAlertChanged={() => setRefreshTrigger((n) => n + 1)}
            />
          )}
          {activeModule === 'data-management' && (
            <DataManagementView
              dataMode={dataMode}
              onModeChange={(m) => void handleModeSwitch(m)}
              authUser={authUser}
              onOpenAuthModal={() => setAuthModalOpen(true)}
              refreshTrigger={refreshTrigger}
            />
          )}
          {activeModule === 'reports' && (
            <ReportsView refreshTrigger={refreshTrigger} />
          )}
          {activeModule === 'assistant' && <AssistantPage />}
          {activeModule === 'audit-log' && (
            <AuditLogPage refreshTrigger={refreshTrigger} />
          )}
        </main>
      </div>

      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={setActiveModule}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        authUser={authUser}
        onAuthSuccess={setAuthUser}
      />
    </div>
  );
}
