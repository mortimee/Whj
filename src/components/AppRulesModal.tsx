import { useMemo, useState } from 'react';
import { Plus, Search, ShieldCheck, Ban, Minus, X } from 'lucide-react';
import type { AppCategory, AppListStatus, AppRule } from '../types/shield';

interface AppRulesModalProps {
  open: boolean;
  onClose: () => void;
  apps: AppRule[];
  onSetAppStatus: (appId: string, status: AppListStatus) => void;
  onAddApp: (app: Omit<AppRule, 'id' | 'alertsSuppressedCount'>) => void;
  onBlockAllFullScreenApps: () => void;
  onOpenFullView: () => void;
}

export function AppRulesModal({
  open,
  onClose,
  apps,
  onSetAppStatus,
  onAddApp,
  onBlockAllFullScreenApps,
  onOpenFullView,
}: AppRulesModalProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AppListStatus | 'fullscreen'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | AppCategory>('all');
  const [showAddForm, setShowAddForm] = useState(false);

  const [newName, setNewName] = useState('');
  const [newPackage, setNewPackage] = useState('');
  const [newCategory, setNewCategory] = useState<AppCategory>('user');
  const [newStatus, setNewStatus] = useState<AppListStatus>('blacklist');
  const [newFullScreen, setNewFullScreen] = useState(true);
  const [formError, setFormError] = useState('');

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return apps.filter((app) => {
      if (statusFilter === 'fullscreen') {
        if (!app.usesFullScreenAlerts) return false;
      } else if (statusFilter !== 'all' && app.status !== statusFilter) {
        return false;
      }
      if (categoryFilter !== 'all' && app.category !== categoryFilter) return false;
      if (q && !app.name.toLowerCase().includes(q) && !app.packageId.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [apps, search, statusFilter, categoryFilter]);

  const counts = useMemo(
    () => ({
      whitelist: apps.filter((a) => a.status === 'whitelist').length,
      blacklist: apps.filter((a) => a.status === 'blacklist').length,
    }),
    [apps]
  );

  if (!open) return null;

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    const trimmedPkg = newPackage.trim() || `com.custom.${trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, '')}`;
    if (!trimmedName) {
      setFormError('Enter an app name before adding it.');
      return;
    }
    onAddApp({
      name: trimmedName,
      packageId: trimmedPkg,
      category: newCategory,
      status: newStatus,
      blockFullScreenPopups: newStatus !== 'whitelist' || newFullScreen,
      blockDisruptiveNotifications: newStatus === 'blacklist',
      usesFullScreenAlerts: newFullScreen,
      notes: 'Added manually via App Lists Manager.',
    });
    setNewName('');
    setNewPackage('');
    setNewCategory('user');
    setNewStatus('blacklist');
    setNewFullScreen(true);
    setFormError('');
    setShowAddForm(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0F17]/60 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-rules-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#DCE1E9] bg-white shadow-2xl dark:border-[#242E40] dark:bg-[#111826]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E6EAF0] px-6 py-5 dark:border-[#1E2738]">
          <div>
            <h2
              id="app-rules-modal-title"
              className="text-lg font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]"
            >
              Manage App Whitelist &amp; Blacklist
            </h2>
            <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
              Choose individual system or user apps to always allow or instantly block.{' '}
              <span className="tabular-nums font-medium text-[#15803D] dark:text-[#86EFAC]">
                {counts.whitelist} whitelisted
              </span>{' '}
              ·{' '}
              <span className="tabular-nums font-medium text-[#B91C1C] dark:text-[#FCA5A5]">
                {counts.blacklist} blacklisted
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close app list manager"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E2E6EC] text-[#475569] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A] dark:border-[#263145] dark:text-[#94A3B8] dark:hover:bg-[#1A2333] dark:hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col gap-3 border-b border-[#E6EAF0] bg-[#FAFBFD] px-6 py-4 dark:border-[#1E2738] dark:bg-[#0D131F]">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by app name or package ID..."
                className="h-10 w-full rounded-lg border border-[#D8DEE7] bg-white pl-9 pr-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] dark:border-[#263145] dark:bg-[#111826] dark:text-[#F1F5F9]"
              />
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onBlockAllFullScreenApps}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#B91C1C] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#991B1B] whitespace-nowrap cursor-pointer"
              >
                <Ban className="h-3.5 w-3.5" />
                Block Full-Screen
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm((prev) => !prev)}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 text-sm font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                {showAddForm ? 'Cancel' : 'Add App'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-lg bg-[#E9EEF5] p-1 dark:bg-[#1A2333]">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'fullscreen', label: 'Full-Screen' },
                  { id: 'whitelist', label: 'Whitelisted' },
                  { id: 'blacklist', label: 'Blacklisted' },
                  { id: 'default', label: 'Standard' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    statusFilter === tab.id
                      ? 'bg-white text-[#0F172A] shadow-xs dark:bg-[#0F1623] dark:text-white'
                      : 'text-[#475569] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-[#E9EEF5] p-1 dark:bg-[#1A2333]">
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
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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

          {showAddForm && (
            <form
              onSubmit={handleAddSubmit}
              className="mt-1 grid grid-cols-1 gap-3 rounded-lg border border-[#D8DEE7] bg-white p-4 sm:grid-cols-12 dark:border-[#263145] dark:bg-[#111826]"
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
                  placeholder="e.g. Daily News Popups"
                  className="h-9 w-full rounded-lg border border-[#D8DEE7] bg-white px-3 text-sm text-[#0F172A] dark:border-[#2A3548] dark:bg-[#0D131F] dark:text-[#F1F5F9]"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="mb-1 block text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                  Package ID (optional)
                </label>
                <input
                  type="text"
                  value={newPackage}
                  onChange={(e) => setNewPackage(e.target.value)}
                  placeholder="com.vendor.app"
                  className="h-9 w-full rounded-lg border border-[#D8DEE7] bg-white px-3 font-mono text-xs text-[#0F172A] dark:border-[#2A3548] dark:bg-[#0D131F] dark:text-[#F1F5F9]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                  Type
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as AppCategory)}
                  className="h-9 w-full rounded-lg border border-[#D8DEE7] bg-white px-2 text-sm text-[#0F172A] dark:border-[#2A3548] dark:bg-[#0D131F] dark:text-[#F1F5F9]"
                >
                  <option value="user">User</option>
                  <option value="system">System</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                  List
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as AppListStatus)}
                  className="h-9 w-full rounded-lg border border-[#D8DEE7] bg-white px-2 text-sm text-[#0F172A] dark:border-[#2A3548] dark:bg-[#0D131F] dark:text-[#F1F5F9]"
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
                  App sends full-screen alerts
                </label>
                <button
                  type="submit"
                  className="h-9 rounded-lg bg-[#0F172A] px-4 text-xs font-medium text-white transition-colors hover:bg-[#1E293B] dark:bg-[#1D4ED8] dark:hover:bg-[#1E40AF] cursor-pointer"
                >
                  Save App Rule
                </button>
              </div>
              {formError && (
                <p className="sm:col-span-12 text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                  {formError}
                </p>
              )}
            </form>
          )}
        </div>

        {/* App Rows */}
        <div className="flex-1 overflow-y-auto divide-y divide-[#EAEEF4] dark:divide-[#1C2536]">
          {filteredApps.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-medium text-[#0F172A] dark:text-[#E2E8F0]">
                No apps match your filter
              </p>
              <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                Adjust your search term or add a new app manually above.
              </p>
            </div>
          ) : (
            filteredApps.map((app) => (
              <div
                key={app.id}
                className="flex flex-col gap-3 px-6 py-3.5 transition-colors hover:bg-[#F8FAFC] sm:flex-row sm:items-center sm:justify-between dark:hover:bg-[#151E2E]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      {app.name}
                    </span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    <span className="capitalize">{app.category} app</span>
                    {app.usesFullScreenAlerts && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Full-screen alerts</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-[11px] truncate max-w-[240px]">
                      {app.packageId}
                    </span>
                  </div>
                </div>

                {/* Explicit Segmented Selector */}
                <div
                  className="inline-flex shrink-0 items-center rounded-lg border border-[#E2E6EC] bg-[#F4F6FA] p-0.5 dark:border-[#242F42] dark:bg-[#0B101A]"
                  role="group"
                  aria-label={`Rule for ${app.name}`}
                >
                  <button
                    type="button"
                    onClick={() => onSetAppStatus(app.id, 'whitelist')}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      app.status === 'blacklist'
                        ? 'bg-[#B91C1C] text-white'
                        : 'text-[#475569] hover:text-[#B91C1C] dark:text-[#94A3B8] dark:hover:text-[#FCA5A5]'
                    }`}
                  >
                    <Ban className="h-3.5 w-3.5" />
                    Blacklist
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E6EAF0] bg-[#FAFBFD] px-6 py-3.5 dark:border-[#1E2738] dark:bg-[#0D131F]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenFullView();
            }}
            className="text-xs font-medium text-[#1D4ED8] hover:underline dark:text-[#93C5FD] cursor-pointer"
          >
            Open full app permissions page
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-[#D8DEE7] bg-white px-4 text-sm font-medium text-[#0F172A] transition-colors hover:bg-[#F1F5F9] dark:border-[#2A3548] dark:bg-[#111826] dark:text-[#F1F5F9] dark:hover:bg-[#1A2333] cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
