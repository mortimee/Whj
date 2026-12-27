import { useMemo, useState } from 'react';
import { Ban, Minus, Plus, Search, ShieldCheck, Trash2 } from 'lucide-react';
import type {
  AlertShieldState,
  AppCategory,
  AppListStatus,
  AppRule,
  LaunchGateSettings,
  SecurityEvent,
} from '../types/shield';
import { LaunchGatePanel } from './LaunchGatePanel';
import { ToggleSwitch } from './ToggleSwitch';

interface AppRulesViewProps {
  state: AlertShieldState;
  apps: AppRule[];
  masterEnabled: boolean;
  onSetAppStatus: (appId: string, status: AppListStatus) => void;
  onToggleAppPopupBlock: (appId: string, block: boolean) => void;
  onToggleAppNotifBlock: (appId: string, block: boolean) => void;
  onAddApp: (app: Omit<AppRule, 'id' | 'alertsSuppressedCount'>) => void;
  onRemoveApp: (appId: string) => void;
  onBlockAllFullScreenApps: () => void;
  onUpdateGate: (patch: Partial<LaunchGateSettings>) => void;
  onStartShieldAndRelease: () => void;
  onAddEvent: (event: Omit<SecurityEvent, 'id' | 'timestamp'>) => void;
  onNotify: (msg: string) => void;
}

