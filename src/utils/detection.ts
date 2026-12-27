import type {
  AlertShieldState,
  AppRule,
  CallAnalysisResult,
  MessageAnalysisResult,
  ThreatAction,
  UrlAnalysisResult,
} from '../types/shield';

const HIGH_RISK_TLDS = [
  '.xyz',
  '.top',
  '.click',
  '.loan',
  '.zip',
  '.gq',
  '.tk',
  '.ml',
  '.cf',
  '.work',
  '.rest',
  '.support',
  '.cam',
  '.buzz',
];

const SHORTENER_DOMAINS = [
  'bit.ly',
  'tinyurl.com',
  't.co',
  'rb.gy',
  'goo.gl',
  'is.gd',
  'ow.ly',
  'cutt.ly',
  'shorturl.at',
];

const BRAND_CHECKS = [
  { brand: 'paypal', official: 'paypal.com', lookalikes: ['paypa1', 'pay-pal', 'paypal-', 'paypai'] },
  { brand: 'apple', official: 'apple.com', lookalikes: ['app1e', 'apple-', 'icloud-verify', 'appleid-'] },
  { brand: 'amazon', official: 'amazon.com', lookalikes: ['amaz0n', 'amazon-', 'amzn-verify'] },
  { brand: 'microsoft', official: 'microsoft.com', lookalikes: ['micros0ft', 'microsoft-', 'office365-login'] },
  { brand: 'google', official: 'google.com', lookalikes: ['g00gle', 'google-verify', 'gmail-secure'] },
  { brand: 'netflix', official: 'netflix.com', lookalikes: ['netf1ix', 'netflix-billing', 'netflix-update'] },
  { brand: 'dhl', official: 'dhl.com', lookalikes: ['dhl-parcel', 'dhl-delivery', 'dhl-fee'] },
  { brand: 'fedex', official: 'fedex.com', lookalikes: ['fedex-track', 'fedex-fee', 'fedx-'] },
  { brand: 'usps', official: 'usps.com', lookalikes: ['usps-package', 'usps-redelivery', 'usps-fee'] },
  { brand: 'chase', official: 'chase.com', lookalikes: ['chase-verify', 'chasebank-login', 'ch4se'] },
];

const TRACKING_PARAMS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'fbclid',
  'gclid',
  'msclkid',
  'mc_eid',
  'yclid',
  'ref_src',
];

const SPAM_INTL_PREFIXES = ['+234', '+882', '+881', '+900', '+1900', '+375', '+371', '+676', '+224'];
const TOLL_FREE_PATTERNS = /^\+?1?[\s.-]?\(?(800|888|877|866|855|844|833)\)?/;

const URGENCY_PATTERNS = [
  /within\s+\d+\s*(hours?|hrs?|minutes?|mins?)/i,
  /act\s+now/i,
  /immediately/i,
  /final\s+notice/i,
  /suspended/i,
  /locked\s+out/i,
  /unusual\s+activity/i,
  /verify\s+(your\s+)?(identity|account|card|pin|ssn|password)/i,
  /click\s+(here|below|the\s+link)/i,
  /claim\s+(your\s+)?(prize|reward|refund|bonus)/i,
];

function normalizePhone(value: string): string {
  return value.replace(/[^+\dA-Za-z]/g, '').toLowerCase();
}

