import { createW3CTraceparent } from '../telemetry/TelemetryReporter';
import { parseApiError } from '../http/ApiErrorParser';
export class HttpAdminRepository {
    tokenStorage;
    baseUrl;
    constructor(tokenStorage, baseUrl = '') {
        this.tokenStorage = tokenStorage;
        this.baseUrl = baseUrl.replace(/\/+$/, '');
    }
    authHeaders() {
        const token = this.tokenStorage.getToken();
        return {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        };
    }
    async requestJson(path, init) {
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
        return (await response.json());
    }
    async getOverview() {
        const data = await this.requestJson('/api/admin/overview');
        const totals = data.totals ?? data;
        return {
            totalBusinesses: Number(totals.totalBusinesses ?? data.totalBusinesses ?? 0),
            activeSubscriptions: Number(totals.activeSubscriptions ?? data.activeSubscriptions ?? 0),
            totalRequests: Number(totals.totalRequests ?? data.totalRequests ?? 0),
            deadLetterCount: Number(totals.deadLetterCount ?? data.deadLetterCount ?? 0),
            deliveryRatePercent: Number(totals.deliveryRatePercent ?? data.deliveryRatePercent ?? 0),
        };
    }
    async listBusinesses() {
        const data = await this.requestJson('/api/admin/businesses');
        if (Array.isArray(data))
            return data;
        return data.businesses ?? data.items ?? [];
    }
    async listDeadLetters() {
        const data = await this.requestJson('/api/admin/dead-letters');
        if (Array.isArray(data))
            return data;
        return data.deadLetters ?? data.items ?? [];
    }
    async listAuditLogs(params) {
        const search = new URLSearchParams();
        if (params?.eventType)
            search.set('eventType', params.eventType);
        if (params?.limit)
            search.set('limit', String(params.limit));
        const qs = search.toString();
        const data = await this.requestJson(`/api/admin/audit-logs${qs ? `?${qs}` : ''}`);
        if (Array.isArray(data))
            return data;
        return data.items ?? [];
    }
    async listAccessRules() {
        const data = await this.requestJson("/api/admin/access-rules");
        return data.items ?? [];
    }
    async upsertAccessRule(input) {
        const data = await this.requestJson("/api/admin/access-rules", {
            method: "POST",
            headers: {
                traceparent: createW3CTraceparent(), "Content-Type": "application/json"
            },
            body: JSON.stringify(input),
        });
        return data.rule;
    }
    async deleteAccessRule(ruleId) {
        return this.requestJson(`/api/admin/access-rules/${encodeURIComponent(ruleId)}`, { method: "DELETE" });
    }
    async updateBusinessSuspension(businessId, input) {
        const data = await this.requestJson(`/api/admin/businesses/${encodeURIComponent(businessId)}/suspension`, {
            method: "PATCH",
            headers: {
                traceparent: createW3CTraceparent(), "Content-Type": "application/json"
            },
            body: JSON.stringify(input),
        });
        return data.business;
    }
    async updateUserSuspension(userId, input) {
        const data = await this.requestJson(`/api/admin/users/${encodeURIComponent(userId)}/suspension`, {
            method: "PATCH",
            headers: {
                traceparent: createW3CTraceparent(), "Content-Type": "application/json"
            },
            body: JSON.stringify(input),
        });
        return data.user;
    }
    async replayDeadLetter(requestId) {
        const res = await this.requestJson(`/api/admin/dead-letters/${encodeURIComponent(requestId)}/replay`, {
            method: 'POST',
        });
        return {
            replayedId: res.replayedId ?? res.requestId ?? requestId,
            status: res.status ?? 'QUEUED',
        };
    }
    async replayDeadLettersBulk(requestIds) {
        const res = await this.requestJson('/api/admin/dead-letters/replay-bulk', {
            method: 'POST',
            body: JSON.stringify({ requestIds }),
        });
        return { replayedCount: Number(res.replayedCount ?? requestIds.length) };
    }
    async updateBusinessSubscription(input) {
        const payload = {
            plan: input.plan,
            monthlyLimit: input.monthlyLimit,
            isCustomLimit: input.isCustomLimit ?? true,
        };
        const res = await this.requestJson(`/api/admin/businesses/${encodeURIComponent(input.businessId)}/subscription`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
        });
        return (res.business ?? res);
    }
    async bulkUpdateBusinessLimits(params) {
        const res = await this.requestJson('/api/admin/businesses/bulk-limits', {
            method: 'PATCH',
            body: JSON.stringify(params),
        });
        return { updatedCount: Number(res.updatedCount ?? params.businessIds.length) };
    }
    async browseTable(params) {
        const qs = new URLSearchParams();
        if (params.q)
            qs.set('q', params.q);
        if (params.page)
            qs.set('page', String(params.page));
        if (params.pageSize)
            qs.set('pageSize', String(params.pageSize));
        const suffix = qs.toString() ? `?${qs.toString()}` : '';
        return this.requestJson(`/api/admin/tables/${encodeURIComponent(params.table)}${suffix}`);
    }
    async lookupCustomer(q) {
        return this.requestJson(`/api/admin/customers/lookup?q=${encodeURIComponent(q)}`);
    }
    async revokeUserSessions(userId) {
        return this.requestJson(`/api/admin/users/${encodeURIComponent(userId)}/revoke-sessions`, { method: 'POST' });
    }
    async runRetentionCleanup(params) {
        return this.requestJson('/api/admin/retention/cleanup', {
            method: 'POST',
            body: JSON.stringify(params),
        });
    }
    async getRuntimeErrors(limit = 50) {
        return this.requestJson(`/api/admin/errors?limit=${limit}`);
    }
    async getAuthTimeline(params) {
        const qs = new URLSearchParams();
        if (params?.q)
            qs.set('q', params.q);
        if (params?.limit)
            qs.set('limit', String(params.limit));
        const suffix = qs.toString() ? `?${qs.toString()}` : '';
        return this.requestJson(`/api/admin/auth-timeline${suffix}`);
    }
    async listDispatches(params) {
        const qs = new URLSearchParams();
        if (params?.status)
            qs.set('status', params.status);
        if (params?.channel)
            qs.set('channel', params.channel);
        if (params?.q)
            qs.set('q', params.q);
        if (params?.limit)
            qs.set('limit', String(params.limit));
        const suffix = qs.toString() ? `?${qs.toString()}` : '';
        return this.requestJson(`/api/admin/dispatches${suffix}`);
    }
    async previewTemplate(input) {
        return this.requestJson('/api/admin/templates/preview', {
            method: 'POST',
            body: JSON.stringify(input),
        });
    }
    async getProvidersHealth() {
        return this.requestJson('/api/admin/providers/health');
    }
    async updateProvidersPause(input) {
        return this.requestJson('/api/admin/providers/pause', {
            method: 'POST',
            body: JSON.stringify(input),
        });
    }
    async getTimeSeriesMetrics(days = 14) {
        return this.requestJson(`/api/admin/metrics/timeseries?days=${days}`);
    }
    async getCostAndQuotaEstimate() {
        return this.requestJson('/api/admin/costs/estimate');
    }
    async getQueuesStatus() {
        return this.requestJson('/api/admin/queues/stats');
    }
    async controlQueues(action) {
        return this.requestJson('/api/admin/queues/action', {
            method: 'POST',
            body: JSON.stringify({ action }),
        });
    }
    async getFeatureFlags() {
        return this.requestJson('/api/admin/feature-flags');
    }
    async updateFeatureFlags(patch) {
        return this.requestJson('/api/admin/feature-flags', {
            method: 'POST',
            body: JSON.stringify(patch),
        });
    }
    async getObservabilityStatus() {
        return this.requestJson('/api/admin/observability/status');
    }
}
