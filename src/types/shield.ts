export type AppCategory = 'system' | 'user';
export type AppListStatus = 'whitelist' | 'blacklist' | 'default';

export interface AppRule {
  id: string;
  name: string;
  packageId: string;
  category: AppCategory;
  status: AppListStatus;
  blockFullScreenPopups: boolean;
  blockDisruptiveNotifications: boolean;
  usesFullScreenAlerts?: boolean;
  lastAlertAt?: string;
  alertsSuppressedCount: number;
  notes?: string;
}

export type ThreatCategory = 'call' | 'sms' | 'popup' | 'phishing' | 'notification' | 'launch-gate';
export type ThreatAction = 'blocked' | 'suppressed' | 'quarantined' | 'flagged' | 'allowed';

export interface LaunchGateSettings {
  enabled: boolean;
  shieldStarted: boolean;
  autoStartOnBoot: boolean;
  includeSystemApps: boolean;
  exemptEmergencyApps: boolean;
  mode: 'hold' | 'block';
  heldAppIds: string[];
}

export interface SecurityEvent {
  id: string;
  timestamp: string;
  category: ThreatCategory;
  source: string;
  detail: string;
  reason: string;
  action: ThreatAction;
  originType?: AppCategory | 'external';
}

export interface CallSmsSettings {
  instantSpamCallBlock: boolean;
  blockUnknownCallers: boolean;
  blockWithheldIds: boolean;
  blockSuspectedRobocalls: boolean;
  blockInternationalSpamPrefixes: boolean;
  instantSpamSmsBlock: boolean;
  quarantinePhishingLinksInSms: boolean;
  allowRepeatedEmergencyCalls: boolean;
  blockedNumbers: string[];
  trustedNumbers: string[];
  spamKeywords: string[];
}

export interface PopupAlertSettings {
  autoBlockFullScreenApps: boolean;
  blockSystemFullScreenPopups: boolean;
  blockUserFullScreenPopups: boolean;
  suppressHeadsUpBanners: boolean;
  suppressPromotionalChannels: boolean;
  suppressPersistentBackgroundNags: boolean;
  alwaysAllowCriticalSafetyAlerts: boolean;
  quietHoursEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
}

export interface SecurityProtocol {
  id: string;
  name: string;
  description: string;
  category: 'Phishing' | 'Privacy' | 'Network' | 'Device';
  enabled: boolean;
  impact: string;
}

export type ViewId = 'overview' | 'calls-sms' | 'popups' | 'privacy' | 'apps';

export interface AlertShieldState {
  masterEnabled: boolean;
  strictMode: boolean;
  theme: 'light' | 'dark';
  apps: AppRule[];
  events: SecurityEvent[];
  callSms: CallSmsSettings;
  popups: PopupAlertSettings;
  protocols: SecurityProtocol[];
  launchGate: LaunchGateSettings;
}

export interface CallAnalysisResult {
  action: ThreatAction;
  riskLevel: 'high' | 'medium' | 'low' | 'trusted';
  headline: string;
  reasons: string[];
}

export interface MessageAnalysisResult {
  action: ThreatAction;
  riskLevel: 'high' | 'medium' | 'low' | 'trusted';
  headline: string;
  reasons: string[];
  extractedUrls: string[];
}

export interface UrlAnalysisResult {
  normalizedUrl: string;
  hostname: string;
  action: ThreatAction;
  riskLevel: 'high' | 'medium' | 'low';
  headline: string;
  findings: { label: string; severity: 'risk' | 'caution' | 'safe'; detail: string }[];
  cleanedUrl: string;
}
