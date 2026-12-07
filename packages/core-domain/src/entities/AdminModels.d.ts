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
    business: {
        id: string;
        name: string;
        cooldownDays: number;
    };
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
        business: {
            id: string;
            name: string;
        };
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
        business: {
            id: string;
            name: string;
        };
        customer: {
            id: string;
            name: string | null;
            email: string | null;
            phoneNumber: string | null;
        };
        latestLog: {
            eventType: string;
            errorMessage: string | null;
            createdAt: string;
        } | null;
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
        database: {
            ok: boolean;
            latencyMs: number;
        };
        redis: {
            ok: boolean;
        };
        resend: {
            configured: boolean;
            fromAddress: string;
        };
        twilio: {
            configured: boolean;
            fromNumber: string;
        };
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
        sentry: {
            configured: boolean;
            mode: string;
        };
        posthog: {
            configured: boolean;
            host: string;
        };
        openTelemetry: {
            configured: boolean;
            w3cTracePropagation: boolean;
        };
        telemetryLogIngest: {
            configured: boolean;
        };
    };
}
