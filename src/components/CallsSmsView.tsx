import { useState } from 'react';
import { MessageSquareWarning, PhoneCall, Plus, Trash2 } from 'lucide-react';
import type {
  AlertShieldState,
  CallAnalysisResult,
  CallSmsSettings,
  MessageAnalysisResult,
  SecurityEvent,
} from '../types/shield';
import { actionColorClass, actionLabel, analyzeCall, analyzeMessage } from '../utils/detection';
import { ToggleSwitch } from './ToggleSwitch';

interface CallsSmsViewProps {
  state: AlertShieldState;
  onUpdateSettings: (patch: Partial<CallSmsSettings>) => void;
  onAddEvent: (event: Omit<SecurityEvent, 'id' | 'timestamp'>) => void;
  onNotify: (msg: string) => void;
}

export function CallsSmsView({
  state,
  onUpdateSettings,
  onAddEvent,
  onNotify,
}: CallsSmsViewProps) {
  const { callSms } = state;

  // Custom list inputs
  const [newBlockedNumber, setNewBlockedNumber] = useState('');
  const [newTrustedNumber, setNewTrustedNumber] = useState('');
  const [newKeyword, setNewKeyword] = useState('');

  // Call tester
  const [testPhone, setTestPhone] = useState('+1 (800) 555-0194');
  const [testInContacts, setTestInContacts] = useState(false);
  const [testRepeatCall, setTestRepeatCall] = useState(false);
  const [callResult, setCallResult] = useState<CallAnalysisResult | null>(null);

  // SMS tester
  const [testSender, setTestSender] = useState('ALERT-INFO');
  const [testBody, setTestBody] = useState(
    'Urgent action required: your parcel fee is overdue. Verify within 2 hours at http://dhl-parcel-pay.xyz/confirm'
  );
  const [smsResult, setSmsResult] = useState<MessageAnalysisResult | null>(null);

  const handleAddBlockedNumber = (e: React.FormEvent) => {
    e.preventDefault();
    const val = newBlockedNumber.trim();
    if (!val) return;
    if (callSms.blockedNumbers.includes(val)) {
      onNotify('That number is already blocked.');
      return;
    }
    onUpdateSettings({ blockedNumbers: [val, ...callSms.blockedNumbers] });
    setNewBlockedNumber('');
    onNotify(`Added ${val} to blocked numbers.`);
  };

  const handleAddTrustedNumber = (e: React.FormEvent) => {
    e.preventDefault();
    const val = newTrustedNumber.trim();
    if (!val) return;
    if (callSms.trustedNumbers.includes(val)) {
      onNotify('That number is already trusted.');
      return;
    }
    onUpdateSettings({ trustedNumbers: [val, ...callSms.trustedNumbers] });
    setNewTrustedNumber('');
    onNotify(`Added ${val} to trusted contacts.`);
  };

  const handleAddKeyword = (e: React.FormEvent) => {
    e.preventDefault();
    const val = newKeyword.trim().toLowerCase();
    if (!val) return;
    if (callSms.spamKeywords.includes(val)) {
      onNotify('Keyword filter already exists.');
      return;
    }
    onUpdateSettings({ spamKeywords: [val, ...callSms.spamKeywords] });
    setNewKeyword('');
    onNotify(`Added keyword filter "${val}".`);
  };

  const runCallCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const result = analyzeCall(testPhone, testInContacts, testRepeatCall, state);
    setCallResult(result);
    onAddEvent({
      category: 'call',
      source: testPhone.trim() || 'Private Number',
      detail: testInContacts ? 'Simulated call · saved contact' : 'Simulated call · unknown caller',
      reason: result.reasons[0] || result.headline,
      action: result.action,
      originType: 'external',
    });
    onNotify(`Call check complete: ${actionLabel(result.action)}.`);
  };

  const runSmsCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const result = analyzeMessage(testSender, testBody, state);
    setSmsResult(result);
    onAddEvent({
      category: result.action === 'quarantined' ? 'phishing' : 'sms',
      source: testSender.trim() || 'Unknown Sender',
      detail: testBody.trim().slice(0, 72) + (testBody.trim().length > 72 ? '…' : ''),
      reason: result.reasons[0] || result.headline,
      action: result.action,
      originType: 'external',
    });
    onNotify(`Message check complete: ${actionLabel(result.action)}.`);
  };

  const callRuleRows: {
    key: keyof CallSmsSettings;
    title: string;
    desc: string;
  }[] = [
    {
      key: 'instantSpamCallBlock',
      title: 'Instant Spam Call Blocking',
      desc: 'Drop suspected robocalls and spoofed dialers before your phone rings.',
    },
    {
      key: 'blockWithheldIds',
      title: 'Block Withheld & Private Caller IDs',
      desc: 'Reject incoming calls that hide or mask their originating number.',
    },
    {
      key: 'blockUnknownCallers',
      title: 'Filter Unknown Callers Not in Contacts',
      desc: 'Silence or block first-time numbers outside your trusted contacts list.',
    },
    {
      key: 'blockSuspectedRobocalls',
      title: 'Robocall & Spoofing Pattern Guard',
      desc: 'Detect toll-free blast dialers and synthetic sequential digit patterns.',
    },
    {
      key: 'blockInternationalSpamPrefixes',
      title: 'Block High-Risk International Prefixes',
      desc: 'Automatically intercept known Wangiri callback and premium-rate prefixes.',
    },
    {
      key: 'allowRepeatedEmergencyCalls',
      title: 'Emergency Repeat-Call Break-Through',
      desc: 'Let a caller through if they dial twice within 3 minutes from a non-blacklisted number.',
    },
  ];

  const smsRuleRows: {
    key: keyof CallSmsSettings;
    title: string;
    desc: string;
  }[] = [
    {
      key: 'instantSpamSmsBlock',
      title: 'Instant Spam SMS Filtering',
      desc: 'Intercept bulk promotional, scam, and urgent-pressure text messages immediately.',
    },
    {
      key: 'quarantinePhishingLinksInSms',
      title: 'Quarantine Phishing Links in Messages',
      desc: 'Disable links pointing to lookalike domains, raw IP addresses, or high-risk TLDs.',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Call Protection Rules */}
        <section className="rounded-xl border border-[#E2E6EC] bg-white lg:col-span-7 dark:border-[#1E2738] dark:bg-[#111826]">
          <div className="border-b border-[#E6EAF0] px-5 py-4 dark:border-[#1E2738]">
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Call &amp; SMS Blocking Rules
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
              Configure instant interception for unsolicited phone calls and spam messages.
            </p>
          </div>
          <div className="divide-y divide-[#EAEEF4] dark:divide-[#1C2536]">
            {[...callRuleRows, ...smsRuleRows].map((row) => (
              <div
                key={row.key}
                className="flex items-center justify-between gap-4 px-5 py-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                    {row.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {row.desc}
                  </p>
                </div>
                <ToggleSwitch
                  checked={Boolean(callSms[row.key])}
                  disabled={!state.masterEnabled}
                  onChange={(val) => onUpdateSettings({ [row.key]: val })}
                  label={row.title}
                />
              </div>
            ))}
          </div>
        </section>

        {/* Interactive Call & SMS Inspector */}
        <section className="flex flex-col gap-6 lg:col-span-5">
          {/* Test Call */}
          <div className="rounded-xl border border-[#E2E6EC] bg-white p-5 dark:border-[#1E2738] dark:bg-[#111826]">
            <div className="flex items-center gap-2">
              <PhoneCall className="h-4 w-4 text-[#1D4ED8] dark:text-[#93C5FD]" />
              <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Test Incoming Call
              </h3>
            </div>
            <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
              Check how your current rules react to a phone number or withheld ID.
            </p>
            <form onSubmit={runCallCheck} className="mt-4 space-y-3">
              <input
                type="text"
                value={testPhone}
                onChange={(e) => setTestPhone(e.target.value)}
                placeholder="+1 (800) 555-0194 or Private"
                className="h-10 w-full rounded-lg border border-[#D8DEE7] bg-white px-3 font-mono text-sm text-[#0F172A] dark:border-[#263145] dark:bg-[#0D131F] dark:text-[#F1F5F9]"
              />
              <div className="flex flex-wrap gap-4 text-xs text-[#475569] dark:text-[#CBD5E1]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={testInContacts}
                    onChange={(e) => setTestInContacts(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#1D4ED8]"
                  />
                  Saved contact
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={testRepeatCall}
                    onChange={(e) => setTestRepeatCall(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#1D4ED8]"
                  />
                  Repeated call (3 min)
                </label>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  className="h-9 rounded-lg bg-[#1D4ED8] px-4 text-xs font-medium text-white transition-colors hover:bg-[#1E40AF] cursor-pointer"
                >
                  Check Call
                </button>
                <button
                  type="button"
                  onClick={() => setTestPhone('Private Number')}
                  className="h-9 rounded-lg border border-[#E2E6EC] px-3 text-xs font-medium text-[#475569] hover:bg-[#F8FAFC] dark:border-[#263145] dark:text-[#CBD5E1] dark:hover:bg-[#1A2333] cursor-pointer"
                >
                  Try Private ID
                </button>
              </div>
            </form>
            {callResult && (
              <div className="mt-4 rounded-lg border border-[#E2E6EC] bg-[#F8FAFC] p-3.5 dark:border-[#242F42] dark:bg-[#0D131F]">
                <p className={`text-xs font-semibold ${actionColorClass(callResult.action)}`}>
                  {actionLabel(callResult.action)} · {callResult.headline}
                </p>
                <ul className="mt-1.5 space-y-1 text-xs text-[#475569] dark:text-[#94A3B8]">
                  {callResult.reasons.map((r, i) => (
                    <li key={i}>• {r}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Test SMS */}
          <div className="rounded-xl border border-[#E2E6EC] bg-white p-5 dark:border-[#1E2738] dark:bg-[#111826]">
            <div className="flex items-center gap-2">
              <MessageSquareWarning className="h-4 w-4 text-[#1D4ED8] dark:text-[#93C5FD]" />
              <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Test Incoming SMS
              </h3>
            </div>
            <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
              Screen message content for spam phrases, urgent lures, and phishing links.
            </p>
            <form onSubmit={runSmsCheck} className="mt-4 space-y-3">
              <input
                type="text"
                value={testSender}
                onChange={(e) => setTestSender(e.target.value)}
                placeholder="Sender number or short code"
                className="h-9 w-full rounded-lg border border-[#D8DEE7] bg-white px-3 font-mono text-xs text-[#0F172A] dark:border-[#263145] dark:bg-[#0D131F] dark:text-[#F1F5F9]"
              />
              <textarea
                rows={3}
                value={testBody}
                onChange={(e) => setTestBody(e.target.value)}
                placeholder="Paste SMS text to inspect..."
                className="w-full rounded-lg border border-[#D8DEE7] bg-white p-3 text-xs leading-relaxed text-[#0F172A] dark:border-[#263145] dark:bg-[#0D131F] dark:text-[#F1F5F9]"
              />
              <button
                type="submit"
                className="h-9 rounded-lg bg-[#1D4ED8] px-4 text-xs font-medium text-white transition-colors hover:bg-[#1E40AF] cursor-pointer"
              >
                Inspect Message
              </button>
            </form>
            {smsResult && (
              <div className="mt-4 rounded-lg border border-[#E2E6EC] bg-[#F8FAFC] p-3.5 dark:border-[#242F42] dark:bg-[#0D131F]">
                <p className={`text-xs font-semibold ${actionColorClass(smsResult.action)}`}>
                  {actionLabel(smsResult.action)} · {smsResult.headline}
                </p>
                <ul className="mt-1.5 space-y-1 text-xs text-[#475569] dark:text-[#94A3B8]">
                  {smsResult.reasons.map((r, i) => (
                    <li key={i}>• {r}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Custom Lists Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Blocked Numbers */}
        <section className="rounded-xl border border-[#E2E6EC] bg-white p-5 dark:border-[#1E2738] dark:bg-[#111826]">
          <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            Blocked Numbers
          </h3>
          <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
            Calls and SMS from these numbers or prefixes drop immediately.
          </p>
          <form onSubmit={handleAddBlockedNumber} className="mt-3 flex gap-2">
            <input
              type="text"
              value={newBlockedNumber}
              onChange={(e) => setNewBlockedNumber(e.target.value)}
              placeholder="+1 (800) 555-..."
              className="h-9 min-w-0 flex-1 rounded-lg border border-[#D8DEE7] bg-white px-3 font-mono text-xs text-[#0F172A] dark:border-[#263145] dark:bg-[#0D131F] dark:text-[#F1F5F9]"
            />
            <button
              type="submit"
              aria-label="Add blocked number"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#B91C1C] text-white transition-colors hover:bg-[#991B1B] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </form>
          <ul className="mt-3 divide-y divide-[#EAEEF4] max-h-52 overflow-y-auto dark:divide-[#1C2536]">
            {callSms.blockedNumbers.length === 0 ? (
              <li className="py-4 text-xs text-[#64748B] dark:text-[#94A3B8]">
                No custom blocked numbers yet.
              </li>
            ) : (
              callSms.blockedNumbers.map((num) => (
                <li key={num} className="flex items-center justify-between py-2">
                  <span className="font-mono text-xs tabular-nums text-[#0F172A] dark:text-[#E2E8F0]">
                    {num}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        blockedNumbers: callSms.blockedNumbers.filter((n) => n !== num),
                      })
                    }
                    aria-label={`Remove blocked number ${num}`}
                    className="p-1 text-[#64748B] hover:text-[#B91C1C] dark:hover:text-[#FCA5A5] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))
            )}
          </ul>
        </section>

        {/* Trusted Numbers */}
        <section className="rounded-xl border border-[#E2E6EC] bg-white p-5 dark:border-[#1E2738] dark:bg-[#111826]">
          <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            Trusted Numbers
          </h3>
          <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
            These contacts always bypass unknown-caller silencing.
          </p>
          <form onSubmit={handleAddTrustedNumber} className="mt-3 flex gap-2">
            <input
              type="text"
              value={newTrustedNumber}
              onChange={(e) => setNewTrustedNumber(e.target.value)}
              placeholder="+1 (415) 555-..."
              className="h-9 min-w-0 flex-1 rounded-lg border border-[#D8DEE7] bg-white px-3 font-mono text-xs text-[#0F172A] dark:border-[#263145] dark:bg-[#0D131F] dark:text-[#F1F5F9]"
            />
            <button
              type="submit"
              aria-label="Add trusted number"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#15803D] text-white transition-colors hover:bg-[#166534] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </form>
          <ul className="mt-3 divide-y divide-[#EAEEF4] max-h-52 overflow-y-auto dark:divide-[#1C2536]">
            {callSms.trustedNumbers.length === 0 ? (
              <li className="py-4 text-xs text-[#64748B] dark:text-[#94A3B8]">
                No trusted numbers added yet.
              </li>
            ) : (
              callSms.trustedNumbers.map((num) => (
                <li key={num} className="flex items-center justify-between py-2">
                  <span className="font-mono text-xs tabular-nums text-[#0F172A] dark:text-[#E2E8F0]">
                    {num}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        trustedNumbers: callSms.trustedNumbers.filter((n) => n !== num),
                      })
                    }
                    aria-label={`Remove trusted number ${num}`}
                    className="p-1 text-[#64748B] hover:text-[#B91C1C] dark:hover:text-[#FCA5A5] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))
            )}
          </ul>
        </section>

        {/* Spam Keywords */}
        <section className="rounded-xl border border-[#E2E6EC] bg-white p-5 dark:border-[#1E2738] dark:bg-[#111826]">
          <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            Spam SMS Keywords
          </h3>
          <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
            Messages containing these phrases are flagged or blocked automatically.
          </p>
          <form onSubmit={handleAddKeyword} className="mt-3 flex gap-2">
            <input
              type="text"
              value={newKeyword}
              onChange={(e) => setNewKeyword(e.target.value)}
              placeholder="e.g. claim reward"
              className="h-9 min-w-0 flex-1 rounded-lg border border-[#D8DEE7] bg-white px-3 text-xs text-[#0F172A] dark:border-[#263145] dark:bg-[#0D131F] dark:text-[#F1F5F9]"
            />
            <button
              type="submit"
              aria-label="Add spam keyword"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0F172A] text-white transition-colors hover:bg-[#1E293B] dark:bg-[#1D4ED8] dark:hover:bg-[#1E40AF] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
          </form>
          <ul className="mt-3 divide-y divide-[#EAEEF4] max-h-52 overflow-y-auto dark:divide-[#1C2536]">
            {callSms.spamKeywords.length === 0 ? (
              <li className="py-4 text-xs text-[#64748B] dark:text-[#94A3B8]">
                No spam keyword filters active.
              </li>
            ) : (
              callSms.spamKeywords.map((kw) => (
                <li key={kw} className="flex items-center justify-between py-2">
                  <span className="text-xs text-[#0F172A] dark:text-[#E2E8F0]">{kw}</span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        spamKeywords: callSms.spamKeywords.filter((k) => k !== kw),
                      })
                    }
                    aria-label={`Remove keyword ${kw}`}
                    className="p-1 text-[#64748B] hover:text-[#B91C1C] dark:hover:text-[#FCA5A5] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))
            )}
          </ul>
        </section>
      </div>
    </div>
  );
}
