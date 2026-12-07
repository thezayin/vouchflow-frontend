import type { AdminObservabilityStatusResult } from '@vouchflow/core-domain';
import type { AdminCostEstimateResult, AdminFeatureFlags, AdminFeatureFlagsResult, AdminQueueStatsResult, AdminTimeSeriesResult } from '@vouchflow/core-domain';
import type { AdminAuthTimelineResult, AdminDispatchesResult, AdminProvidersHealthResult, AdminRuntimeErrorsResult, AdminTemplatePreviewResult } from '@vouchflow/core-domain';
import type { AdminCustomerLookupResult, AdminRetentionCleanupResult, AdminTableBrowseResult } from '@vouchflow/core-domain';
import { AccessBlockRuleRow, AccessBlockType, AdminAuditLogRow, AdminBusinessRow, AdminDeadLetterRow, AdminOverview, AdminRepository, UpdateTenantSubscriptionInput } from '@vouchflow/core-domain';
import { TokenStorage } from '../auth/TokenStorage';
export declare class HttpAdminRepository implements AdminRepository {
    private readonly tokenStorage;
    private readonly baseUrl;
    constructor(tokenStorage: TokenStorage, baseUrl?: string);
    private authHeaders;
    private requestJson;
    getOverview(): Promise<AdminOverview>;
    listBusinesses(): Promise<AdminBusinessRow[]>;
    listDeadLetters(): Promise<AdminDeadLetterRow[]>;
    listAuditLogs(params?: {
        eventType?: string;
        limit?: number;
    }): Promise<AdminAuditLogRow[]>;
    listAccessRules(): Promise<AccessBlockRuleRow[]>;
    upsertAccessRule(input: {
        type: AccessBlockType;
        value: string;
        countryCode?: string;
        reason?: string;
        expiresInHours?: number;
    }): Promise<AccessBlockRuleRow>;
    deleteAccessRule(ruleId: string): Promise<{
        deletedId: string;
    }>;
    updateBusinessSuspension(businessId: string, input: {
        isSuspended: boolean;
        reason?: string;
    }): Promise<{
        id: string;
        isSuspended: boolean;
        suspendedReason: string | null;
    }>;
    updateUserSuspension(userId: string, input: {
        isSuspended: boolean;
        reason?: string;
        revokeSessions?: boolean;
    }): Promise<{
        id: string;
        isSuspended: boolean;
        suspendedReason: string | null;
    }>;
    replayDeadLetter(requestId: string): Promise<{
        replayedId: string;
        status: string;
    }>;
    replayDeadLettersBulk(requestIds: string[]): Promise<{
        replayedCount: number;
    }>;
    updateBusinessSubscription(input: UpdateTenantSubscriptionInput): Promise<AdminBusinessRow>;
    bulkUpdateBusinessLimits(params: {
        businessIds: string[];
        monthlyLimit: number;
    }): Promise<{
        updatedCount: number;
    }>;
    browseTable(params: {
        table: string;
        q?: string;
        page?: number;
        pageSize?: number;
    }): Promise<AdminTableBrowseResult>;
    lookupCustomer(q: string): Promise<AdminCustomerLookupResult>;
    revokeUserSessions(userId: string): Promise<{
        user: {
            id: string;
            email: string;
            tokenVersion: number;
            businessId: string | null;
        };
    }>;
    runRetentionCleanup(params: {
        dryRun: boolean;
        olderThanDays?: number;
    }): Promise<AdminRetentionCleanupResult>;
    getRuntimeErrors(limit?: number): Promise<AdminRuntimeErrorsResult>;
    getAuthTimeline(params?: {
        q?: string;
        limit?: number;
    }): Promise<AdminAuthTimelineResult>;
    listDispatches(params?: {
        status?: string;
        channel?: string;
        q?: string;
        limit?: number;
    }): Promise<AdminDispatchesResult>;
    previewTemplate(input: {
        kind?: 'REVIEW_REQUEST' | 'OTP_VERIFY';
        businessName?: string;
        customerName?: string;
        reviewUrl?: string;
        template?: string;
        purpose?: string;
    }): Promise<AdminTemplatePreviewResult>;
    getProvidersHealth(): Promise<AdminProvidersHealthResult>;
    updateProvidersPause(input: {
        smsPaused?: boolean;
        emailPaused?: boolean;
        reason?: string;
    }): Promise<{
        pauseState: AdminProvidersHealthResult['pauseState'];
    }>;
    getTimeSeriesMetrics(days?: number): Promise<AdminTimeSeriesResult>;
    getCostAndQuotaEstimate(): Promise<AdminCostEstimateResult>;
    getQueuesStatus(): Promise<AdminQueueStatsResult>;
    controlQueues(action: 'pause' | 'resume' | 'retry-failed' | 'clean-failed'): Promise<AdminQueueStatsResult>;
    getFeatureFlags(): Promise<AdminFeatureFlagsResult>;
    updateFeatureFlags(patch: Partial<Omit<AdminFeatureFlags, 'updatedAt' | 'updatedByAdminId'>>): Promise<AdminFeatureFlagsResult>;
    getObservabilityStatus(): Promise<AdminObservabilityStatusResult>;
}
