export type DeliveryChannel = 'SMS' | 'EMAIL' | 'BOTH';
export type ReviewRequestStatus = 'QUEUED' | 'PROCESSING' | 'SENT' | 'FAILED' | 'DEAD_LETTER';
export type OutboundWebhookEvent = 'review.sent' | 'review.failed' | 'review.dead_letter' | 'customer.opted_out';
export type BillingPlanTier = 'INDIVIDUAL' | 'STARTER' | 'PRO' | 'AGENCY';
export interface BusinessSettings {
    id: string;
    name: string;
    reviewUrl: string;
    defaultChannel: DeliveryChannel;
    cooldownDays: number;
    messageTemplate: string;
    outboundWebhookUrl: string | null;
    outboundWebhookEvents: OutboundWebhookEvent[];
    apiKeyMasked: string;
    webhookSecretMasked: string;
    createdAt?: string;
    updatedAt?: string;
}
export interface UpdateBusinessSettingsInput {
    name?: string;
    reviewUrl?: string;
    defaultChannel?: DeliveryChannel;
    cooldownDays?: number;
    messageTemplate?: string;
    outboundWebhookUrl?: string | null;
    outboundWebhookEvents?: OutboundWebhookEvent[];
}
export interface RotatedCredentials {
    message: string;
    rotated: 'apiKey' | 'webhookSecret' | 'both';
    apiKey?: string;
    webhookSecret?: string;
    apiKeyMasked: string;
    webhookSecretMasked: string;
}
export interface OutboundWebhookTestResult {
    delivered: boolean;
    statusCode: number | null;
    event: OutboundWebhookEvent;
}
export interface BusinessAnalytics {
    businessId: string;
    businessName: string;
    totals: {
        requests: number;
        customers: number;
        deliveryRatePercent: number;
    };
    byStatus: Record<ReviewRequestStatus, number>;
    byChannel: Record<DeliveryChannel, number>;
    optOuts: {
        sms: number;
        email: number;
    };
}
export interface ReviewRequestItem {
    id: string;
    channel: DeliveryChannel;
    status: ReviewRequestStatus;
    attemptCount: number;
    scheduledFor: string;
    sentAt: string | null;
    lastError: string | null;
    createdAt: string;
    customer: {
        id: string;
        name: string | null;
        phoneNumber: string | null;
        email: string | null;
        smsOptedOut: boolean;
        emailOptedOut: boolean;
    };
}
export interface CustomerItem {
    id: string;
    name: string | null;
    phoneNumber: string | null;
    email: string | null;
    smsOptedOut: boolean;
    emailOptedOut: boolean;
    reviewRequestCount: number;
    createdAt: string;
    updatedAt: string;
}
export interface PaginatedList<T> {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    items: T[];
}
export interface ManualDispatchInput {
    businessId: string;
    customerName?: string;
    phoneNumber?: string;
    email?: string;
    channelOverride?: DeliveryChannel;
    delayMinutes?: number;
}
export interface SandboxTestInput {
    customerName?: string;
    phoneNumber?: string;
    email?: string;
    channel?: DeliveryChannel;
    sendLive: boolean;
}
export interface SandboxTestResult {
    sandbox: boolean;
    channel: DeliveryChannel;
    renderedMessage: string;
    dispatched: boolean;
    dispatchResults: Record<string, string>;
}
export interface SubscriptionSummary {
    businessId: string;
    plan: BillingPlanTier;
    status: 'TRIALING' | 'ACTIVE' | 'PAST_DUE' | 'CANCELED';
    monthlyLimit: number;
    isCustomLimit: boolean;
    usedThisPeriod: number;
    remainingThisPeriod: number;
    currentPeriodStart: string;
    currentPeriodEnd: string;
    stripeCustomerId: string | null;
}
export interface BillingPlanCatalogItem {
    plan: BillingPlanTier;
    name: string;
    monthlyLimit: number;
    priceMonthlyGbp?: number;
    description?: string;
}
export interface BulkRecipientInput {
    name?: string;
    phoneNumber?: string;
    email?: string;
    channelOverride?: DeliveryChannel;
}
export interface BulkDispatchPayload {
    recipients: BulkRecipientInput[];
    delayMinutes?: number;
}
export interface BulkDispatchRecipientResult {
    index: number;
    status: 'QUEUED' | 'SKIPPED_COOLDOWN' | 'FAILED';
    requestId?: string;
    code?: string;
    message?: string;
}
export interface BulkDispatchResponse {
    summary: {
        total: number;
        queued: number;
        skippedCooldown: number;
        failed: number;
    };
    results: BulkDispatchRecipientResult[];
}
export interface ChannelFunnelStats {
    total: number;
    sent: number;
    failed: number;
    deliveryRatePercent: number;
}
export interface DailyFunnelPoint {
    date: string;
    total: number;
    sent: number;
    failed: number;
}
export interface BusinessFunnelAnalytics {
    businessId: string;
    windowDays: number;
    since: string;
    funnel: {
        totalDispatched: number;
        inFlight: number;
        delivered: number;
        failedOrDeadLetter: number;
        optedOutCustomers: number;
        deliveryConversionPercent: number;
        averageLatencySeconds: number;
    };
    channelBreakdown: Record<DeliveryChannel, ChannelFunnelStats>;
    peakHoursUtc: Array<{
        hourUtc: number;
        sentCount: number;
    }>;
    dailySeries: DailyFunnelPoint[];
}
export interface TeamMemberItem {
    id: string;
    name: string | null;
    email: string;
    role: "OWNER" | "STAFF" | "SUPER_ADMIN";
    isVerified: boolean;
    isSuspended?: boolean;
    suspendedReason?: string | null;
    lastLoginAt?: string | null;
    lastLoginIp?: string | null;
    lastLoginCountry?: string | null;
    lastLoginCity?: string | null;
    createdAt?: string;
}
