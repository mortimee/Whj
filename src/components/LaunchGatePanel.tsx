import { useState } from 'react';
import { LockKeyhole, Play, ShieldAlert, Square } from 'lucide-react';
import type { AlertShieldState, LaunchGateSettings, SecurityEvent, ThreatAction } from '../types/shield';
import { actionColorClass, actionLabel, evaluateAppLaunch } from '../utils/detection';
import { ToggleSwitch } from './ToggleSwitch';

interface LaunchGatePanelProps {
  state: AlertShieldState;
  onUpdateGate: (patch: Partial<LaunchGateSettings>) => void;
  onStartShieldAndRelease: () => void;
  onAddEvent: (event: Omit<SecurityEvent, 'id' | 'timestamp'>) => void;
  onNotify: (msg: string) => void;
}

export function LaunchGatePanel({
  state,
  onUpdateGate,
  onStartShieldAndRelease,
  onAddEvent,
  onNotify,
}: LaunchGatePanelProps) {
  const gate = state.launchGate;
  const [selectedAppId, setSelectedAppId] = useState(
    state.apps.find((a) => a.category === 'user' && a.status === 'default')?.id ||
      state.apps[0]?.id ||
      ''
  );
  const [testResult, setTestResult] = useState<{
    appName: string;
    action: ThreatAction;
    held: boolean;
    reason: string;
  } | null>(null);

  const systemApps = state.apps.filter((a) => a.category === 'system');
  const userApps = state.apps.filter((a) => a.category === 'user');
  const heldApps = state.apps.filter((a) => gate.heldAppIds.includes(a.id));

  const handleTestLaunch = (e: React.FormEvent) => {
    e.preventDefault();
    const app = state.apps.find((a) => a.id === selectedAppId);
    if (!app) return;

    const result = evaluateAppLaunch(app, state);
    setTestResult({
      appName: app.name,
      action: result.action,
      held: result.held,
      reason: result.reason,
    });

    if (result.held && !gate.heldAppIds.includes(app.id)) {
      onUpdateGate({ heldAppIds: [...gate.heldAppIds, app.id] });
    }

    onAddEvent({
      category: 'launch-gate',
      source: app.name,
      detail: gate.shieldStarted
        ? 'App launch checked (Alert Shield running)'
        : 'App launch attempted before Alert Shield started',
      reason: result.reason,
      action: result.action,
      originType: app.category,
    });

    onNotify(`${app.name} launch: ${actionLabel(result.action)}.`);
  };

  return (
    <section className="overflow-hidden rounded-xl border border-[#E2E6EC] bg-white dark:border-[#1E2738] dark:bg-[#111826]">
      <div className="flex flex-col gap-3 border-b border-[#E6EAF0] px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#1E2738]">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E2E6EC] bg-[#F8FAFC] text-[#1D4ED8] dark:border-[#263145] dark:bg-[#0D131F] dark:text-[#93C5FD]">
            <LockKeyhole className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Startup Launch Gate
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
              Require Alert Shield to initialize before other apps are allowed to start.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {gate.shieldStarted ? (
            <button
              type="button"
              onClick={() => {
                onUpdateGate({ shieldStarted: false });
                onNotify('Simulated state: Alert Shield stopped. Launch Gate is now holding apps.');
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E2E6EC] bg-white px-3 text-xs font-medium text-[#475569] transition-colors hover:bg-[#FEF2F2] hover:border-[#FECACA] hover:text-[#B91C1C] dark:border-[#263145] dark:bg-[#0D131F] dark:text-[#CBD5E1] dark:hover:bg-[#3A1B1E] dark:hover:text-[#FCA5A5] cursor-pointer whitespace-nowrap"
            >
              <Square className="h-3 w-3" />
              Simulate Stopped
            </button>
          ) : (
            <button
              type="button"
              onClick={onStartShieldAndRelease}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#15803D] px-3 text-xs font-medium text-white transition-colors hover:bg-[#166534] cursor-pointer whitespace-nowrap"
            >
              <Play className="h-3 w-3" />
              Start Shield &amp; Release ({heldApps.length})
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 divide-y divide-[#EAEEF4] lg:grid-cols-12 lg:divide-x lg:divide-y-0 dark:divide-[#1C2536]">
        {/* Policy Switches */}
        <div className="divide-y divide-[#EAEEF4] lg:col-span-7 dark:divide-[#1C2536]">
          <div className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                Block apps until Alert Shield starts
              </p>
              <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                Prevent app startups whenever Alert Shield is not running.
              </p>
            </div>
            <ToggleSwitch
              checked={gate.enabled}
              disabled={!state.masterEnabled}
              onChange={(enabled) => onUpdateGate({ enabled })}
              label="Block apps until Alert Shield starts"
            />
          </div>

          <div className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                Auto-start Alert Shield on device boot
              </p>
              <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                Priority boot policy so protection initializes ahead of regular apps.
              </p>
            </div>
            <ToggleSwitch
              checked={gate.autoStartOnBoot}
              disabled={!state.masterEnabled || !gate.enabled}
              onChange={(autoStartOnBoot) => onUpdateGate({ autoStartOnBoot })}
              label="Auto-start Alert Shield on device boot"
            />
          </div>

          <div className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                Include non-critical system apps
              </p>
              <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                Also hold carrier, diagnostics, and setup services until shield initializes.
              </p>
            </div>
            <ToggleSwitch
              checked={gate.includeSystemApps}
              disabled={!state.masterEnabled || !gate.enabled}
              onChange={(includeSystemApps) => onUpdateGate({ includeSystemApps })}
              label="Include non-critical system apps"
            />
          </div>

          <div className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                Exempt emergency &amp; dialer apps
              </p>
              <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                Keep Emergency Alerts and Phone reachable even if Alert Shield has not started.
              </p>
            </div>
            <ToggleSwitch
              checked={gate.exemptEmergencyApps}
              disabled={!state.masterEnabled || !gate.enabled}
              onChange={(exemptEmergencyApps) => onUpdateGate({ exemptEmergencyApps })}
              label="Exempt emergency and dialer apps"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-[#FAFBFD] dark:bg-[#0D131F]">
            <span className="text-xs font-medium text-[#475569] dark:text-[#CBD5E1]">
              When blocked before startup:
            </span>
            <div className="inline-flex items-center gap-1 rounded-lg bg-[#E9EEF5] p-1 dark:bg-[#1A2333]">
              {(
                [
                  { id: 'hold', label: 'Hold in queue' },
                  { id: 'block', label: 'Hard block' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateGate({ mode: opt.id })}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    gate.mode === opt.id
                      ? 'bg-white text-[#0F172A] shadow-xs dark:bg-[#0F1623] dark:text-white'
                      : 'text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Launch Gate Tester & Held Queue */}
        <div className="flex flex-col gap-4 p-5 lg:col-span-5">
          <div>
            <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
              Shield runtime state
            </p>
            <p
              className={`mt-1 text-sm font-semibold ${
                gate.shieldStarted
                  ? 'text-[#15803D] dark:text-[#86EFAC]'
                  : 'text-[#B91C1C] dark:text-[#FCA5A5]'
              }`}
            >
              {gate.shieldStarted
                ? 'Running · Apps cleared to start'
                : 'Not started · Non-exempt apps gated'}
            </p>
          </div>

          <form onSubmit={handleTestLaunch} className="space-y-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#475569] dark:text-[#CBD5E1]">
                Test launching an app
              </label>
              <select
                value={selectedAppId}
                onChange={(e) => setSelectedAppId(e.target.value)}
                className="h-9 w-full rounded-lg border border-[#D8DEE7] bg-white px-3 text-xs text-[#0F172A] dark:border-[#263145] dark:bg-[#0D131F] dark:text-[#F1F5F9]"
              >
                <optgroup label="User Apps">
                  {userApps.map((app) => (
                    <option key={app.id} value={app.id}>
                      {app.name} ({app.status === 'default' ? 'standard' : app.status})
                    </option>
                  ))}
                </optgroup>
                <optgroup label="System Apps">
                  {systemApps.map((app) => (
                    <option key={app.id} value={app.id}>
                      {app.name} ({app.status === 'default' ? 'standard' : app.status})
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
            <button
              type="submit"
              className="h-9 w-full rounded-lg bg-[#1D4ED8] px-4 text-xs font-medium text-white transition-colors hover:bg-[#1E40AF] cursor-pointer"
            >
              Test App Launch
            </button>
          </form>

          {testResult && (
            <div className="rounded-lg border border-[#DCE1E9] bg-[#F8FAFC] p-3 dark:border-[#242F42] dark:bg-[#0D131F]">
              <p className={`text-xs font-semibold ${actionColorClass(testResult.action)}`}>
                {actionLabel(testResult.action)} · {testResult.appName}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                {testResult.reason}
              </p>
            </div>
          )}

          {heldApps.length > 0 && (
            <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 dark:border-[#5B262B] dark:bg-[#2A1416]">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Waiting queue ({heldApps.length})
                </span>
                <button
                  type="button"
                  onClick={onStartShieldAndRelease}
                  className="text-[11px] font-medium text-[#1D4ED8] hover:underline dark:text-[#93C5FD] cursor-pointer"
                >
                  Start &amp; release
                </button>
              </div>
              <p className="mt-1 text-xs text-[#7F1D1D] dark:text-[#FECACA]">
                {heldApps.map((a) => a.name).join(' · ')}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-[#E6EAF0] bg-[#FAFBFD] px-5 py-3 text-xs text-[#64748B] dark:border-[#1E2738] dark:bg-[#0D131F] dark:text-[#94A3B8]">
        Web browsers and standard user-installed Android/iOS apps cannot force-stop other OS apps before boot; enforcing this gate device-wide requires Android Device Owner (MDM) provisioning, a kiosk launcher, or custom firmware.
      </div>
    </section>
  );
}