export function extractUrls(text: string): string[] {
  const matches = text.match(/(?:https?:\/\/|www\.)[^\s<>"']+/gi) || [];
  return Array.from(new Set(matches.map((u) => u.replace(/[.,;!?)]+$/, ''))));
}

export function isProtocolEnabled(state: AlertShieldState, id: string): boolean {
  return state.protocols.some((p) => p.id === id && p.enabled);
}

export function analyzeCall(
  phoneNumber: string,
  isInContacts: boolean,
  repeatCallsInWindow: boolean,
  state: AlertShieldState
): CallAnalysisResult {
  const raw = phoneNumber.trim();
  const norm = normalizePhone(raw);

  if (!state.masterEnabled) {
    return {
      action: 'allowed',
      riskLevel: 'low',
      headline: 'Allowed (master protection paused)',
      reasons: ['Alert Shield master switch is currently turned off.'],
    };
  }

  // Emergency repeat override
  if (repeatCallsInWindow && state.callSms.allowRepeatedEmergencyCalls) {
    return {
      action: 'allowed',
      riskLevel: 'trusted',
      headline: 'Allowed via repeat-call safety rule',
      reasons: ['Caller rang repeatedly within 3 minutes and emergency break-through is enabled.'],
    };
  }

  // Trusted numbers check
  const isTrusted = state.callSms.trustedNumbers.some((t) => normalizePhone(t) === norm && norm.length > 0);
  if (isTrusted) {
    return {
      action: 'allowed',
      riskLevel: 'trusted',
      headline: 'Allowed (trusted number)',
      reasons: ['Number matches your trusted contacts whitelist.'],
    };
  }

  // Explicit blocked number check
  const isExplicitlyBlocked = state.callSms.blockedNumbers.some(
    (b) => norm.length > 0 && (normalizePhone(b) === norm || norm.startsWith(normalizePhone(b)))
  );
  if (isExplicitlyBlocked) {
    return {
      action: 'blocked',
      riskLevel: 'high',
      headline: 'Blocked instantly (blacklisted number)',
      reasons: ['Exact or prefix match found in your custom blocked numbers list.'],
    };
  }

  const reasons: string[] = [];

  const isWithheld =
    !raw ||
    /^(private|unknown|withheld|blocked|anonymous|no\s*caller\s*id|restricted)$/i.test(raw);
  if (isWithheld && state.callSms.blockWithheldIds) {
    return {
      action: 'blocked',
      riskLevel: 'high',
      headline: 'Blocked instantly (withheld caller ID)',
      reasons: ['Caller hid their originating phone number, blocked by your withheld ID rule.'],
    };
  }

  if (state.callSms.blockInternationalSpamPrefixes) {
    const matchedPrefix = SPAM_INTL_PREFIXES.find((p) => raw.replace(/[\s-]/g, '').startsWith(p));
    if (matchedPrefix) {
      reasons.push(`Originates from high-risk spam or premium prefix (${matchedPrefix}).`);
    }
  }

  if (state.callSms.blockSuspectedRobocalls) {
    if (TOLL_FREE_PATTERNS.test(raw) && !isInContacts) {
      reasons.push('Unrecognized toll-free dialer matching common robocall patterns.');
    }
    if (/(\d)\1{4,}/.test(norm) || /55501\d{2}/.test(norm)) {
      reasons.push('Synthetic or sequential spoofing digit pattern detected.');
    }
  }

  if (state.callSms.instantSpamCallBlock && reasons.length > 0) {
    return {
      action: 'blocked',
      riskLevel: 'high',
      headline: 'Blocked instantly (suspected spam call)',
      reasons,
    };
  }

  if (!isInContacts && state.callSms.blockUnknownCallers) {
    return {
      action: state.strictMode ? 'blocked' : 'flagged',
      riskLevel: 'medium',
      headline: state.strictMode
        ? 'Blocked (unknown caller in Strict Mode)'
        : 'Flagged & silenced (unknown caller)',
      reasons: ['Number is not in your trusted contacts and unknown caller protection is enabled.'],
    };
  }

  return {
    action: 'allowed',
    riskLevel: isInContacts ? 'trusted' : 'low',
    headline: isInContacts ? 'Allowed (verified contact)' : 'Allowed (no spam indicators)',
    reasons: [isInContacts ? 'Caller exists in your contacts.' : 'No blacklist or robocall heuristics triggered.'],
  };
}

export function analyzeUrl(rawInput: string, state: AlertShieldState): UrlAnalysisResult {
  let candidate = rawInput.trim();
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `http://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return {
      normalizedUrl: rawInput.trim(),
      hostname: 'invalid-url',
      action: 'flagged',
      riskLevel: 'medium',
      headline: 'Malformed URL detected',
      findings: [
        {
          label: 'Invalid syntax',
          severity: 'caution',
          detail: 'The input could not be parsed as a valid web address.',
        },
      ],
      cleanedUrl: rawInput.trim(),
    };
  }

  const hostname = parsed.hostname.toLowerCase();
  const findings: UrlAnalysisResult['findings'] = [];
  let riskScore = 0;

  // Protocol check
  if (parsed.protocol === 'http:') {
    findings.push({
      label: 'Unencrypted HTTP',
      severity: 'caution',
      detail: 'Connection lacks HTTPS encryption; submitted credentials can be intercepted.',
    });
    riskScore += 2;
  } else {
    findings.push({
      label: 'Encrypted HTTPS',
      severity: 'safe',
      detail: 'Transport uses HTTPS (note: phishing sites can still obtain valid certificates).',
    });
  }

  // Raw IPv4 hostname
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
    findings.push({
      label: 'Raw IP address host',
      severity: 'risk',
      detail: 'Legitimate consumer portals rarely send links pointing directly to an IP address.',
    });
    riskScore += 4;
  }

  // @ credential obfuscation
  if (rawInput.includes('@')) {
    findings.push({
      label: 'Embedded "@" redirect trick',
      severity: 'risk',
      detail: 'Characters before "@" may disguise the true destination host.',
    });
    riskScore += 4;
  }

  // Punycode homograph
  if (hostname.includes('xn--')) {
    findings.push({
      label: 'Punycode lookalike domain',
      severity: 'risk',
      detail: 'Contains internationalized encoding often used to spoof familiar brand names.',
    });
    riskScore += 4;
  }

  // Risky TLD
  const riskyTld = HIGH_RISK_TLDS.find((tld) => hostname.endsWith(tld));
  if (riskyTld) {
    findings.push({
      label: `High-risk TLD (${riskyTld})`,
      severity: 'risk',
      detail: `The ${riskyTld} suffix is heavily abused in disposable phishing campaigns.`,
    });
    riskScore += 3;
  }

  // Brand impersonation
  for (const check of BRAND_CHECKS) {
    const isOfficial = hostname === check.official || hostname.endsWith(`.${check.official}`);
    const hasLookalike = check.lookalikes.some((l) => hostname.includes(l));
    const mentionsBrandExternally = !isOfficial && hostname.includes(check.brand);
    if (!isOfficial && (hasLookalike || mentionsBrandExternally)) {
      findings.push({
        label: `Possible ${check.brand.charAt(0).toUpperCase() + check.brand.slice(1)} impersonation`,
        severity: 'risk',
        detail: `Hostname references "${check.brand}" without belonging to ${check.official}.`,
      });
      riskScore += 5;
      break;
    }
  }

  // Shortener check
  const isShortener = SHORTENER_DOMAINS.some(
    (d) => hostname === d || hostname.endsWith(`.${d}`)
  );
  if (isShortener) {
    const quarantineOn = isProtocolEnabled(state, 'proto-url-quarantine');
    findings.push({
      label: 'Shortened URL redirect',
      severity: quarantineOn ? 'risk' : 'caution',
      detail: 'Final destination is masked behind a link shortener and should be quarantined before opening.',
    });
    riskScore += quarantineOn ? 3 : 2;
  }

  // Excessive subdomains
  const labelCount = hostname.split('.').length;
  if (labelCount >= 4) {
    findings.push({
      label: 'Excessive subdomains',
      severity: 'caution',
      detail: `Address nests ${labelCount} domain labels, a common tactic to bury the real host.`,
    });
    riskScore += 2;
  }

  // Tracking parameters stripping
  const trackerShieldOn = isProtocolEnabled(state, 'proto-tracker-shield');
  const cleaned = new URL(parsed.toString());
  const removedTrackers: string[] = [];
  for (const key of Array.from(cleaned.searchParams.keys())) {
    if (TRACKING_PARAMS.includes(key.toLowerCase()) || key.toLowerCase().startsWith('utm_')) {
      removedTrackers.push(key);
      if (trackerShieldOn) {
        cleaned.searchParams.delete(key);
      }
    }
  }
  if (removedTrackers.length > 0) {
    findings.push({
      label: `Tracking parameters (${removedTrackers.length})`,
      severity: 'caution',
      detail: trackerShieldOn
        ? `Removed ${removedTrackers.join(', ')} to protect browsing privacy.`
        : `Detected ${removedTrackers.join(', ')}. Enable Tracker & Telemetry Blocker to strip automatically.`,
    });
  }

  let riskLevel: UrlAnalysisResult['riskLevel'] = 'low';
  let action: ThreatAction = 'allowed';
  let headline = 'No high-risk phishing markers found';

  if (!state.masterEnabled) {
    action = 'allowed';
    headline = 'Inspection completed (master protection paused)';
  } else if (riskScore >= 4) {
    riskLevel = 'high';
    action = 'quarantined';
    headline = 'Phishing risk detected — link quarantined';
  } else if (riskScore >= 2) {
    riskLevel = 'medium';
    action = state.strictMode ? 'quarantined' : 'flagged';
    headline = state.strictMode
      ? 'Suspicious link quarantined (Strict Mode)'
      : 'Proceed with caution — suspicious traits found';
  }

  return {
    normalizedUrl: parsed.toString(),
    hostname,
    action,
    riskLevel,
    headline,
    findings,
    cleanedUrl: cleaned.toString(),
  };
}

export function analyzeMessage(
  sender: string,
  body: string,
  state: AlertShieldState
): MessageAnalysisResult {
  const normSender = normalizePhone(sender);
  const lowerBody = body.toLowerCase();
  const extractedUrls = extractUrls(body);

  if (!state.masterEnabled) {
    return {
      action: 'allowed',
      riskLevel: 'low',
      headline: 'Allowed (master protection paused)',
      reasons: ['Turn Alert Shield back on to filter spam messages.'],
      extractedUrls,
    };
  }

  const isTrusted = state.callSms.trustedNumbers.some(
    (t) => normSender.length > 0 && normalizePhone(t) === normSender
  );
  if (isTrusted && extractedUrls.length === 0) {
    return {
      action: 'allowed',
      riskLevel: 'trusted',
      headline: 'Allowed (trusted sender)',
      reasons: ['Sender is on your trusted whitelist and message contains no suspicious links.'],
      extractedUrls,
    };
  }

  const reasons: string[] = [];
  let hasPhishingUrl = false;

  const isBlockedSender = state.callSms.blockedNumbers.some(
    (b) => normSender.length > 0 && normalizePhone(b) === normSender
  );
  if (isBlockedSender) {
    reasons.push(`Sender "${sender}" is on your blocked numbers list.`);
  }

  const matchedKeywords = state.callSms.spamKeywords.filter(
    (kw) => kw.trim().length > 0 && lowerBody.includes(kw.toLowerCase())
  );
  if (matchedKeywords.length > 0) {
    reasons.push(`Matched spam keywords: ${matchedKeywords.slice(0, 4).join(', ')}.`);
  }

  const urgencyHits = URGENCY_PATTERNS.filter((re) => re.test(body)).length;
  if (urgencyHits >= 1) {
    reasons.push('Contains social-engineering urgency or credential-harvesting language.');
  }

  if (extractedUrls.length > 0 && state.callSms.quarantinePhishingLinksInSms) {
    for (const url of extractedUrls) {
      const urlResult = analyzeUrl(url, state);
      if (urlResult.riskLevel === 'high' || urlResult.action === 'quarantined') {
        hasPhishingUrl = true;
        reasons.push(`Suspicious link detected (${urlResult.hostname}): ${urlResult.headline}.`);
      } else if (urlResult.riskLevel === 'medium') {
        reasons.push(`Link carries warning indicators (${urlResult.hostname}).`);
      }
    }
  }

  if (hasPhishingUrl) {
    return {
      action: 'quarantined',
      riskLevel: 'high',
      headline: 'Quarantined immediately (phishing attempt)',
      reasons,
      extractedUrls,
    };
  }

  if (state.callSms.instantSpamSmsBlock && (isBlockedSender || matchedKeywords.length >= 1 || urgencyHits >= 2)) {
    return {
      action: 'blocked',
      riskLevel: 'high',
      headline: 'Blocked instantly (spam message)',
      reasons,
      extractedUrls,
    };
  }

  if (reasons.length > 0) {
    return {
      action: state.strictMode ? 'blocked' : 'flagged',
      riskLevel: 'medium',
      headline: state.strictMode ? 'Blocked by Strict Mode filter' : 'Flagged for manual review',
      reasons,
      extractedUrls,
    };
  }

  return {
    action: 'allowed',
    riskLevel: 'low',
    headline: 'Allowed (message looks clean)',
    reasons: ['No spam keywords, blocked senders, or phishing links found.'],
    extractedUrls,
  };
}

export function evaluateAppAlert(
  app: AppRule,
  alertKind: 'fullscreen-popup' | 'heads-up-banner' | 'promo-notification' | 'critical-safety',
  state: AlertShieldState
): { action: ThreatAction; reason: string } {
  if (!state.masterEnabled) {
    return {
      action: 'allowed',
      reason: 'Master protection is paused; alerts pass through normally.',
    };
  }

  if (alertKind === 'critical-safety' && state.popups.alwaysAllowCriticalSafetyAlerts) {
    return {
      action: 'allowed',
      reason: 'Protected civil/safety alert override is active.',
    };
  }

  if (app.status === 'whitelist') {
    if (alertKind === 'fullscreen-popup' && app.blockFullScreenPopups) {
      return {
        action: 'suppressed',
        reason: `${app.name} is whitelisted, but its per-app full-screen pop-up block is switched on.`,
      };
    }
    return {
      action: 'allowed',
      reason: `${app.name} is explicitly whitelisted.`,
    };
  }

  if (app.status === 'blacklist') {
    return {
      action: 'suppressed',
      reason: `${app.name} (${app.category} app) is blacklisted — all alerts and pop-ups are blocked.`,
    };
  }

  if (app.usesFullScreenAlerts && state.popups.autoBlockFullScreenApps) {
    return {
      action: 'blocked',
      reason: `${app.name} uses full-screen alert permissions and is blocked by your Auto-Block Full-Screen Alert Apps rule.`,
    };
  }

  if (alertKind === 'fullscreen-popup') {
    const globalBlock =
      app.category === 'system'
        ? state.popups.blockSystemFullScreenPopups
        : state.popups.blockUserFullScreenPopups;
    if (globalBlock || app.blockFullScreenPopups) {
      return {
        action: 'suppressed',
        reason: `Full-screen pop-ups from ${app.category} apps are suppressed globally or per app.`,
      };
    }
  }

  if (alertKind === 'heads-up-banner' && (state.popups.suppressHeadsUpBanners || app.blockDisruptiveNotifications)) {
    return {
      action: 'suppressed',
      reason: 'Disruptive heads-up banners are silenced into your quiet tray.',
    };
  }

  if (alertKind === 'promo-notification' && (state.popups.suppressPromotionalChannels || app.blockDisruptiveNotifications)) {
    return {
      action: 'suppressed',
      reason: 'Promotional notification channel is blocked by your alert policy.',
    };
  }

  return {
    action: 'allowed',
    reason: `${app.name} passed current pop-up and notification rules.`,
  };
}

export function evaluateAppLaunch(
  app: AppRule,
  state: AlertShieldState
): { action: ThreatAction; held: boolean; reason: string } {
  const gate = state.launchGate;
  const isEmergencyCore =
    app.packageId === 'com.os.cellbroadcast' || app.packageId === 'com.os.dialer';

  if (app.status === 'blacklist') {
    return {
      action: 'blocked',
      held: false,
      reason: `${app.name} is blacklisted and cannot launch while Alert Shield rules are active.`,
    };
  }

  if (!gate.enabled || !state.masterEnabled) {
    return {
      action: 'allowed',
      held: false,
      reason: 'Startup Launch Gate is disabled; app starts immediately.',
    };
  }

  if (gate.shieldStarted) {
    return {
      action: 'allowed',
      held: false,
      reason: 'Alert Shield is already running, so app launch is permitted.',
    };
  }

  if (isEmergencyCore && gate.exemptEmergencyApps) {
    return {
      action: 'allowed',
      held: false,
      reason: 'Emergency safety exemption allows critical dialer and broadcast alerts to start first.',
    };
  }

  if (app.category === 'system' && !gate.includeSystemApps) {
    return {
      action: 'allowed',
      held: false,
      reason: 'System app startup is excluded from the Launch Gate policy.',
    };
  }

  if (app.status === 'whitelist') {
    return {
      action: 'blocked',
      held: gate.mode === 'hold',
      reason:
        gate.mode === 'hold'
          ? `${app.name} is held in queue until Alert Shield starts (required even for whitelisted apps).`
          : `${app.name} launch blocked until Alert Shield starts first.`,
    };
  }

  return {
    action: gate.mode === 'hold' ? 'suppressed' : 'blocked',
    held: gate.mode === 'hold',
    reason:
      gate.mode === 'hold'
        ? `${app.name} (${app.category} app) is held from starting until Alert Shield finishes initializing.`
        : `${app.name} (${app.category} app) was blocked from launching before Alert Shield started.`,
  };
}

export function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function actionLabel(action: ThreatAction): string {
  switch (action) {
    case 'blocked':
      return 'Blocked';
    case 'suppressed':
      return 'Suppressed';
    case 'quarantined':
      return 'Quarantined';
    case 'flagged':
      return 'Flagged';
    case 'allowed':
      return 'Allowed';
  }
}

export function actionColorClass(action: ThreatAction): string {
  switch (action) {
    case 'blocked':
    case 'quarantined':
      return 'text-[#B91C1C] dark:text-[#FCA5A5]';
    case 'suppressed':
    case 'flagged':
      return 'text-[#B45309] dark:text-[#FCD34D]';
    case 'allowed':
      return 'text-[#15803D] dark:text-[#86EFAC]';
  }
}
