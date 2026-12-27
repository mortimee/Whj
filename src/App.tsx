import { useCallback, useEffect, useState } from 'react';
import {
  BellOff,
  Download,
  LayoutDashboard,
  Lock,
  Menu,
  Moon,
  PhoneOff,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import { AppRulesModal } from './components/AppRulesModal';
import { AppRulesView } from './components/AppRulesView';
import { CallsSmsView } from './components/CallsSmsView';
import { OverviewView } from './components/OverviewView';
import { PopupsAlertsView } from './components/PopupsAlertsView';
import { PrivacyPhishingView } from './components/PrivacyPhishingView';
import { DEFAULT_STATE, STORAGE_KEY } from './data/defaults';
import type {
  AlertShieldState,
  AppListStatus,
  AppRule,
  CallSmsSettings,
  LaunchGateSettings,
  PopupAlertSettings,
  SecurityEvent,
  ViewId,
} from './types/shield';

const NAV_ITEMS: { id: ViewId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'calls-sms', label: 'Calls & SMS', icon: PhoneOff },
  { id: 'popups', label: 'Pop-ups & Alerts', icon: BellOff },
  { id: 'privacy', label: 'Privacy & Phishing', icon: Lock },
  { id: 'apps', label: 'App Lists', icon: Shield },
];

const VIEW_TITLES: Record<ViewId, { crumb: string; subtitle: string }> = {
  overview: {
    crumb: 'Overview',
    subtitle: 'Monitor active protection layers and recent interceptions.',
  },
  'calls-sms': {
    crumb: 'Calls & SMS',
    subtitle: 'Block unsolicited callers, robocalls, and spam text messages.',
  },
  popups: {
    crumb: 'Pop-ups & Alerts',
    subtitle: 'Stop full-screen overlays and disruptive alerts from system and user apps.',
  },
  privacy: {
    crumb: 'Privacy & Phishing',
    subtitle: 'Reinforce security protocols and inspect suspicious links safely.',
  },
  apps: {
    crumb: 'App Lists',
    subtitle: 'Whitelist trusted apps and blacklist intrusive system or user apps.',
  },
};

