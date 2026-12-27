import { useState } from 'react';
import { Ban, BellOff, Clock, EyeOff, SlidersHorizontal } from 'lucide-react';
import type {
  AlertShieldState,
  PopupAlertSettings,
  SecurityEvent,
  ThreatAction,
} from '../types/shield';
import { actionColorClass, actionLabel, evaluateAppAlert } from '../utils/detection';
import { ToggleSwitch } from './ToggleSwitch';

interface PopupsAlertsViewProps {
  state: AlertShieldState;
  onUpdatePopups: (patch: Partial<PopupAlertSettings>) => void;
  onToggleAppPopupBlock: (appId: string, block: boolean) => void;
  onToggleAppNotifBlock: (appId: string, block: boolean) => void;
  onBlockAllFullScreenApps: () => void;
  onAddEvent: (event: Omit<SecurityEvent, 'id' | 'timestamp'>) => void;
  onIncrementAppSuppressed: (appId: string) => void;
  onOpenAppModal: () => void;
  onNotify: (msg: string) => void;
}

type AlertKind = 'fullscreen-popup' | 'heads-up-banner' | 'promo-notification' | 'critical-safety';

export function PopupsAlertsView({
  state,
  onUpdatePopups,
  onToggleAppPopupBlock,
  onToggleAppNotifBlock,
  onBlockAllFullScreenApps,
  onAddEvent,
  onIncrementAppSuppressed,
  onOpenAppModal,
  onNotify,
}: PopupsAlertsViewProps) {
  const { popups, apps } = state;

  const [selectedAppId, setSelectedAppId] = useState(
    apps.find((a) => a.category === 'system' && a.status === 'blacklist')?.id || apps[0]?.id || ''
  );
  const [alertKind, setAlertKind] = useState<AlertKind>('fullscreen-popup');
  const [simResult, setSimResult] = useState<{
    appName: string;
    category: string;
    alertLabel: string;
    action: ThreatAction;
    reason: string;
  } | null>(null);

  const systemApps = apps.filter((a) => a.category === 'system');
  const userApps = apps.filter((a) => a.category === 'user');
  const fullScreenApps = apps.filter((a) => a.usesFullScreenAlerts);
  const eligibleUnblockedFullScreen = fullScreenApps.filter((a) => {
    const isCritical =
      a.packageId === 'com.os.cellbroadcast' || a.packageId === 'com.os.dialer';
    if (popups.alwaysAllowCriticalSafetyAlerts && isCritical) return false;
    return a.status !== 'blacklist';
  });

  const handleSimulate = (e: React.FormEvent) => {
    e.preventDefault();
    const app = apps.find((a) => a.id === selectedAppId);
    if (!app) return;
    const result = evaluateAppAlert(app, alertKind, state);
    const alertLabelMap: Record<AlertKind, string> = {
      'fullscreen-popup': 'Full-screen pop-up overlay',
      'heads-up-banner': 'Heads-up banner alert',
      'promo-notification': 'Promotional notification',
      'critical-safety': 'Critical safety broadcast',
    };

    setSimResult({
      appName: app.name,
      category: app.category,
      alertLabel: alertLabelMap[alertKind],
      action: result.action,
      reason: result.reason,
    });

    onAddEvent({
      category: alertKind === 'fullscreen-popup' ? 'popup' : 'notification',
      source: app.name,
      detail: `${alertLabelMap[alertKind]} tested`,
      reason: result.reason,
      action: result.action,
      originType: app.category,
    });
    if (result.action !== 'allowed') {
      onIncrementAppSuppressed(app.id);
    }
    onNotify(`${app.name} alert: ${actionLabel(result.action)}.`);
  };

  return (
    <div className="space-y-6">
      {/* One-Click Blocker for Apps Using Full-Screen Alerts */}
      <section className="flex flex-col gap-4 rounded-xl border border-[#E2E6EC] bg-white p-5 sm:flex-row sm:items-center sm:justify-between dark:border-[#1E2738] dark:bg-[#111826]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Block Apps With Full-Screen Alerts
            </h2>
            <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8] tabular-nums">
              · {fullScreenApps.length} detected
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
            {eligibleUnblockedFullScreen.length > 0
              ? `${eligibleUnblockedFullScreen.length} non-exempt app${eligibleUnblockedFullScreen.length === 1 ? '' : 's'} with full-screen alert capability ${eligibleUnblockedFullScreen.length === 1 ? 'is' : 'are'} not blacklisted yet.`
              : 'All non-exempt system and user apps using full-screen alerts are currently blacklisted.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onBlockAllFullScreenApps}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#B91C1C] px-4 text-xs font-medium text-white transition-colors hover:bg-[#991B1B] whitespace-nowrap cursor-pointer sm:text-sm"
        >
          <Ban className="h-4 w-4 shrink-0" />
          Block Full-Screen Apps
        </button>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Global Suppressor Rules */}
        <section className="rounded-xl border border-[#E2E6EC] bg-white lg:col-span-7 dark:border-[#1E2738] dark:bg-[#111826]">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E6EAF0] px-5 py-4 dark:border-[#1E2738]">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Full-Screen Pop-up &amp; Alert Blocking
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                Prevent both system apps and user apps from taking over your screen or sending disruptive alerts.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAppModal}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#D8DEE7] bg-white px-3 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC] dark:border-[#263145] dark:bg-[#0D131F] dark:text-[#F1F5F9] dark:hover:bg-[#1A2333] cursor-pointer whitespace-nowrap"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              App Lists
            </button>
          </div>

          <div className="divide-y divide-[#EAEEF4] dark:divide-[#1C2536]">
            {[
              {
                key: 'autoBlockFullScreenApps' as const,
                title: 'Auto-Block Apps With Full-Screen Alert Permission',
                desc: 'Automatically block any non-whitelisted system or user app that declares full-screen alert capability.',
              },
              {
                key: 'blockSystemFullScreenPopups' as const,
                title: 'Block System App Full-Screen Pop-ups',
                desc: 'Suppress carrier flash Class-0 prompts, setup nags, update takeovers, and telemetry modals from system packages.',
              },
              {
                key: 'blockUserFullScreenPopups' as const,
                title: 'Block User App Full-Screen Pop-ups',
                desc: 'Stop installed apps, games, and coupon tools from launching full-screen overlays or interstitial alerts.',
              },
              {
                key: 'suppressHeadsUpBanners' as const,
                title: 'Mute Disruptive Heads-Up Banners',
                desc: 'Route high-priority peeking banners silently into the notification shade instead of interrupting active apps.',
              },
              {
                key: 'suppressPromotionalChannels' as const,
                title: 'Block Promotional & Marketing Channels',
                desc: 'Automatically silence flash sales, upsell offers, and re-engagement reminder pushes.',
              },
              {
                key: 'suppressPersistentBackgroundNags' as const,
                title: 'Hide Persistent Background Notifications',
                desc: 'Collapse non-essential "running in background" or battery-nag cards.',
              },
              {
                key: 'alwaysAllowCriticalSafetyAlerts' as const,
                title: 'Keep Critical Safety Broadcasts Enabled',
                desc: 'Permit verified civil defense, amber, and severe weather warnings to bypass quiet hours.',
              },
            ].map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-4 px-5 py-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {item.desc}
                  </p>
                </div>
                <ToggleSwitch
                  checked={popups[item.key]}
                  disabled={!state.masterEnabled}
                  onChange={(val) => onUpdatePopups({ [item.key]: val })}
                  label={item.title}
                />
              </div>
            ))}
          </div>

          {/* Quiet Hours */}
          <div className="border-t border-[#E6EAF0] bg-[#FAFBFD] px-5 py-4 dark:border-[#1E2738] dark:bg-[#0D131F]">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 text-[#475569] dark:text-[#94A3B8]" />
                <div>
                  <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                    Quiet Hours Schedule
                  </p>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    Suppress all non-whitelisted alerts overnight.
                  </p>
                </div>
              </div>
              <ToggleSwitch
                checked={popups.quietHoursEnabled}
                disabled={!state.masterEnabled}
                onChange={(val) => onUpdatePopups({ quietHoursEnabled: val })}
                label="Enable Quiet Hours"
              />
            </div>

            {popups.quietHoursEnabled && (
              <div className="mt-3 flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 text-xs text-[#475569] dark:text-[#CBD5E1]">
                  Start
                  <input
                    type="time"
                    value={popups.quietHoursStart}
                    onChange={(e) => onUpdatePopups({ quietHoursStart: e.target.value })}
                    className="h-9 rounded-lg border border-[#D8DEE7] bg-white px-2.5 font-mono text-xs tabular-nums text-[#0F172A] dark:border-[#263145] dark:bg-[#111826] dark:text-[#F1F5F9]"
                  />
                </label>
                <label className="flex items-center gap-2 text-xs text-[#475569] dark:text-[#CBD5E1]">
                  End
                  <input
                    type="time"
                    value={popups.quietHoursEnd}
                    onChange={(e) => onUpdatePopups({ quietHoursEnd: e.target.value })}
                    className="h-9 rounded-lg border border-[#D8DEE7] bg-white px-2.5 font-mono text-xs tabular-nums text-[#0F172A] dark:border-[#263145] dark:bg-[#111826] dark:text-[#F1F5F9]"
                  />
                </label>
              </div>
            )}
          </div>
        </section>

        {/* Interactive Pop-up Guard Tester */}
        <section className="rounded-xl border border-[#E2E6EC] bg-white p-5 lg:col-span-5 dark:border-[#1E2738] dark:bg-[#111826] h-fit">
          <div className="flex items-center gap-2">
            <BellOff className="h-4 w-4 text-[#1D4ED8] dark:text-[#93C5FD]" />
            <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Test Pop-up &amp; Alert Guard
            </h3>
          </div>
          <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
            Simulate a full-screen overlay or disruptive alert from any system or user app without interrupting your screen.
          </p>

          <form onSubmit={handleSimulate} className="mt-4 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#475569] dark:text-[#CBD5E1]">
                Source app
              </label>
              <select
                value={selectedAppId}
                onChange={(e) => setSelectedAppId(e.target.value)}
                className="h-10 w-full rounded-lg border border-[#D8DEE7] bg-white px-3 text-sm text-[#0F172A] dark:border-[#263145] dark:bg-[#0D131F] dark:text-[#F1F5F9]"
              >
                <optgroup label="System Apps">
                  {systemApps.map((app) => (
                    <option key={app.id} value={app.id}>
                      {app.name} ({app.status})
                    </option>
                  ))}
                </optgroup>
                <optgroup label="User Apps">
                  {userApps.map((app) => (
                    <option key={app.id} value={app.id}>
                      {app.name} ({app.status})
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#475569] dark:text-[#CBD5E1]">
                Alert type
              </label>
              <select
                value={alertKind}
                onChange={(e) => setAlertKind(e.target.value as AlertKind)}
                className="h-10 w-full rounded-lg border border-[#D8DEE7] bg-white px-3 text-sm text-[#0F172A] dark:border-[#263145] dark:bg-[#0D131F] dark:text-[#F1F5F9]"
              >
                <option value="fullscreen-popup">Full-screen pop-up alert</option>
                <option value="heads-up-banner">Disruptive heads-up banner</option>
                <option value="promo-notification">Promotional push notification</option>
                <option value="critical-safety">Critical emergency safety alert</option>
              </select>
            </div>

            <button
              type="submit"
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 text-sm font-medium text-white transition-colors hover:bg-[#1E40AF] cursor-pointer"
            >
              <EyeOff className="h-4 w-4" />
              Test Interception
            </button>
          </form>

          {simResult && (
            <div className="mt-5 rounded-xl border border-[#DCE1E9] bg-[#F8FAFC] p-4 dark:border-[#242F42] dark:bg-[#0D131F]">
              <div className="flex items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
                <span className="capitalize">
                  {simResult.category} app · {simResult.appName}
                </span>
                <span className={`font-semibold ${actionColorClass(simResult.action)}`}>
                  {actionLabel(simResult.action)}
                </span>
              </div>
              <p className="mt-2 text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                {simResult.alertLabel}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
                {simResult.reason}
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Per-App Quick Controls */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {[
          { title: 'System Apps', subtitle: 'Built-in OS, carrier, and setup services', list: systemApps },
          { title: 'User Apps', subtitle: 'Installed third-party applications', list: userApps },
        ].map((group) => (
          <section
            key={group.title}
            className="rounded-xl border border-[#E2E6EC] bg-white dark:border-[#1E2738] dark:bg-[#111826]"
          >
            <div className="border-b border-[#E6EAF0] px-5 py-4 dark:border-[#1E2738]">
              <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                {group.title}
              </h3>
              <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                {group.subtitle}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#EAEEF4] bg-[#FAFBFD] text-[#64748B] dark:border-[#1C2536] dark:bg-[#0D131F] dark:text-[#94A3B8]">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">App</th>
                    <th className="px-3 py-2.5 font-medium text-center whitespace-nowrap">
                      Block Pop-ups
                    </th>
                    <th className="px-4 py-2.5 font-medium text-center whitespace-nowrap">
                      Mute Alerts
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAEEF4] dark:divide-[#1C2536]">
                  {group.list.map((app) => (
                    <tr key={app.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#151E2E]">
                      <td className="px-5 py-3">
                        <p className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                          {app.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#64748B] dark:text-[#94A3B8] capitalize">
                          {app.status === 'default' ? 'Standard' : app.status}
                          {app.usesFullScreenAlerts ? ' · Full-screen alerts' : ''} ·{' '}
                          <span className="tabular-nums">{app.alertsSuppressedCount}</span> muted
                        </p>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <ToggleSwitch
                          size="sm"
                          checked={app.blockFullScreenPopups || app.status === 'blacklist'}
                          disabled={!state.masterEnabled || app.status === 'blacklist'}
                          onChange={(val) => onToggleAppPopupBlock(app.id, val)}
                          label={`Block full-screen pop-ups for ${app.name}`}
                        />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <ToggleSwitch
                          size="sm"
                          checked={app.blockDisruptiveNotifications || app.status === 'blacklist'}
                          disabled={!state.masterEnabled || app.status === 'blacklist'}
                          onChange={(val) => onToggleAppNotifBlock(app.id, val)}
                          label={`Mute disruptive notifications for ${app.name}`}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
