import type {
  RedisCliResult,
  RedisKeyInspectResult,
  RedisOverviewResult,
  RedisScanKeysResult,
  RedisSecurityResult,
  RedisSlowlogResult,
} from "@vouchflow/core-domain";
import type {
  DataMaskingRule,
  PostgresDataApiConfigResult,
  PostgresMonitoringResult,
  PostgresRolesResult,
  PostgresSchemasResult,
  PostgresSnapshotExportResult,
  PostgresSqlExecutionResult,
  ScopedDataApiToken,
} from "@vouchflow/core-domain";
import { createW3CTraceparent } from '../telemetry/TelemetryReporter';
import type { AdminObservabilityStatusResult } from '@vouchflow/core-domain';
import type { AdminCostEstimateResult, AdminFeatureFlags, AdminFeatureFlagsResult, AdminQueueStatsResult, AdminTimeSeriesResult } from '@vouchflow/core-domain';
import type { AdminAuthTimelineResult, AdminDispatchesResult, AdminProvidersHealthResult, AdminRuntimeErrorsResult, AdminTemplatePreviewResult } from '@vouchflow/core-domain';
import type { AdminCustomerLookupResult, AdminRetentionCleanupResult, AdminTableBrowseResult } from '@vouchflow/core-domain';
import {
  AccessBlockRuleRow,
  AccessBlockType,
  AdminAuditLogRow,
  AdminBusinessRow,
  AdminDeadLetterRow,
  AdminOverview,
  AdminRepository,
  UpdateTenantSubscriptionInput,
} from '@vouchflow/core-domain';
import { TokenStorage } from '../auth/TokenStorage';
import { parseApiError } from '../http/ApiErrorParser';

export class HttpAdminRepository implements AdminRepository {
  private readonly baseUrl: string;

