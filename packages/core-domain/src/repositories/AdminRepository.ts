import type {
  RedisCliResult,
  RedisKeyInspectResult,
  RedisOverviewResult,
  RedisScanKeysResult,
  RedisSecurityResult,
  RedisSlowlogResult,
} from "../entities/AdminModels.js";
import type {
  DataMaskingRule,
  PostgresDataApiConfigResult,
  PostgresMonitoringResult,
  PostgresRolesResult,
  PostgresSchemasResult,
  PostgresSnapshotExportResult,
  PostgresSqlExecutionResult,
  ScopedDataApiToken,
} from "../entities/AdminModels.js";
import type { AdminObservabilityStatusResult } from '../entities/AdminModels';
import type { AdminCostEstimateResult, AdminFeatureFlags, AdminFeatureFlagsResult, AdminQueueStatsResult, AdminTimeSeriesResult } from '../entities/AdminModels';
import type { AdminAuthTimelineResult, AdminDispatchesResult, AdminProvidersHealthResult, AdminRuntimeErrorsResult, AdminTemplatePreviewResult } from '../entities/AdminModels';
import {
  AccessBlockRuleRow,
  AccessBlockType,
  AdminAuditLogRow,
  AdminBusinessRow,
  AdminDeadLetterRow,
  AdminOverview,
  AdminCustomerLookupResult,
  AdminRetentionCleanupResult,
  AdminTableBrowseResult,
  UpdateTenantSubscriptionInput,
} from "../entities/AdminModels";

export interface AdminRepository {
  getOverview(): Promise<AdminOverview>;
  listBusinesses(): Promise<AdminBusinessRow[]>;
  listDeadLetters(): Promise<AdminDeadLetterRow[]>;
  listAuditLogs?(params?: { eventType?: string; limit?: number }): Promise<AdminAuditLogRow[]>;
  listAccessRules?(): Promise<AccessBlockRuleRow[]>;
  upsertAccessRule?(input: {
    type: AccessBlockType;
    value: string;
    countryCode?: string;
    reason?: string;
    expiresInHours?: number;
  }): Promise<AccessBlockRuleRow>;
  deleteAccessRule?(ruleId: string): Promise<{ deletedId: string }>;
  updateBusinessSuspension?(
    businessId: string,
    input: { isSuspended: boolean; reason?: string }
  ): Promise<{ id: string; isSuspended: boolean; suspendedReason: string | null }>;
  updateUserSuspension?(
    userId: string,
    input: { isSuspended: boolean; reason?: string; revokeSessions?: boolean }
  ): Promise<{ id: string; isSuspended: boolean; suspendedReason: string | null }>;
  replayDeadLetter(requestId: string): Promise<{ replayedId: string; status: string }>;
  replayDeadLettersBulk(requestIds: string[]): Promise<{ replayedCount: number }>;
  updateBusinessSubscription(
    input: UpdateTenantSubscriptionInput
  ): Promise<AdminBusinessRow>;
  bulkUpdateBusinessLimits(params: {
    businessIds: string[];
    monthlyLimit: number;
  }): Promise<{ updatedCount: number }>;
  browseTable?(params: {
    table: string;
    q?: string;
    page?: number;
    pageSize?: number;
  }): Promise<AdminTableBrowseResult>;
  lookupCustomer?(q: string): Promise<AdminCustomerLookupResult>;
  revokeUserSessions?(userId: string): Promise<{
    user: { id: string; email: string; tokenVersion: number; businessId: string | null };
  }>;
  runRetentionCleanup?(params: {
    dryRun: boolean;
    olderThanDays?: number;
  }): Promise<AdminRetentionCleanupResult>;
  getRuntimeErrors?(limit?: number): Promise<AdminRuntimeErrorsResult>;
  getAuthTimeline?(params?: { q?: string; limit?: number }): Promise<AdminAuthTimelineResult>;
  listDispatches?(params?: { status?: string; channel?: string; q?: string; limit?: number }): Promise<AdminDispatchesResult>;
  previewTemplate?(input: {
    kind?: 'REVIEW_REQUEST' | 'OTP_VERIFY';
    businessName?: string;
    customerName?: string;
    reviewUrl?: string;
    template?: string;
    purpose?: string;
  }): Promise<AdminTemplatePreviewResult>;
  getProvidersHealth?(): Promise<AdminProvidersHealthResult>;
  updateProvidersPause?(input: {
    smsPaused?: boolean;
    emailPaused?: boolean;
    reason?: string;
  }): Promise<{ pauseState: AdminProvidersHealthResult['pauseState'] }>;
  getTimeSeriesMetrics?(days?: number): Promise<AdminTimeSeriesResult>;
  getCostAndQuotaEstimate?(): Promise<AdminCostEstimateResult>;
  getQueuesStatus?(): Promise<AdminQueueStatsResult>;
  controlQueues?(action: 'pause' | 'resume' | 'retry-failed' | 'clean-failed'): Promise<AdminQueueStatsResult>;
  getFeatureFlags?(): Promise<AdminFeatureFlagsResult>;
  updateFeatureFlags?(patch: Partial<Omit<AdminFeatureFlags, 'updatedAt' | 'updatedByAdminId'>>): Promise<AdminFeatureFlagsResult>;
  getObservabilityStatus?(): Promise<AdminObservabilityStatusResult>;
  getPostgresMonitoring?(window?: string): Promise<PostgresMonitoringResult>;
  cancelPostgresQuery?(pid: number, terminate?: boolean): Promise<{ pid: number; terminated: boolean; signaled: boolean }>;
  executePostgresSql?(params: { sql: string; allowWrite?: boolean; explain?: boolean }): Promise<PostgresSqlExecutionResult>;
  exportPostgresSnapshot?(params: { tables?: string[]; maskPii?: boolean }): Promise<PostgresSnapshotExportResult>;
  runPostgresMaintenance?(params: { action: "VACUUM_ANALYZE" | "ANALYZE"; tableName?: string }): Promise<{ operation: PostgresMonitoringResult["systemOperations"][number] }>;
  getPostgresSchemas?(): Promise<PostgresSchemasResult>;
  getPostgresRoles?(): Promise<PostgresRolesResult>;
  getPostgresConfig?(): Promise<PostgresDataApiConfigResult>;
  updatePostgresMasking?(params: { dataApiEnabled?: boolean; rules?: DataMaskingRule[] }): Promise<PostgresDataApiConfigResult>;
  createPostgresDataApiToken?(params: { label: string; allowedTables: string[]; readOnly?: boolean; ttlDays?: number }): Promise<{ token: string; metadata: ScopedDataApiToken }>;
  getRedisOverview?(): Promise<RedisOverviewResult>;
  updateRedisConfig?(evictionPolicy: string): Promise<{ evictionPolicy: string }>;
  getRedisSlowlog?(limit?: number): Promise<RedisSlowlogResult>;
  resetRedisSlowlog?(): Promise<{ reset: boolean }>;
  scanRedisKeys?(pattern?: string, limit?: number): Promise<RedisScanKeysResult>;
  inspectRedisKey?(key: string): Promise<RedisKeyInspectResult>;
  mutateRedisKey?(params: { key: string; action: "DEL" | "EXPIRE" | "PERSIST"; ttlSeconds?: number }): Promise<{ key: string; action: string; affected: number }>;
  executeRedisCli?(params: { command: string; allowWrite?: boolean }): Promise<RedisCliResult>;
  getRedisSecurity?(): Promise<RedisSecurityResult>;
}
