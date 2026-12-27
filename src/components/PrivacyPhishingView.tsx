import { useState } from 'react';
import { Copy, Check, Link2, ShieldAlert } from 'lucide-react';
import type { AlertShieldState, SecurityEvent, UrlAnalysisResult } from '../types/shield';
import { actionColorClass, actionLabel, analyzeUrl } from '../utils/detection';
import { ToggleSwitch } from './ToggleSwitch';

interface PrivacyPhishingViewProps {
  state: AlertShieldState;
  onToggleProtocol: (protocolId: string, enabled: boolean) => void;
  onEnableAllProtocols: () => void;
  onAddEvent: (event: Omit<SecurityEvent, 'id' | 'timestamp'>) => void;
  onNotify: (msg: string) => void;
}

const SAMPLE_URLS = [
  {
    label: 'Brand impersonation',
    url: 'http://paypa1-verify-account.xyz/login?utm_source=sms&fbclid=abc123',
  },
  {
    label: 'Shortened link',
    url: 'https://bit.ly/3x9ClaimPrize',
  },
  {
    label: 'IP host lure',
    url: 'http://198.51.100.42/chase-verify/update',
  },
  {
    label: 'Clean HTTPS link',
    url: 'https://www.paypal.com/myaccount/security?utm_campaign=receipt',
  },
];

export function PrivacyPhishingView({
  state,
  onToggleProtocol,
  onEnableAllProtocols,
  onAddEvent,
  onNotify,
}: PrivacyPhishingViewProps) {
  const [urlInput, setUrlInput] = useState(SAMPLE_URLS[0].url);
  const [result, setResult] = useState<UrlAnalysisResult | null>(() =>
    analyzeUrl(SAMPLE_URLS[0].url, state)
  );
  const [copiedClean, setCopiedClean] = useState(false);

  const enabledCount = state.protocols.filter((p) => p.enabled).length;
  const allEnabled = enabledCount === state.protocols.length;

  const handleScan = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    const analysis = analyzeUrl(trimmed, state);
    setResult(analysis);
    onAddEvent({
      category: 'phishing',
      source: analysis.hostname,
      detail: `URL scanned: ${trimmed.slice(0, 68)}${trimmed.length > 68 ? '…' : ''}`,
      reason: analysis.headline,
      action: analysis.action,
      originType: 'external',
    });
    onNotify(`Link inspection complete: ${actionLabel(analysis.action)}.`);
  };

  const handleCopyClean = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.cleanedUrl);
      setCopiedClean(true);
      onNotify('Tracker-free URL copied to clipboard.');
      setTimeout(() => setCopiedClean(false), 1800);
    } catch {
      onNotify('Copy blocked by browser permissions.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Security Protocol Matrix */}
        <section className="rounded-xl border border-[#E2E6EC] bg-white lg:col-span-7 dark:border-[#1E2738] dark:bg-[#111826]">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E6EAF0] px-5 py-4 dark:border-[#1E2738]">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Security &amp; Privacy Protocols
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                {enabledCount} of {state.protocols.length} hardened protection protocols active.
              </p>
            </div>
            {!allEnabled && (
              <button
                type="button"
                onClick={onEnableAllProtocols}
                className="h-8 shrink-0 rounded-lg bg-[#1D4ED8] px-3 text-xs font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap cursor-pointer"
              >
                Enable All Protocols
              </button>
            )}
          </div>

          <div className="divide-y divide-[#EAEEF4] dark:divide-[#1C2536]">
            {state.protocols.map((protocol) => (
              <div
                key={protocol.id}
                className="flex items-start justify-between gap-4 px-5 py-4"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      {protocol.name}
                    </p>
                    <span className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                      · {protocol.category}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
                    {protocol.description}
                  </p>
                  <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    Protection: {protocol.impact}
                  </p>
                </div>
                <div className="pt-0.5">
                  <ToggleSwitch
                    checked={protocol.enabled}
                    disabled={!state.masterEnabled}
                    onChange={(next) => onToggleProtocol(protocol.id, next)}
                    label={`Toggle ${protocol.name}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Phishing URL Scanner */}
        <section className="rounded-xl border border-[#E2E6EC] bg-white p-5 lg:col-span-5 dark:border-[#1E2738] dark:bg-[#111826] h-fit">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-[#1D4ED8] dark:text-[#93C5FD]" />
            <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Phishing URL &amp; Tracker Scanner
            </h3>
          </div>
          <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
            Paste any link locally to inspect for brand lookalikes, insecure HTTP, punycode spoofing, redirect shorteners, and tracking parameters.
          </p>

          <form onSubmit={handleScan} className="mt-4 space-y-3">
            <div className="relative">
              <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://example.com/verify"
                className="h-10 w-full rounded-lg border border-[#D8DEE7] bg-white pl-9 pr-3 font-mono text-xs text-[#0F172A] dark:border-[#263145] dark:bg-[#0D131F] dark:text-[#F1F5F9]"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_URLS.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => {
                    setUrlInput(sample.url);
                    setResult(analyzeUrl(sample.url, state));
                  }}
                  className="rounded-md border border-[#E2E6EC] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-medium text-[#475569] transition-colors hover:border-[#CBD5E1] hover:text-[#0F172A] dark:border-[#242F42] dark:bg-[#0D131F] dark:text-[#94A3B8] dark:hover:text-white cursor-pointer whitespace-nowrap"
                >
                  {sample.label}
                </button>
              ))}
            </div>

            <button
              type="submit"
              className="h-10 w-full rounded-lg bg-[#1D4ED8] px-4 text-sm font-medium text-white transition-colors hover:bg-[#1E40AF] cursor-pointer"
            >
              Inspect Link
            </button>
          </form>

          {result && (
            <div className="mt-5 space-y-4 rounded-xl border border-[#DCE1E9] bg-[#FAFBFD] p-4 dark:border-[#242F42] dark:bg-[#0D131F]">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`text-xs font-semibold ${actionColorClass(result.action)}`}>
                    {actionLabel(result.action)} · {result.riskLevel.toUpperCase()} RISK
                  </span>
                  <span className="font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate max-w-[180px]">
                    {result.hostname}
                  </span>
                </div>
                <p className="mt-1 text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  {result.headline}
                </p>
              </div>

              <div className="divide-y divide-[#E6EAF0] dark:divide-[#1C2536]">
                {result.findings.map((finding, idx) => (
                  <div key={idx} className="py-2.5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#0F172A] dark:text-[#E2E8F0]">
                        {finding.label}
                      </span>
                      <span
                        className={`text-[11px] font-semibold capitalize ${
                          finding.severity === 'risk'
                            ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                            : finding.severity === 'caution'
                              ? 'text-[#B45309] dark:text-[#FCD34D]'
                              : 'text-[#15803D] dark:text-[#86EFAC]'
                        }`}
                      >
                        {finding.severity}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {finding.detail}
                    </p>
                  </div>
                ))}
              </div>

              {result.cleanedUrl !== result.normalizedUrl && (
                <div className="rounded-lg border border-[#DCE1E9] bg-white p-3 dark:border-[#242F42] dark:bg-[#111826]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">
                      Sanitized link (trackers removed)
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyClean}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1D4ED8] hover:underline dark:text-[#93C5FD] cursor-pointer"
                    >
                      {copiedClean ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      {copiedClean ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <p className="mt-1 break-all font-mono text-[11px] text-[#0F172A] dark:text-[#E2E8F0]">
                    {result.cleanedUrl}
                  </p>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
