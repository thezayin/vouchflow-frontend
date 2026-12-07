export interface AdminOverview {
  totalBusinesses: number;
  activeSubscriptions: number;
  totalRequests: number;
  deadLetterCount: number;
  deliveryRatePercent: number;
}

export interface AdminBusinessRow {
  isSuspended?: boolean;
  suspendedReason?: string | null;
  users?: AdminTenantUserRow[];
  id: string;
  name: string;
  ownerEmail: string;
  plan: string;
  status: string;
  monthlyLimit: number;
  usedThisPeriod: number;
  isCustomLimit: boolean;
}

export interface AdminDeadLetterRow {
  id: string;
  businessId: string;
  businessName: string;
  channel: string;
  attemptCount: number;
  lastError: string | null;
  recipientContact: string;
  createdAt: string;
}

export interface UpdateTenantSubscriptionInput {
  businessId: string;
  plan: string;
  monthlyLimit: number;
  isCustomLimit?: boolean;
  isSuspended?: boolean;
  suspendedReason?: string | null;
  users?: AdminTenantUserRow[];
}

export interface AdminAuditLogRow {
  id: string;
  businessId: string;
  businessName: string;
  eventType: string;
  payload: Record<string, unknown>;
  createdAt: string;
}

export type AccessBlockType = "COUNTRY" | "CITY" | "IP";