  constructor(
    private readonly tokenStorage: TokenStorage,
    baseUrl = ''
  ) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  private authHeaders(): Record<string, string> {
    const token = this.tokenStorage.getToken();
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  private async requestJson<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: {
          traceparent: createW3CTraceparent(),
        ...this.authHeaders(),
        ...(init?.headers ?? {}),
      },
    });
    if (!response.ok) {
      throw await parseApiError(response);
    }
    return (await response.json()) as T;
  }

  async getOverview(): Promise<AdminOverview> {
    const data = await this.requestJson<Record<string, unknown>>('/api/admin/overview');
    const totals = (data.totals as Record<string, unknown> | undefined) ?? data;
    return {
      totalBusinesses: Number(totals.totalBusinesses ?? data.totalBusinesses ?? 0),
      activeSubscriptions: Number(
        totals.activeSubscriptions ?? data.activeSubscriptions ?? 0
      ),
      totalRequests: Number(totals.totalRequests ?? data.totalRequests ?? 0),
      deadLetterCount: Number(totals.deadLetterCount ?? data.deadLetterCount ?? 0),
      deliveryRatePercent: Number(
        totals.deliveryRatePercent ?? data.deliveryRatePercent ?? 0
      ),
    };
  }

  async listBusinesses(): Promise<AdminBusinessRow[]> {
    const data = await this.requestJson<
      { businesses?: AdminBusinessRow[]; items?: AdminBusinessRow[] } | AdminBusinessRow[]
    >('/api/admin/businesses');
    if (Array.isArray(data)) return data;
    return data.businesses ?? data.items ?? [];
  }

  async listDeadLetters(): Promise<AdminDeadLetterRow[]> {
    const data = await this.requestJson<
      | { deadLetters?: AdminDeadLetterRow[]; items?: AdminDeadLetterRow[] }
      | AdminDeadLetterRow[]
    >('/api/admin/dead-letters');
    if (Array.isArray(data)) return data;
    return data.deadLetters ?? data.items ?? [];
  }

  async listAuditLogs(params?: {
    eventType?: string;
    limit?: number;
  }): Promise<AdminAuditLogRow[]> {
    const search = new URLSearchParams();
    if (params?.eventType) search.set('eventType', params.eventType);
    if (params?.limit) search.set('limit', String(params.limit));
    const qs = search.toString();
    const data = await this.requestJson<
      { items?: AdminAuditLogRow[] } | AdminAuditLogRow[]
    >(`/api/admin/audit-logs${qs ? `?${qs}` : ''}`);
    if (Array.isArray(data)) return data;
    return data.items ?? [];
  }

  async listAccessRules(): Promise<AccessBlockRuleRow[]> {
    const data = await this.requestJson<{ items?: AccessBlockRuleRow[] }>(
      "/api/admin/access-rules"
    );
    return data.items ?? [];
  }

  async upsertAccessRule(input: {
    type: AccessBlockType;
    value: string;
    countryCode?: string;
    reason?: string;
    expiresInHours?: number;
  }): Promise<AccessBlockRuleRow> {
    const data = await this.requestJson<{ rule: AccessBlockRuleRow }>(
      "/api/admin/access-rules",
      {
        method: "POST",
        headers: {
          traceparent: createW3CTraceparent(), "Content-Type": "application/json" },
        body: JSON.stringify(input),
      }
    );
    return data.rule;
  }

  async deleteAccessRule(ruleId: string): Promise<{ deletedId: string }> {
    return this.requestJson<{ deletedId: string }>(
      `/api/admin/access-rules/${encodeURIComponent(ruleId)}`,
      { method: "DELETE" }
    );
  }

  async updateBusinessSuspension(
    businessId: string,
    input: { isSuspended: boolean; reason?: string }
  ): Promise<{ id: string; isSuspended: boolean; suspendedReason: string | null }> {
    const data = await this.requestJson<{
      business: { id: string; isSuspended: boolean; suspendedReason: string | null };
    }>(`/api/admin/businesses/${encodeURIComponent(businessId)}/suspension`, {
      method: "PATCH",
      headers: {
          traceparent: createW3CTraceparent(), "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    return data.business;
  }

  async updateUserSuspension(
    userId: string,
    input: { isSuspended: boolean; reason?: string; revokeSessions?: boolean }
  ): Promise<{ id: string; isSuspended: boolean; suspendedReason: string | null }> {
    const data = await this.requestJson<{
      user: { id: string; isSuspended: boolean; suspendedReason: string | null };
    }>(`/api/admin/users/${encodeURIComponent(userId)}/suspension`, {
      method: "PATCH",
      headers: {
          traceparent: createW3CTraceparent(), "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    return data.user;
  }

  async replayDeadLetter(
    requestId: string
  ): Promise<{ replayedId: string; status: string }> {
    const res = await this.requestJson<{
      replayedId?: string;
      requestId?: string;
      status?: string;
    }>(`/api/admin/dead-letters/${encodeURIComponent(requestId)}/replay`, {
      method: 'POST',
    });
    return {
      replayedId: res.replayedId ?? res.requestId ?? requestId,
      status: res.status ?? 'QUEUED',
    };
  }

  async replayDeadLettersBulk(
    requestIds: string[]
  ): Promise<{ replayedCount: number }> {
    const res = await this.requestJson<{ replayedCount?: number }>(
      '/api/admin/dead-letters/replay-bulk',
      {
        method: 'POST',
        body: JSON.stringify({ requestIds }),
      }
    );
    return { replayedCount: Number(res.replayedCount ?? requestIds.length) };
  }

  async updateBusinessSubscription(
    input: UpdateTenantSubscriptionInput
  ): Promise<AdminBusinessRow> {
    const payload = {
      plan: input.plan,
      monthlyLimit: input.monthlyLimit,
      isCustomLimit: input.isCustomLimit ?? true,
    };
    const res = await this.requestJson<
      { business?: AdminBusinessRow } & Partial<AdminBusinessRow>
    >(
      `/api/admin/businesses/${encodeURIComponent(input.businessId)}/subscription`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return (res.business ?? res) as AdminBusinessRow;
  }

  async bulkUpdateBusinessLimits(params: {
    businessIds: string[];
    monthlyLimit: number;
  }): Promise<{ updatedCount: number }> {
    const res = await this.requestJson<{ updatedCount?: number }>(
      '/api/admin/businesses/bulk-limits',
      {
        method: 'PATCH',
        body: JSON.stringify(params),
      }
    );
    return { updatedCount: Number(res.updatedCount ?? params.businessIds.length) };
  }

  async browseTable(params: {
    table: string;
    q?: string;
    page?: number;
    pageSize?: number;
  }): Promise<AdminTableBrowseResult> {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.page) qs.set('page', String(params.page));
    if (params.pageSize) qs.set('pageSize', String(params.pageSize));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return this.requestJson<AdminTableBrowseResult>(
      `/api/admin/tables/${encodeURIComponent(params.table)}${suffix}`
    );
  }

  async lookupCustomer(q: string): Promise<AdminCustomerLookupResult> {
    return this.requestJson<AdminCustomerLookupResult>(
      `/api/admin/customers/lookup?q=${encodeURIComponent(q)}`
    );
  }

  async revokeUserSessions(userId: string): Promise<{
    user: { id: string; email: string; tokenVersion: number; businessId: string | null };
  }> {
    return this.requestJson(
      `/api/admin/users/${encodeURIComponent(userId)}/revoke-sessions`,
      { method: 'POST' }
    );
  }

  async runRetentionCleanup(params: {
    dryRun: boolean;
    olderThanDays?: number;
  }): Promise<AdminRetentionCleanupResult> {
    return this.requestJson<AdminRetentionCleanupResult>(
      '/api/admin/retention/cleanup',
      {
        method: 'POST',
        body: JSON.stringify(params),
      }
    );
  }

  async getRuntimeErrors(limit = 50): Promise<AdminRuntimeErrorsResult> {
    return this.requestJson<AdminRuntimeErrorsResult>(`/api/admin/errors?limit=${limit}`);
  }

  async getAuthTimeline(params?: { q?: string; limit?: number }): Promise<AdminAuthTimelineResult> {
    const qs = new URLSearchParams();
    if (params?.q) qs.set('q', params.q);
    if (params?.limit) qs.set('limit', String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return this.requestJson<AdminAuthTimelineResult>(`/api/admin/auth-timeline${suffix}`);
  }

  async listDispatches(params?: {
    status?: string;
    channel?: string;
    q?: string;
    limit?: number;
  }): Promise<AdminDispatchesResult> {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.channel) qs.set('channel', params.channel);
    if (params?.q) qs.set('q', params.q);
    if (params?.limit) qs.set('limit', String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return this.requestJson<AdminDispatchesResult>(`/api/admin/dispatches${suffix}`);
  }

  async previewTemplate(input: {
    kind?: 'REVIEW_REQUEST' | 'OTP_VERIFY';
    businessName?: string;
    customerName?: string;
    reviewUrl?: string;
    template?: string;
    purpose?: string;
  }): Promise<AdminTemplatePreviewResult> {
    return this.requestJson<AdminTemplatePreviewResult>('/api/admin/templates/preview', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async getProvidersHealth(): Promise<AdminProvidersHealthResult> {
    return this.requestJson<AdminProvidersHealthResult>('/api/admin/providers/health');
  }

  async updateProvidersPause(input: {
    smsPaused?: boolean;
    emailPaused?: boolean;
    reason?: string;
  }): Promise<{ pauseState: AdminProvidersHealthResult['pauseState'] }> {
    return this.requestJson('/api/admin/providers/pause', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async getTimeSeriesMetrics(days = 14): Promise<AdminTimeSeriesResult> {
    return this.requestJson<AdminTimeSeriesResult>(`/api/admin/metrics/timeseries?days=${days}`);
  }

  async getCostAndQuotaEstimate(): Promise<AdminCostEstimateResult> {
    return this.requestJson<AdminCostEstimateResult>('/api/admin/costs/estimate');
  }

  async getQueuesStatus(): Promise<AdminQueueStatsResult> {
    return this.requestJson<AdminQueueStatsResult>('/api/admin/queues/stats');
  }

  async controlQueues(
    action: 'pause' | 'resume' | 'retry-failed' | 'clean-failed'
  ): Promise<AdminQueueStatsResult> {
    return this.requestJson<AdminQueueStatsResult>('/api/admin/queues/action', {
      method: 'POST',
      body: JSON.stringify({ action }),
    });
  }

  async getFeatureFlags(): Promise<AdminFeatureFlagsResult> {
    return this.requestJson<AdminFeatureFlagsResult>('/api/admin/feature-flags');
  }

  async updateFeatureFlags(
    patch: Partial<Omit<AdminFeatureFlags, 'updatedAt' | 'updatedByAdminId'>>
  ): Promise<AdminFeatureFlagsResult> {
    return this.requestJson<AdminFeatureFlagsResult>('/api/admin/feature-flags', {
      method: 'POST',
      body: JSON.stringify(patch),
    });
  }

  async getObservabilityStatus(): Promise<AdminObservabilityStatusResult> {
    return this.requestJson<AdminObservabilityStatusResult>('/api/admin/observability/status');
  }

  async getPostgresMonitoring(window = "1h"): Promise<PostgresMonitoringResult> {
    return this.requestJson<PostgresMonitoringResult>(`/api/admin/db/monitoring?window=${encodeURIComponent(window)}`);
  }

  async cancelPostgresQuery(pid: number, terminate = false): Promise<{ pid: number; terminated: boolean; signaled: boolean }> {
    return this.requestJson(`/api/admin/db/queries/${pid}/cancel`, {
      method: "POST",
      body: JSON.stringify({ terminate }),
    });
  }

  async executePostgresSql(params: { sql: string; allowWrite?: boolean; explain?: boolean }): Promise<PostgresSqlExecutionResult> {
    return this.requestJson<PostgresSqlExecutionResult>("/api/admin/db/sql", {
      method: "POST",
      body: JSON.stringify(params),
    });
  }

  async exportPostgresSnapshot(params: { tables?: string[]; maskPii?: boolean }): Promise<PostgresSnapshotExportResult> {
    return this.requestJson<PostgresSnapshotExportResult>("/api/admin/db/snapshots/export", {
      method: "POST",
      body: JSON.stringify(params),
    });
  }

  async runPostgresMaintenance(params: { action: "VACUUM_ANALYZE" | "ANALYZE"; tableName?: string }): Promise<{ operation: PostgresMonitoringResult["systemOperations"][number] }> {
    return this.requestJson("/api/admin/db/maintenance", {
      method: "POST",
      body: JSON.stringify(params),
    });
  }

  async getPostgresSchemas(): Promise<PostgresSchemasResult> {
    return this.requestJson<PostgresSchemasResult>("/api/admin/db/schemas");
  }

  async getPostgresRoles(): Promise<PostgresRolesResult> {
    return this.requestJson<PostgresRolesResult>("/api/admin/db/roles");
  }

  async getPostgresConfig(): Promise<PostgresDataApiConfigResult> {
    return this.requestJson<PostgresDataApiConfigResult>("/api/admin/db/config");
  }

  async updatePostgresMasking(params: { dataApiEnabled?: boolean; rules?: DataMaskingRule[] }): Promise<PostgresDataApiConfigResult> {
    return this.requestJson<PostgresDataApiConfigResult>("/api/admin/db/masking", {
      method: "PATCH",
      body: JSON.stringify(params),
    });
  }

  async createPostgresDataApiToken(params: { label: string; allowedTables: string[]; readOnly?: boolean; ttlDays?: number }): Promise<{ token: string; metadata: ScopedDataApiToken }> {
    return this.requestJson("/api/admin/db/data-api/tokens", {
      method: "POST",
      body: JSON.stringify(params),
    });
  }

  async getRedisOverview(): Promise<RedisOverviewResult> {
    return this.requestJson<RedisOverviewResult>("/api/admin/redis/overview");
  }

  async updateRedisConfig(evictionPolicy: string): Promise<{ evictionPolicy: string }> {
    return this.requestJson("/api/admin/redis/config", {
      method: "PATCH",
      body: JSON.stringify({ evictionPolicy }),
    });
  }

  async getRedisSlowlog(limit = 25): Promise<RedisSlowlogResult> {
    return this.requestJson<RedisSlowlogResult>(`/api/admin/redis/slowlog?limit=${limit}`);
  }

  async resetRedisSlowlog(): Promise<{ reset: boolean }> {
    return this.requestJson("/api/admin/redis/slowlog/reset", { method: "POST" });
  }

  async scanRedisKeys(pattern = "*", limit = 60): Promise<RedisScanKeysResult> {
    return this.requestJson<RedisScanKeysResult>(`/api/admin/redis/keys?pattern=${encodeURIComponent(pattern)}&limit=${limit}`);
  }

  async inspectRedisKey(key: string): Promise<RedisKeyInspectResult> {
    return this.requestJson<RedisKeyInspectResult>("/api/admin/redis/keys/inspect", {
      method: "POST",
      body: JSON.stringify({ key }),
    });
  }

  async mutateRedisKey(params: { key: string; action: "DEL" | "EXPIRE" | "PERSIST"; ttlSeconds?: number }): Promise<{ key: string; action: string; affected: number }> {
    return this.requestJson("/api/admin/redis/keys/mutate", {
      method: "POST",
      body: JSON.stringify(params),
    });
  }

  async executeRedisCli(params: { command: string; allowWrite?: boolean }): Promise<RedisCliResult> {
    return this.requestJson<RedisCliResult>("/api/admin/redis/cli", {
      method: "POST",
      body: JSON.stringify(params),
    });
  }

  async getRedisSecurity(): Promise<RedisSecurityResult> {
    return this.requestJson<RedisSecurityResult>("/api/admin/redis/security");
  }
}
