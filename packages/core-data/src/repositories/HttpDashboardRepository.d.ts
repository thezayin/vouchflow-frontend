import { BillingPlanCatalogItem, BulkDispatchPayload, BulkDispatchResponse, BillingPlanTier, BusinessAnalytics, BusinessFunnelAnalytics, BusinessSettings, CustomerItem, DashboardRepository, ManualDispatchInput, OutboundWebhookEvent, OutboundWebhookTestResult, PaginatedList, ReviewRequestItem, RotatedCredentials, SandboxTestInput, SandboxTestResult, SubscriptionSummary, TeamMemberItem, UpdateBusinessSettingsInput } from '@vouchflow/core-domain';
import { TokenStorage } from '../auth/TokenStorage';
export declare class HttpDashboardRepository implements DashboardRepository {
    private readonly tokenStorage;
    constructor(tokenStorage?: TokenStorage);
    private requestJson;
    getSettings(businessId: string): Promise<BusinessSettings>;
    updateSettings(businessId: string, payload: UpdateBusinessSettingsInput): Promise<BusinessSettings>;
    rotateKeys(businessId: string, target: 'apiKey' | 'webhookSecret' | 'both'): Promise<RotatedCredentials>;
    testOutboundWebhook(businessId: string, payload: {
        url?: string;
        event: OutboundWebhookEvent;
    }): Promise<OutboundWebhookTestResult>;
    getFunnelAnalytics(businessId: string, days?: number): Promise<BusinessFunnelAnalytics>;
    getAnalytics(businessId: string): Promise<BusinessAnalytics>;
    listRequests(businessId: string, page?: number, limit?: number): Promise<PaginatedList<ReviewRequestItem>>;
    dispatchReview(payload: ManualDispatchInput): Promise<{
        requestId: string;
        status: string;
    }>;
    retryReviewRequest(requestId: string): Promise<{
        message: string;
    }>;
    runSandboxTest(businessId: string, payload: SandboxTestInput): Promise<SandboxTestResult>;
    listCustomers(businessId: string, params?: {
        page?: number;
        limit?: number;
        search?: string;
        filter?: 'all' | 'subscribed' | 'opted_out';
    }): Promise<PaginatedList<CustomerItem>>;
    updateCustomerPreferences(businessId: string, customerId: string, payload: {
        name?: string;
        smsOptedOut?: boolean;
        emailOptedOut?: boolean;
    }): Promise<CustomerItem>;
    bulkDispatchReviews(businessId: string, payload: BulkDispatchPayload): Promise<BulkDispatchResponse>;
    getSubscription(businessId: string): Promise<SubscriptionSummary>;
    getBillingPlans(): Promise<BillingPlanCatalogItem[]>;
    private downloadAuthorizedFile;
    createCheckoutSession(businessId: string, payload: {
        plan: BillingPlanTier;
        successUrl: string;
        cancelUrl: string;
    }): Promise<{
        checkoutUrl: string | null;
        sessionId: string;
    }>;
    downloadRequestsCsv(businessId: string): Promise<void>;
    downloadCustomersCsv(businessId: string): Promise<void>;
    exportComplianceData(businessId: string): Promise<void>;
    listTeamMembers(businessId: string): Promise<TeamMemberItem[]>;
    inviteTeamMember(businessId: string, payload: {
        name: string;
        email: string;
    }): Promise<{
        member: TeamMemberItem;
        message: string;
    }>;
    removeTeamMember(businessId: string, userId: string): Promise<{
        deletedUserId: string;
    }>;
    deleteBusinessAccount(businessId: string, payload: {
        confirmBusinessName: string;
        password: string;
    }): Promise<void>;
}