export interface AccessBlockRuleRow {
  id: string;
  type: AccessBlockType;
  value: string;
  countryCode: string | null;
  reason: string | null;
  createdByAdminId: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export interface AdminTenantUserRow {
  id: string;
  name: string | null;
  email: string;
  role: string;
  isSuspended?: boolean;
  suspendedReason?: string | null;
  lastLoginAt?: string | null;
  lastLoginIp?: string | null;
  lastLoginCountry?: string | null;
  lastLoginCity?: string | null;
  lastLoginUserAgent?: string | null;
  createdAt?: string;
}

export interface AdminTableBrowseResult {
  table: string;
  page: number;
  pageSize: number;
  total: number;
  rows: Record<string, unknown>[];
}

export interface AdminCustomerLookupItem {
  id: string;
  businessId: string;
  name: string | null;
  phoneNumber: string | null;
  email: string | null;
  smsOptedOut: boolean;
  emailOptedOut: boolean;
  createdAt: string;
  business: { id: string; name: string; cooldownDays: number };
  cooldownStatus: {
    inCooldown: boolean;
    cooldownEndsAt: string | null;
    cooldownDays: number;
  };
  reviewRequests: Array<{
    id: string;
    channel: string;
    status: string;
    retryCount: number;
    sentAt: string | null;
    createdAt: string;
  }>;
}

export interface AdminCustomerLookupResult {
  query: string;
  count: number;
  customers: AdminCustomerLookupItem[];
  suppressions: Array<{
    id: string;
    businessId: string;
    channel: string;
    contactHash: string;
    reason: string;
    createdAt: string;
    business: { id: string; name: string };
  }>;
}

export interface AdminRetentionCleanupResult {
  dryRun: boolean;
  olderThanDays: number;
  cutoff: string;
  counts: {
    expiredVerificationCodes: number;
    staleStripeEvents: number;
    staleActivityLogs: number;
  };
}

export interface AdminRuntimeErrorsResult {
  runtimeErrors: Array<{
    id: string;
    fingerprint: string;
    message: string;
    stack?: string;
    method: string;
    path: string;
    requestId?: string;
    count: number;
    firstSeenAt: string;
    lastSeenAt: string;
  }>;
  activityErrors: Array<{
    id: string;
    businessId: string;
    businessName: string;
    reviewRequestId: string | null;
    eventType: string;
    errorMessage: string | null;
    createdAt: string;
  }>;
}

export interface AdminAuthTimelineResult {
  otps: Array<{
    id: string;
    email: string;
    purpose: string;
    attempts: number;
    expiresAt: string;
    consumedAt: string | null;
    createdAt: string;
  }>;
  recentLogins: Array<{
    id: string;
    email: string;
    name: string | null;
    role: string;
    isVerified: boolean;
    isSuspended: boolean;
    tokenVersion: number;
    lastLoginAt: string | null;
    lastLoginIp: string | null;
    lastLoginCountry: string | null;
    lastLoginCity: string | null;
    lastLoginUserAgent: string | null;
  }>;
  securityLogs: Array<{
    id: string;
    businessId: string;
    eventType: string;
    payload: unknown;
    createdAt: string;
  }>;
}

export interface AdminDispatchesResult {
  dispatches: Array<{
    id: string;
    businessId: string;
    customerId: string;
    channel: string;
    status: string;
    retryCount: number;
    sentAt: string | null;
    createdAt: string;
    business: { id: string; name: string };
    customer: { id: string; name: string | null; email: string | null; phoneNumber: string | null };
    latestLog: { eventType: string; errorMessage: string | null; createdAt: string } | null;
  }>;
}

export interface AdminTemplatePreviewResult {
  kind: string;
  subject: string;
  text: string;
  html: string;
  smsSegmentCount?: number;
  characterCount?: number;
}

export interface AdminProvidersHealthResult {
  checkedAt: string;
  pauseState: {
    smsPaused: boolean;
    emailPaused: boolean;
    reason: string | null;
    updatedAt: string | null;
    updatedByAdminId: string | null;
  };
  services: {
    database: { ok: boolean; latencyMs: number };
    redis: { ok: boolean };
    resend: { configured: boolean; fromAddress: string };
    twilio: { configured: boolean; fromNumber: string };
  };
}

export interface AdminTimeSeriesPoint {
  date: string;
  sent: number;
  failed: number;
  deadLetter: number;
  smsCount: number;
  emailCount: number;
  newBusinesses: number;
  newCustomers: number;
}

export interface AdminTimeSeriesResult {
  days: number;
  series: AdminTimeSeriesPoint[];
}

export interface AdminCostEstimateResult {
  totalTenants: number;
  estimatedMrrGbp: number;
  smsSent30d: number;
  emailSent30d: number;
  smsUnitCostGbp: number;
  emailUnitCostGbp: number;
  estimatedSmsCostGbp: number;
  estimatedEmailCostGbp: number;
  totalMessagingCostGbp: number;
  grossMarginGbp: number;
  highUtilizationTenants: Array<{
    businessId: string;
    businessName: string;
    plan: string;
    used: number;
    limit: number;
    utilizationPct: number;
  }>;
}

export interface AdminQueueStatsResult {
  queueName: string;
  isPaused: boolean;
  counts: {
    waiting: number;
    active: number;
    delayed: number;
    failed: number;
    completed: number;
  };
  recentFailedJobs: Array<{
    id: string;
    name: string;
    attemptsMade: number;
    failedReason: string;
    timestamp: number;
  }>;
}

export interface AdminFeatureFlags {
  maintenanceBanner: string;
  signupsEnabled: boolean;
  outboundSmsEnabled: boolean;
  outboundEmailEnabled: boolean;
  strictGeoBlockEnabled: boolean;
  updatedAt: string | null;
  updatedByAdminId: string | null;
}

export interface AdminFeatureFlagsResult {
  flags: AdminFeatureFlags;
}

export interface AdminObservabilityStatusResult {
  piiRedactionEnabled: boolean;
  sinks: {
    sentry: { configured: boolean; mode: string };
    posthog: { configured: boolean; host: string };
    openTelemetry: { configured: boolean; w3cTracePropagation: boolean };
    telemetryLogIngest: { configured: boolean };
  };
}

export interface PostgresMonitoringResult {
  window: string;
  checkedAt: string;
  compute: {
    status: string;
    databaseName: string;
    cacheHitRate: number;
    databaseSizeBytes: number;
    deadlocks: number;
    xactCommit: number;
    xactRollback: number;
    tupInserted: number;
    tupUpdated: number;
    tupDeleted: number;
  };
  connections: {
    total: number;
    active: number;
    idle: number;
    idleInTransaction: number;
    poolerMaxClientConnections: number;
    maxWaitSeconds: number;
  };
  activeQueries: Array<{
    pid: number;
    username: string;
    applicationName: string;
    clientAddr: string | null;
    state: string | null;
    waitEventType: string | null;
    waitEvent: string | null;
    durationSec: string | number | null;
    query: string;
  }>;
  tableStats: Array<{
    tableName: string;
    seqScan: number;
    idxScan: number;
    liveTuples: number;
    deadTuples: number;
    lastVacuum: string | null;
    lastAutovacuum: string | null;
  }>;
  advisors: Array<{
    severity: "info" | "warn";
    title: string;
    detail: string;
    recommendation: string;
  }>;
  systemOperations: Array<{
    id: string;
    operation: string;
    target: string;
    status: "COMPLETED" | "FAILED";
    durationMs: number;
    executedAt: string;
    actorEmail: string;
  }>;
}

export interface PostgresSqlExecutionResult {
  mode: "READ" | "WRITE" | "EXPLAIN";
  statementType: string;
  durationMs: number;
  rowCount: number;
  truncated: boolean;
  columns: string[];
  rows: Array<Record<string, unknown>>;
}

export interface PostgresSchemasResult {
  schema: string;
  tables: Array<{
    tableName: string;
    totalBytes: number;
    tableBytes: number;
    indexBytes: number;
    estimatedRows: number;
  }>;
  migrations: Array<{
    id: string;
    migrationName: string;
    checksum: string;
    startedAt: string;
    finishedAt: string | null;
    appliedStepsCount: number;
  }>;
}

export interface PostgresRolesResult {
  postgresRoles: Array<{
    roleName: string;
    isSuperuser: boolean;
    canCreateRole: boolean;
    canCreateDb: boolean;
    canLogin: boolean;
    connectionLimit: number;
  }>;
  applicationRoles: Array<{
    role: string;
    userCount: number;
  }>;
}

export interface DataMaskingRule {
  id: string;
  table: string;
  column: string;
  strategy: "FULL_REDACT" | "PARTIAL_EMAIL" | "LAST_4" | "HASH_PREFIX";
  enabled: boolean;
}

export interface ScopedDataApiToken {
  id: string;
  label: string;
  prefix: string;
  allowedTables: string[];
  readOnly: boolean;
  createdAt: string;
  expiresAt: string;
}

export interface PostgresDataApiConfigResult {
  dataApiEnabled: boolean;
  maskingRules: DataMaskingRule[];
  tokens: ScopedDataApiToken[];
}

export interface PostgresSnapshotExportResult {
  exportedAt: string;
  masked: boolean;
  tableCount: number;
  totalRows: number;
  data: Record<string, unknown[]>;
}

export interface RedisOverviewResult {
  checkedAt: string;
  pingLatencyMs: number;
  server: {
    redisVersion: string;
    mode: string;
    os: string;
    uptimeSeconds: number;
    tcpPort: number;
  };
  memory: {
    usedMemoryBytes: number;
    usedMemoryHuman: string;
    usedMemoryRssBytes: number;
    usedMemoryPeakHuman: string;
    maxmemoryBytes: number;
    maxmemoryHuman: string;
    memoryUtilizationPct: number | null;
    evictionPolicy: string;
    fragmentationRatio: number;
  };
  throughput: {
    instantaneousOpsPerSec: number;
    totalCommandsProcessed: number;
    keyspaceHits: number;
    keyspaceMisses: number;
    hitRatePercent: number;
    evictedKeys: number;
    expiredKeys: number;
    netInputBytes: number;
    netOutputBytes: number;
  };
  clients: {
    connectedClients: number;
    blockedClients: number;
    maxClients: number;
    rejectedConnections: number;
  };
  keyspace: {
    totalKeys: number;
    databases: Array<{ db: string; keys: number; expires: number; avgTtlMs: number }>;
  };
  alerts: Array<{ severity: "info" | "warn"; title: string; detail: string }>;
}

export interface RedisSlowlogResult {
  entries: Array<{
    id: number;
    timestamp: string;
    durationMicros: number;
    command: string;
    clientAddr: string | null;
    clientName: string | null;
  }>;
}

export interface RedisScanKeysResult {
  pattern: string;
  count: number;
  truncated: boolean;
  keys: Array<{
    key: string;
    type: string;
    ttlSeconds: number;
  }>;
}

export interface RedisKeyInspectResult {
  key: string;
  type: string;
  ttlSeconds: number;
  memoryBytes: number | null;
  preview: unknown;
}

export interface RedisCliResult {
  command: string;
  mode: "READ" | "WRITE";
  durationMs: number;
  result: unknown;
}

export interface RedisSecurityResult {
  tlsEnabled: boolean;
  currentUser: string;
  aclUsers: string[];
  clients: Array<{
    id: string;
    addr: string;
    name: string;
    ageSeconds: number;
    idleSeconds: number;
    db: number;
    cmd: string;
  }>;
}