export function AppRulesView({
  state,
  apps,
  masterEnabled,
  onSetAppStatus,
  onToggleAppPopupBlock,
  onToggleAppNotifBlock,
  onAddApp,
  onRemoveApp,
  onBlockAllFullScreenApps,
  onUpdateGate,
  onStartShieldAndRelease,
  onAddEvent,
  onNotify,
}: AppRulesViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AppListStatus | 'fullscreen'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | AppCategory>('all');
  const [showAddForm, setShowAddForm] = useState(false);

  const [newName, setNewName] = useState('');
  const [newPkg, setNewPkg] = useState('');
  const [newCat, setNewCat] = useState<AppCategory>('user');
  const [newStatus, setNewStatus] = useState<AppListStatus>('blacklist');
  const [newFullScreen, setNewFullScreen] = useState(true);
  const [formError, setFormError] = useState('');

  const summary = useMemo(
    () => ({
      total: apps.length,
      whitelist: apps.filter((a) => a.status === 'whitelist').length,
      blacklist: apps.filter((a) => a.status === 'blacklist').length,
      standard: apps.filter((a) => a.status === 'default').length,
    }),
    [apps]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return apps.filter((a) => {
      if (statusFilter === 'fullscreen') {
        if (!a.usesFullScreenAlerts) return false;
      } else if (statusFilter !== 'all' && a.status !== statusFilter) {
        return false;
      }
      if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
      if (q && !a.name.toLowerCase().includes(q) && !a.packageId.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [apps, search, statusFilter, categoryFilter]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) {
      setFormError('Please provide an app name.');
      return;
    }
    const pkg =
      newPkg.trim() || `com.custom.${name.toLowerCase().replace(/[^a-z0-9]+/g, '')}`;
    onAddApp({
      name,
      packageId: pkg,
      category: newCat,
      status: newStatus,
      blockFullScreenPopups: newStatus !== 'whitelist' || newFullScreen,
      blockDisruptiveNotifications: newStatus === 'blacklist',
      usesFullScreenAlerts: newFullScreen,
      notes: 'Custom app policy rule.',
    });
    setNewName('');
    setNewPkg('');
    setNewCat('user');
    setNewStatus('blacklist');
    setNewFullScreen(true);
    setFormError('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Compact Stats Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E2E6EC] bg-white p-4 dark:border-[#1E2738] dark:bg-[#111826]">
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Total apps managed</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            {summary.total}
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E6EC] bg-white p-4 dark:border-[#1E2738] dark:bg-[#111826]">
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Whitelisted (trusted)</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#15803D] dark:text-[#86EFAC]">
            {summary.whitelist}
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E6EC] bg-white p-4 dark:border-[#1E2738] dark:bg-[#111826]">
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Blacklisted (blocked)</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#B91C1C] dark:text-[#FCA5A5]">
            {summary.blacklist}
          </p>
        </div>
        <div className="rounded-xl border border-[#E2E6EC] bg-white p-4 dark:border-[#1E2738] dark:bg-[#111826]">
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Standard rules</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#0F172A] dark:text-[#F8FAFC]">
            {summary.standard}
          </p>
        </div>
      </div>

      {/* Startup Launch Gate */}
      <LaunchGatePanel
        state={state}
        onUpdateGate={onUpdateGate}
        onStartShieldAndRelease={onStartShieldAndRelease}
        onAddEvent={onAddEvent}
        onNotify={onNotify}
      />

      {/* Main Directory Card */}
      <section className="overflow-hidden rounded-xl border border-[#E2E6EC] bg-white dark:border-[#1E2738] dark:bg-[#111826]">
        <div className="flex flex-col gap-4 border-b border-[#E6EAF0] px-5 py-4 dark:border-[#1E2738]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Individual App Whitelist &amp; Blacklist
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                Assign trust levels and fine-tune full-screen pop-up or notification restrictions for every app.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onBlockAllFullScreenApps}
                className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#B91C1C] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#991B1B] whitespace-nowrap cursor-pointer"
              >
                <Ban className="h-3.5 w-3.5" />
                Block Full-Screen Apps
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm((prev) => !prev)}
                className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 text-xs font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                {showAddForm ? 'Close Form' : 'Add App'}
              </button>
            </div>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleCreate}
              className="grid grid-cols-1 gap-3 rounded-lg border border-[#DCE1E9] bg-[#FAFBFD] p-4 sm:grid-cols-12 dark:border-[#242F42] dark:bg-[#0D131F]"
            >
              <div className="sm:col-span-4">
                <label className="mb-1 block text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                  App name
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => {
                    setNewName(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="e.g. Coupon Finder"
                  className="h-9 w-full rounded-lg border border-[#D8DEE7] bg-white px-3 text-sm text-[#0F172A] dark:border-[#263145] dark:bg-[#111826] dark:text-[#F1F5F9]"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="mb-1 block text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                  Package ID
                </label>
                <input
                  type="text"
                  value={newPkg}
                  onChange={(e) => setNewPkg(e.target.value)}
                  placeholder="com.example.app"
                  className="h-9 w-full rounded-lg border border-[#D8DEE7] bg-white px-3 font-mono text-xs text-[#0F172A] dark:border-[#263145] dark:bg-[#111826] dark:text-[#F1F5F9]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                  Category
                </label>
                <select
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value as AppCategory)}
                  className="h-9 w-full rounded-lg border border-[#D8DEE7] bg-white px-2.5 text-sm text-[#0F172A] dark:border-[#263145] dark:bg-[#111826] dark:text-[#F1F5F9]"
                >
                  <option value="user">User app</option>
                  <option value="system">System app</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                  Initial list
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as AppListStatus)}
                  className="h-9 w-full rounded-lg border border-[#D8DEE7] bg-white px-2.5 text-sm text-[#0F172A] dark:border-[#263145] dark:bg-[#111826] dark:text-[#F1F5F9]"
                >
                  <option value="blacklist">Blacklist</option>
                  <option value="whitelist">Whitelist</option>
                  <option value="default">Standard</option>
                </select>
              </div>
              <div className="sm:col-span-12 flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs text-[#475569] dark:text-[#CBD5E1] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newFullScreen}
                    onChange={(e) => setNewFullScreen(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#B91C1C]"
                  />
                  App sends full-screen alerts or overlays
                </label>
                <button
                  type="submit"
                  className="h-9 rounded-lg bg-[#0F172A] px-4 text-xs font-medium text-white hover:bg-[#1E293B] dark:bg-[#1D4ED8] dark:hover:bg-[#1E40AF] cursor-pointer"
                >
                  Add to List
                </button>
              </div>
              {formError && (
                <p className="sm:col-span-12 text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                  {formError}
                </p>
              )}
            </form>
          )}

          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search apps or package IDs..."
                className="h-9 w-full rounded-lg border border-[#D8DEE7] bg-white pl-9 pr-3 text-sm text-[#0F172A] dark:border-[#263145] dark:bg-[#0D131F] dark:text-[#F1F5F9]"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 rounded-lg bg-[#EEF2F7] p-1 dark:bg-[#1A2333]">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'fullscreen', label: 'Full-Screen Alerts' },
                    { id: 'whitelist', label: 'Whitelisted' },
                    { id: 'blacklist', label: 'Blacklisted' },
                    { id: 'default', label: 'Standard' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      statusFilter === tab.id
                        ? 'bg-white text-[#0F172A] shadow-xs dark:bg-[#0F1623] dark:text-white'
                        : 'text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="inline-flex items-center gap-1 rounded-lg bg-[#EEF2F7] p-1 dark:bg-[#1A2333]">
                {(
                  [
                    { id: 'all', label: 'All Types' },
                    { id: 'system', label: 'System' },
                    { id: 'user', label: 'User' },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      categoryFilter === cat.id
                        ? 'bg-white text-[#0F172A] shadow-xs dark:bg-[#0F1623] dark:text-white'
                        : 'text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#EAEEF4] bg-[#FAFBFD] text-[#64748B] dark:border-[#1C2536] dark:bg-[#0D131F] dark:text-[#94A3B8]">
              <tr>
                <th className="px-5 py-3 font-medium">Application</th>
                <th className="px-4 py-3 font-medium whitespace-nowrap">List Assignment</th>
                <th className="px-3 py-3 font-medium text-center whitespace-nowrap">
                  Block Pop-ups
                </th>
                <th className="px-3 py-3 font-medium text-center whitespace-nowrap">
                  Mute Alerts
                </th>
                <th className="px-4 py-3 font-medium text-right whitespace-nowrap">
                  Suppressed
                </th>
                <th className="px-4 py-3 font-medium text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAEEF4] dark:divide-[#1C2536]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center">
                    <p className="text-sm font-medium text-[#0F172A] dark:text-[#E2E8F0]">
                      No matching apps
                    </p>
                    <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Try clearing filters or click Add App to register a new package.
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((app) => (
                  <tr
                    key={app.id}
                    className="transition-colors hover:bg-[#F8FAFC] dark:hover:bg-[#151E2E]"
                  >
                    <td className="px-5 py-3.5">
                      <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        {app.name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        <span className="capitalize">{app.category} app</span>
                        {app.usesFullScreenAlerts ? ' · Full-screen alerts' : ''} ·{' '}
                        <span className="font-mono">{app.packageId}</span>
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <div
                        className="inline-flex items-center rounded-lg border border-[#E2E6EC] bg-[#F4F6FA] p-0.5 dark:border-[#242F42] dark:bg-[#0B101A]"
                        role="group"
                        aria-label={`List status for ${app.name}`}
                      >
                        <button
                          type="button"
                          onClick={() => onSetAppStatus(app.id, 'whitelist')}
                          className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            app.status === 'whitelist'
                              ? 'bg-[#15803D] text-white'
                              : 'text-[#475569] hover:text-[#15803D] dark:text-[#94A3B8] dark:hover:text-[#86EFAC]'
                          }`}
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Whitelist
                        </button>
                        <button
                          type="button"
                          onClick={() => onSetAppStatus(app.id, 'default')}
                          className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            app.status === 'default'
                              ? 'bg-white text-[#0F172A] shadow-xs dark:bg-[#1E293B] dark:text-white'
                              : 'text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white'
                          }`}
                        >
                          <Minus className="h-3.5 w-3.5" />
                          Standard
                        </button>
                        <button
                          type="button"
                          onClick={() => onSetAppStatus(app.id, 'blacklist')}
                          className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            app.status === 'blacklist'
                              ? 'bg-[#B91C1C] text-white'
                              : 'text-[#475569] hover:text-[#B91C1C] dark:text-[#94A3B8] dark:hover:text-[#FCA5A5]'
                          }`}
                        >
                          <Ban className="h-3.5 w-3.5" />
                          Blacklist
                        </button>
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-center">
                      <ToggleSwitch
                        size="sm"
                        checked={app.blockFullScreenPopups || app.status === 'blacklist'}
                        disabled={!masterEnabled || app.status === 'blacklist'}
                        onChange={(val) => onToggleAppPopupBlock(app.id, val)}
                        label={`Block pop-ups for ${app.name}`}
                      />
                    </td>
                    <td className="px-3 py-3.5 text-center">
                      <ToggleSwitch
                        size="sm"
                        checked={app.blockDisruptiveNotifications || app.status === 'blacklist'}
                        disabled={!masterEnabled || app.status === 'blacklist'}
                        onChange={(val) => onToggleAppNotifBlock(app.id, val)}
                        label={`Mute alerts for ${app.name}`}
                      />
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#0F172A] dark:text-[#E2E8F0]">
                      {app.alertsSuppressedCount}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => onRemoveApp(app.id)}
                        aria-label={`Remove ${app.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#64748B] transition-colors hover:bg-[#FEF2F2] hover:text-[#B91C1C] dark:hover:bg-[#3A1B1E] dark:hover:text-[#FCA5A5] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