function loadInitialState(): AlertShieldState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<AlertShieldState>;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      callSms: {
        ...DEFAULT_STATE.callSms,
        ...(parsed.callSms || {}),
      },
      popups: {
        ...DEFAULT_STATE.popups,
        ...(parsed.popups || {}),
      },
      launchGate: {
        ...DEFAULT_STATE.launchGate,
        ...(parsed.launchGate || {}),
        heldAppIds: Array.isArray(parsed.launchGate?.heldAppIds)
          ? parsed.launchGate.heldAppIds
          : [],
      },
      apps: Array.isArray(parsed.apps) && parsed.apps.length > 0 ? parsed.apps : DEFAULT_STATE.apps,
      events: Array.isArray(parsed.events) ? parsed.events : DEFAULT_STATE.events,
      protocols:
        Array.isArray(parsed.protocols) && parsed.protocols.length > 0
          ? parsed.protocols
          : DEFAULT_STATE.protocols,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export default function App() {
  const [state, setState] = useState<AlertShieldState>(loadInitialState);
  const [activeView, setActiveView] = useState<ViewId>('overview');
  const [appModalOpen, setAppModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage unavailable or quota reached
    }
  }, [state]);

  // Escape closes modals/drawers
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAppModalOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const notify = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const addEvent = useCallback((event: Omit<SecurityEvent, 'id' | 'timestamp'>) => {
    const newEvent: SecurityEvent = {
      ...event,
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      events: [newEvent, ...prev.events].slice(0, 60),
    }));
  }, []);

  const handleSetAppStatus = useCallback(
    (appId: string, status: AppListStatus) => {
      setState((prev) => {
        const target = prev.apps.find((a) => a.id === appId);
        if (!target) return prev;
        const nextApps = prev.apps.map((app) => {
          if (app.id !== appId) return app;
          return {
            ...app,
            status,
            blockFullScreenPopups: status === 'blacklist' ? true : status === 'whitelist' ? false : app.blockFullScreenPopups,
            blockDisruptiveNotifications: status === 'blacklist' ? true : status === 'whitelist' ? false : app.blockDisruptiveNotifications,
          };
        });
        notify(
          `${target.name} moved to ${
            status === 'whitelist' ? 'Whitelist' : status === 'blacklist' ? 'Blacklist' : 'Standard'
          }.`
        );
        return { ...prev, apps: nextApps };
      });
    },
    [notify]
  );

  const handleAddApp = useCallback(
    (app: Omit<AppRule, 'id' | 'alertsSuppressedCount'>) => {
      const created: AppRule = {
        ...app,
        id: `app-${Date.now()}`,
        alertsSuppressedCount: 0,
      };
      setState((prev) => ({ ...prev, apps: [created, ...prev.apps] }));
      notify(`Added ${created.name} (${created.status === 'default' ? 'standard' : created.status}).`);
    },
    [notify]
  );

  const handleRemoveApp = useCallback(
    (appId: string) => {
      setState((prev) => {
        const target = prev.apps.find((a) => a.id === appId);
        if (target) notify(`Removed ${target.name} from managed apps.`);
        return { ...prev, apps: prev.apps.filter((a) => a.id !== appId) };
      });
    },
    [notify]
  );

  const handleToggleAppPopupBlock = useCallback((appId: string, block: boolean) => {
    setState((prev) => ({
      ...prev,
      apps: prev.apps.map((a) =>
        a.id === appId ? { ...a, blockFullScreenPopups: block } : a
      ),
    }));
  }, []);

  const handleToggleAppNotifBlock = useCallback((appId: string, block: boolean) => {
    setState((prev) => ({
      ...prev,
      apps: prev.apps.map((a) =>
        a.id === appId ? { ...a, blockDisruptiveNotifications: block } : a
      ),
    }));
  }, []);

  const handleIncrementAppSuppressed = useCallback((appId: string) => {
    setState((prev) => ({
      ...prev,
      apps: prev.apps.map((a) =>
        a.id === appId
          ? {
              ...a,
              alertsSuppressedCount: a.alertsSuppressedCount + 1,
              lastAlertAt: new Date().toISOString(),
            }
          : a
      ),
    }));
  }, []);

  const handleUpdateCallSms = useCallback((patch: Partial<CallSmsSettings>) => {
    setState((prev) => ({
      ...prev,
      callSms: { ...prev.callSms, ...patch },
    }));
  }, []);

  const handleUpdatePopups = useCallback((patch: Partial<PopupAlertSettings>) => {
    setState((prev) => ({
      ...prev,
      popups: { ...prev.popups, ...patch },
    }));
  }, []);

  const handleBlockAllFullScreenApps = useCallback(() => {
    setState((prev) => {
      const keepSafety = prev.popups.alwaysAllowCriticalSafetyAlerts;
      let changedCount = 0;

      const nextApps = prev.apps.map((app) => {
        const isCritical =
          app.packageId === 'com.os.cellbroadcast' || app.packageId === 'com.os.dialer';
        if (!app.usesFullScreenAlerts || (keepSafety && isCritical)) {
          return app;
        }
        if (
          app.status !== 'blacklist' ||
          !app.blockFullScreenPopups ||
          !app.blockDisruptiveNotifications
        ) {
          changedCount += 1;
        }
        return {
          ...app,
          status: 'blacklist' as AppListStatus,
          blockFullScreenPopups: true,
          blockDisruptiveNotifications: true,
        };
      });

      const logEvent: SecurityEvent = {
        id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        category: 'popup',
        source: 'Alert Shield Policy',
        detail: `Bulk-blocked ${changedCount} app${changedCount === 1 ? '' : 's'} with full-screen alerts`,
        reason: keepSafety
          ? 'All non-exempt system and user apps using full-screen alerts were blacklisted.'
          : 'All system and user apps using full-screen alerts were blacklisted.',
        action: 'blocked',
        originType: 'system',
      };

      notify(
        changedCount > 0
          ? `Blocked ${changedCount} app${changedCount === 1 ? '' : 's'} with full-screen alerts.`
          : 'All eligible full-screen alert apps are already blocked.'
      );

      return {
        ...prev,
        apps: nextApps,
        popups: { ...prev.popups, autoBlockFullScreenApps: true },
        events: changedCount > 0 ? [logEvent, ...prev.events].slice(0, 60) : prev.events,
      };
    });
  }, [notify]);

  const handleUpdateLaunchGate = useCallback((patch: Partial<LaunchGateSettings>) => {
    setState((prev) => ({
      ...prev,
      launchGate: { ...prev.launchGate, ...patch },
    }));
  }, []);

  const handleStartShieldAndRelease = useCallback(() => {
    setState((prev) => {
      const releasedCount = prev.launchGate.heldAppIds.length;
      const releaseEvent: SecurityEvent = {
        id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        category: 'launch-gate',
        source: 'Alert Shield',
        detail:
          releasedCount > 0
            ? `Shield started · released ${releasedCount} queued app${releasedCount === 1 ? '' : 's'}`
            : 'Shield started · launch gate cleared',
        reason: 'Alert Shield is now running; eligible apps are permitted to start.',
        action: 'allowed',
        originType: 'system',
      };
      notify(
        releasedCount > 0
          ? `Alert Shield started and released ${releasedCount} held app${releasedCount === 1 ? '' : 's'}.`
          : 'Alert Shield started.'
      );
      return {
        ...prev,
        masterEnabled: true,
        launchGate: {
          ...prev.launchGate,
          shieldStarted: true,
          heldAppIds: [],
        },
        events: [releaseEvent, ...prev.events].slice(0, 60),
      };
    });
  }, [notify]);

  const handleToggleProtocol = useCallback((protocolId: string, enabled: boolean) => {
    setState((prev) => ({
      ...prev,
      protocols: prev.protocols.map((p) =>
        p.id === protocolId ? { ...p, enabled } : p
      ),
    }));
  }, []);

  const handleEnableAllProtocols = useCallback(() => {
    setState((prev) => ({
      ...prev,
      protocols: prev.protocols.map((p) => ({ ...p, enabled: true })),
    }));
    notify('All security and privacy protocols enabled.');
  }, [notify]);

  const handleExportConfig = useCallback(() => {
    try {
      const payload = JSON.stringify(state, null, 2);
      const blob = new Blob([payload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `alert-shield-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
      notify('Alert Shield backup exported.');
    } catch {
      notify('Could not export configuration.');
    }
  }, [state, notify]);

  const handleResetDefaults = useCallback(() => {
    setState((prev) => ({ ...DEFAULT_STATE, theme: prev.theme }));
    notify('Default rules and starter lists restored.');
  }, [notify]);

  const handleNavigate = (view: ViewId) => {
    setActiveView(view);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const viewMeta = VIEW_TITLES[activeView];

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col">
      {/* Brand Wordmark */}
      <div className="flex h-16 items-center justify-between border-b border-[#E6EAF0] px-5 dark:border-[#1E2738]">
        <button
          type="button"
          onClick={() => handleNavigate('overview')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F172A] text-white dark:bg-[#1D4ED8]">
            <svg
              viewBox="0 0 24 24"
              className="h-4.5 w-4.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 3l7 3v5c0 5-3.4 8.6-7 10-3.6-1.4-7-5-7-10V6l7-3z" />
              <path d="m9.5 12 1.8 1.8 3.7-3.8" />
            </svg>
          </span>
          <span className="font-display text-base font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Alert Shield
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#475569] hover:bg-[#F1F5F9] lg:hidden dark:text-[#94A3B8] dark:hover:bg-[#1A2333] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Primary Nav */}
      <nav className="flex-1 space-y-1 p-3" aria-label="Primary">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#EBF2FF] text-[#1D4ED8] dark:bg-[#172540] dark:text-[#93C5FD]'
                  : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#161F30] dark:hover:text-[#F1F5F9]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Utilities */}
      <div className="space-y-1 border-t border-[#E6EAF0] p-3 dark:border-[#1E2738]">
        <button
          type="button"
          onClick={handleExportConfig}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#475569] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#161F30] dark:hover:text-[#F1F5F9] cursor-pointer"
        >
          <Download className="h-3.5 w-3.5 shrink-0" />
          Export Backup (JSON)
        </button>
        <button
          type="button"
          onClick={handleResetDefaults}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#475569] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:bg-[#161F30] dark:hover:text-[#F1F5F9] cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5 shrink-0" />
          Restore Defaults
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#0F172A] dark:bg-[#0B0F17] dark:text-[#E8EDF5]">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 border-r border-[#E2E6EC] bg-white lg:block dark:border-[#1E2738] dark:bg-[#0F1522]">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#0B0F17]/50 backdrop-blur-[1px] lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <aside className="h-full w-64 border-r border-[#E2E6EC] bg-white shadow-xl dark:border-[#1E2738] dark:bg-[#0F1522]">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="lg:pl-60 flex min-h-screen flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#E2E6EC] bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8 dark:border-[#1E2738] dark:bg-[#0F1522]/95">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E2E6EC] text-[#475569] hover:bg-[#F1F5F9] lg:hidden dark:border-[#263145] dark:text-[#CBD5E1] dark:hover:bg-[#1A2333] cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                <span className="hidden sm:inline font-normal text-[#64748B] dark:text-[#94A3B8]">
                  Alert Shield
                </span>
                <span className="hidden sm:inline font-normal text-[#CBD5E1] dark:text-[#334155]">
                  /
                </span>
                <span className="truncate">{viewMeta.crumb}</span>
              </div>
              <p className="hidden md:block text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                {viewMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                setState((prev) => ({
                  ...prev,
                  theme: prev.theme === 'light' ? 'dark' : 'light',
                }))
              }
              aria-label={state.theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E2E6EC] bg-white text-[#475569] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A] dark:border-[#263145] dark:bg-[#111826] dark:text-[#CBD5E1] dark:hover:bg-[#1A2333] dark:hover:text-white cursor-pointer"
            >
              {state.theme === 'light' ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setAppModalOpen(true)}
              className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg bg-[#1D4ED8] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap cursor-pointer sm:px-4 sm:text-sm"
            >
              <SlidersHorizontal className="h-4 w-4 shrink-0" />
              <span>Manage App Lists</span>
            </button>
          </div>
        </header>

        {/* Active View Viewport */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {activeView === 'overview' && (
            <OverviewView
              state={state}
              onToggleMaster={(masterEnabled) => {
                setState((prev) => ({ ...prev, masterEnabled }));
                notify(masterEnabled ? 'Alert Shield enabled.' : 'Alert Shield paused.');
              }}
              onToggleStrict={(strictMode) => {
                setState((prev) => ({ ...prev, strictMode }));
                notify(strictMode ? 'Strict Mode enabled.' : 'Balanced Mode active.');
              }}
              onToggleLaunchGate={(enabled) => {
                handleUpdateLaunchGate({ enabled });
                notify(
                  enabled
                    ? 'Startup Launch Gate enabled.'
                    : 'Startup Launch Gate disabled.'
                );
              }}
              onNavigate={handleNavigate}
              onOpenAppModal={() => setAppModalOpen(true)}
              onClearEvents={() => {
                setState((prev) => ({ ...prev, events: [] }));
                notify('Activity log cleared.');
              }}
            />
          )}

          {activeView === 'calls-sms' && (
            <CallsSmsView
              state={state}
              onUpdateSettings={handleUpdateCallSms}
              onAddEvent={addEvent}
              onNotify={notify}
            />
          )}

          {activeView === 'popups' && (
            <PopupsAlertsView
              state={state}
              onUpdatePopups={handleUpdatePopups}
              onToggleAppPopupBlock={handleToggleAppPopupBlock}
              onToggleAppNotifBlock={handleToggleAppNotifBlock}
              onBlockAllFullScreenApps={handleBlockAllFullScreenApps}
              onAddEvent={addEvent}
              onIncrementAppSuppressed={handleIncrementAppSuppressed}
              onOpenAppModal={() => setAppModalOpen(true)}
              onNotify={notify}
            />
          )}

          {activeView === 'privacy' && (
            <PrivacyPhishingView
              state={state}
              onToggleProtocol={handleToggleProtocol}
              onEnableAllProtocols={handleEnableAllProtocols}
              onAddEvent={addEvent}
              onNotify={notify}
            />
          )}

          {activeView === 'apps' && (
            <AppRulesView
              state={state}
              apps={state.apps}
              masterEnabled={state.masterEnabled}
              onSetAppStatus={handleSetAppStatus}
              onToggleAppPopupBlock={handleToggleAppPopupBlock}
              onToggleAppNotifBlock={handleToggleAppNotifBlock}
              onAddApp={handleAddApp}
              onRemoveApp={handleRemoveApp}
              onBlockAllFullScreenApps={handleBlockAllFullScreenApps}
              onUpdateGate={handleUpdateLaunchGate}
              onStartShieldAndRelease={handleStartShieldAndRelease}
              onAddEvent={addEvent}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Quick-Access Whitelist / Blacklist Modal */}
      <AppRulesModal
        open={appModalOpen}
        onClose={() => setAppModalOpen(false)}
        apps={state.apps}
        onSetAppStatus={handleSetAppStatus}
        onAddApp={handleAddApp}
        onBlockAllFullScreenApps={handleBlockAllFullScreenApps}
        onOpenFullView={() => handleNavigate('apps')}
      />

      {/* Non-blocking Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-lg border border-[#1E293B] bg-[#0F172A] px-4 py-2.5 text-xs font-medium text-white shadow-lg dark:border-[#334155] dark:bg-[#1E293B]"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
