import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BellOff,
  Lock,
  PhoneOff,
  Shield,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import type { AlertShieldState, ThreatCategory, ViewId } from '../types/shield';
import { actionColorClass, actionLabel, formatRelativeTime } from '../utils/detection';
import { ToggleSwitch } from './ToggleSwitch';

interface OverviewViewProps {
  state: AlertShieldState;
  onToggleMaster: (enabled: boolean) => void;
  onToggleStrict: (enabled: boolean) => void;
  onToggleLaunchGate: (enabled: boolean) => void;
  onNavigate: (view: ViewId) => void;
  onOpenAppModal: () => void;
  onClearEvents: () => void;
}

const BANNER_IMAGE = '/src/assets/images/shield_console_banner_1798383520145.jpg';

export function OverviewView({
  state,
  onToggleMaster,
  onToggleStrict,
  onToggleLaunchGate,
  onNavigate,
  onOpenAppModal,
  onClearEvents,
}: OverviewViewProps) {
  const [eventFilter, setEventFilter] = useState<'all' | ThreatCategory>('all');
  const [imgFailed, setImgFailed] = useState(false);

  const metrics = useMemo(() => {
    const callsBlocked = state.events.filter(
      (e) => e.category === 'call' && e.action !== 'allowed'
    ).length;
    const smsPhishingBlocked = state.events.filter(
      (e) => (e.category === 'sms' || e.category === 'phishing') && e.action !== 'allowed'
    ).length;
    const popupsSuppressed = state.events.filter(
      (e) => (e.category === 'popup' || e.category === 'notification') && e.action !== 'allowed'
    ).length;
    const activeProtocols = state.protocols.filter((p) => p.enabled).length;
    const whitelistedApps = state.apps.filter((a) => a.status === 'whitelist').length;
    const blacklistedApps = state.apps.filter((a) => a.status === 'blacklist').length;
    return {
      callsBlocked,
      smsPhishingBlocked,
      popupsSuppressed,
      activeProtocols,
      totalProtocols: state.protocols.length,
      whitelistedApps,
      blacklistedApps,
    };
  }, [state]);

  const filteredEvents = useMemo(() => {
    if (eventFilter === 'all') return state.events;
    return state.events.filter((e) => e.category === eventFilter);
  }, [state.events, eventFilter]);

  return (
    <div className="space-y-6">
      {/* Hero Protection Control Banner */}
      <section className="relative overflow-hidden rounded-xl border border-[#1E293B] bg-[#0F172A] text-white">
        {!imgFailed && (
          <img
            src={BANNER_IMAGE}
            alt="Layered smoked-glass geometric shield plates"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 h-full w-full object-cover object-center opacity-55"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B1120]/95 via-[#0B1120]/82 to-[#0B1120]/45"
        />

        <div className="relative z-10 flex flex-col gap-6 p-6 md:flex-row md:items-center md:justify-between md:p-8">
          <div className="max-w-xl space-y-3">
            <p className="text-xs font-medium text-[#93C5FD]">
              {state.masterEnabled
                ? state.strictMode
                  ? 'Protection Active · Strict Mode'
                  : 'Protection Active · Balanced Mode'
                : 'Protection Paused'}
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
              Instant defense against spam calls, disruptive pop-ups, and phishing.
            </h1>
            <p className="text-sm leading-relaxed text-[#CBD5E1]">
              Screen unsolicited callers and links in real time, silence full-screen alerts from both system and user apps, and decide which individual apps are trusted or blocked.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onOpenAppModal}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 text-sm font-medium text-white transition-colors hover:bg-[#2563EB] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Manage App Lists
              </button>
              <button
                type="button"
                onClick={() => onNavigate('privacy')}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-4 text-sm font-medium text-white backdrop-blur-xs transition-colors hover:bg-white/18 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Scan Suspicious Link
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-white/15 bg-[#0F172A]/75 p-5 backdrop-blur-sm md:w-72 shrink-0">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-white">Master Shield</p>
                <p className="text-xs text-[#94A3B8]">
                  {state.masterEnabled ? 'All active filters enforcing' : 'All filters bypassed'}
                </p>
              </div>
              <ToggleSwitch
                checked={state.masterEnabled}
                onChange={onToggleMaster}
                label="Toggle master Alert Shield protection"
              />
            </div>
            <div className="h-px bg-white/10" />
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-white">Strict Mode</p>
                <p className="text-xs text-[#94A3B8]">Block unknown callers &amp; risky links</p>
              </div>
              <ToggleSwitch
                checked={state.strictMode}
                disabled={!state.masterEnabled}
                onChange={onToggleStrict}
                label="Toggle Strict Mode"
                size="sm"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 4 Computed KPI Metrics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#E2E6EC] bg-white p-5 dark:border-[#1E2738] dark:bg-[#111826]">
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">Calls blocked</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            {metrics.callsBlocked}
          </p>
          <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
            {state.callSms.blockedNumbers.length} numbers blacklisted
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E6EC] bg-white p-5 dark:border-[#1E2738] dark:bg-[#111826]">
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            Spam SMS &amp; phishing
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            {metrics.smsPhishingBlocked}
          </p>
          <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
            {state.callSms.spamKeywords.length} active keyword rules
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E6EC] bg-white p-5 dark:border-[#1E2738] dark:bg-[#111826]">
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            Pop-ups &amp; alerts muted
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            {metrics.popupsSuppressed}
          </p>
          <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
            {metrics.blacklistedApps} apps blacklisted · {metrics.whitelistedApps} trusted
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E6EC] bg-white p-5 dark:border-[#1E2738] dark:bg-[#111826]">
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            Security protocols
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            {metrics.activeProtocols}/{metrics.totalProtocols}
          </p>
          <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
            {state.masterEnabled ? 'Hardened privacy rules on' : 'Paused by master switch'}
          </p>
        </div>
      </section>

      {/* Startup Launch Gate Bar */}
      <section className="flex flex-col gap-4 rounded-xl border border-[#E2E6EC] bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#1E2738] dark:bg-[#111826]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <h2 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Startup Launch Gate
            </h2>
            <span
              className={`text-xs font-semibold ${
                state.launchGate.enabled && state.masterEnabled
                  ? state.launchGate.shieldStarted
                    ? 'text-[#15803D] dark:text-[#86EFAC]'
                    : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                  : 'text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              ·{' '}
              {!state.launchGate.enabled || !state.masterEnabled
                ? 'Disabled'
                : state.launchGate.shieldStarted
                  ? 'Active (Shield Running)'
                  : `Holding Apps (${state.launchGate.heldAppIds.length} queued)`}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
            Blocks apps from starting until Alert Shield initializes first. Device-wide enforcement requires Android Device Owner / MDM provisioning.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('apps')}
            className="text-xs font-medium text-[#1D4ED8] hover:underline dark:text-[#93C5FD] whitespace-nowrap cursor-pointer"
          >
            Configure &amp; Test
          </button>
          <ToggleSwitch
            checked={state.launchGate.enabled}
            disabled={!state.masterEnabled}
            onChange={onToggleLaunchGate}
            label="Force apps to wait for Alert Shield to start"
          />
        </div>
      </section>

      {/* Main Split: Modules & Recent Events */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Protection Layers */}
        <section className="rounded-xl border border-[#E2E6EC] bg-white lg:col-span-5 dark:border-[#1E2738] dark:bg-[#111826]">
          <div className="border-b border-[#E6EAF0] px-5 py-4 dark:border-[#1E2738]">
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Protection Modules
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
              Select any layer to adjust rules or run an instant test.
            </p>
          </div>
          <div className="divide-y divide-[#EAEEF4] dark:divide-[#1C2536]">
            {[
              {
                view: 'calls-sms' as ViewId,
                icon: PhoneOff,
                title: 'Call & SMS Spam Shield',
                summary: `${state.callSms.instantSpamCallBlock ? 'Auto-blocking calls' : 'Call block off'} · ${state.callSms.quarantinePhishingLinksInSms ? 'SMS link quarantine on' : 'Link quarantine off'}`,
                status: state.masterEnabled && state.callSms.instantSpamCallBlock ? 'Active' : 'Review',
              },
              {
                view: 'popups' as ViewId,
                icon: BellOff,
                title: 'Pop-up & Alert Suppressor',
                summary: `${state.popups.blockSystemFullScreenPopups ? 'System overlays blocked' : 'System overlays open'} · ${state.popups.blockUserFullScreenPopups ? 'User overlays blocked' : 'User overlays open'}`,
                status:
                  state.masterEnabled &&
                  state.popups.blockSystemFullScreenPopups &&
                  state.popups.blockUserFullScreenPopups
                    ? 'Active'
                    : 'Partial',
              },
              {
                view: 'privacy' as ViewId,
                icon: Lock,
                title: 'Privacy & Anti-Phishing',
                summary: `${metrics.activeProtocols} of ${metrics.totalProtocols} security protocols enforced locally`,
                status: state.masterEnabled && metrics.activeProtocols >= 6 ? 'Hardened' : 'Review',
              },
              {
                view: 'apps' as ViewId,
                icon: Shield,
                title: 'App Whitelist & Blacklist',
                summary: `${metrics.whitelistedApps} whitelisted · ${metrics.blacklistedApps} blacklisted apps`,
                status: `${state.apps.length} apps`,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => onNavigate(item.view)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[#F8FAFC] dark:hover:bg-[#151E2E] cursor-pointer"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E2E6EC] bg-[#F8FAFC] text-[#1E293B] dark:border-[#263145] dark:bg-[#0D131F] dark:text-[#CBD5E1]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {item.summary}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 text-xs font-medium text-[#475569] dark:text-[#94A3B8] whitespace-nowrap">
                    <span>{item.status}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </button>
              );
            })}
          </div>
          <div className="border-t border-[#E6EAF0] bg-[#FAFBFD] px-5 py-3 text-xs text-[#64748B] dark:border-[#1E2738] dark:bg-[#0D131F] dark:text-[#94A3B8]">
            Rules and event history are stored privately in this browser. OS-level call interception and overlay blocking apply when paired with a native mobile permission bridge.
          </div>
        </section>

        {/* Recent Intercepted Events */}
        <section className="flex flex-col rounded-xl border border-[#E2E6EC] bg-white lg:col-span-7 dark:border-[#1E2738] dark:bg-[#111826]">
          <div className="flex flex-col gap-3 border-b border-[#E6EAF0] px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#1E2738]">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Recent Activity Log
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                Intercepted calls, messages, pop-ups, and phishing attempts.
              </p>
            </div>
            {state.events.length > 0 && (
              <button
                type="button"
                onClick={onClearEvents}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#E2E6EC] px-3 text-xs font-medium text-[#475569] transition-colors hover:bg-[#FEF2F2] hover:border-[#FECACA] hover:text-[#B91C1C] dark:border-[#263145] dark:text-[#94A3B8] dark:hover:bg-[#3A1B1E] dark:hover:text-[#FCA5A5] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear Log
              </button>
            )}
          </div>

          <div className="border-b border-[#EAEEF4] px-5 py-2.5 overflow-x-auto dark:border-[#1C2536]">
            <div className="inline-flex items-center gap-1 rounded-lg bg-[#EEF2F7] p-1 dark:bg-[#1A2333]">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'call', label: 'Calls' },
                  { id: 'sms', label: 'SMS' },
                  { id: 'popup', label: 'Pop-ups' },
                  { id: 'phishing', label: 'Phishing' },
                  { id: 'notification', label: 'Alerts' },
                  { id: 'launch-gate', label: 'Launch Gate' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setEventFilter(tab.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    eventFilter === tab.id
                      ? 'bg-white text-[#0F172A] shadow-xs dark:bg-[#0F1623] dark:text-white'
                      : 'text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[380px] divide-y divide-[#EAEEF4] dark:divide-[#1C2536]">
            {filteredEvents.length === 0 ? (
              <div className="px-5 py-12 text-center">
                <p className="text-sm font-medium text-[#0F172A] dark:text-[#E2E8F0]">
                  No intercepted events in this category
                </p>
                <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Run a test in Calls &amp; SMS, Pop-ups &amp; Alerts, or Privacy &amp; Phishing to verify your rules.
                </p>
              </div>
            ) : (
              filteredEvents.map((event) => (
                <div
                  key={event.id}
                  className="flex flex-col gap-1.5 px-5 py-3.5 transition-colors hover:bg-[#F8FAFC] sm:flex-row sm:items-start sm:justify-between dark:hover:bg-[#151E2E]"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        {event.source}
                      </span>
                      <span className={`text-xs font-semibold ${actionColorClass(event.action)}`}>
                        {actionLabel(event.action)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#475569] dark:text-[#CBD5E1]">
                      {event.detail}
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {event.reason}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5 text-[11px] font-mono tabular-nums text-[#64748B] dark:text-[#94A3B8] sm:flex-col sm:items-end sm:gap-0.5">
                    <span>{formatRelativeTime(event.timestamp)}</span>
                    <span className="font-sans capitalize text-[#94A3B8]">
                      {event.originType ? `${event.originType} · ` : ''}
                      {event.category}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
