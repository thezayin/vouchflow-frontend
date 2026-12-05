import {
  BillingPlanCatalogItem,
  BulkDispatchPayload,
  BulkDispatchResponse,
  BillingPlanTier,
  BusinessAnalytics,
  BusinessFunnelAnalytics,
  BusinessSettings,
  CustomerItem,
  DashboardRepository,
  ManualDispatchInput,
  OutboundWebhookEvent,
  OutboundWebhookTestResult,
  PaginatedList,
  ReviewRequestItem,
  RotatedCredentials,
  SandboxTestInput,
  SandboxTestResult,
  SubscriptionSummary,
  TeamMemberItem,
  UpdateBusinessSettingsInput,
} from '@vouchflow/core-domain';
import { TokenStorage } from '../auth/TokenStorage';
import { ApiHttpError, parseApiError } from '../http/ApiErrorParser';

export class HttpDashboardRepository implements DashboardRepository {
  constructor(
    private readonly tokenStorage: TokenStorage = new TokenStorage()
  ) {}

  private async requestJson<T>(
    url: string,
    init: RequestInit = {}
  ): Promise<T> {
    const token = this.tokenStorage.getToken();
    if (!token) {
      throw new ApiHttpError(
        401,
        'UNAUTHENTICATED',
        'Your session has expired. Please sign in again.'
      );
    }

    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
      ...((init.headers as Record<string, string>) ?? {}),
    };

    if (init.body && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(url, {
      ...init,
      headers,
    });

    if (!response.ok) {
      throw await parseApiError(response);
    }

    return (await response.json()) as T;
  }

  async getSettings(businessId: string): Promise<BusinessSettings> {
    const res = await this.requestJson<{ business: BusinessSettings }>(
      `/api/businesses/${encodeURIComponent(businessId)}`
    );
    return res.business;
  }

  async updateSettings(
    businessId: string,
    payload: UpdateBusinessSettingsInput
  ): Promise<BusinessSettings> {
    const res = await this.requestJson<{ business: BusinessSettings }>(
      `/api/businesses/${encodeURIComponent(businessId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return res.business;
  }

  async rotateKeys(
    businessId: string,
    target: 'apiKey' | 'webhookSecret' | 'both'
  ): Promise<RotatedCredentials> {
    return this.requestJson<RotatedCredentials>(
      `/api/businesses/${encodeURIComponent(businessId)}/rotate-keys`,
      {
        method: 'POST',
        body: JSON.stringify({ target }),
      }
    );
  }

  async testOutboundWebhook(
    businessId: string,
    payload: { url?: string; event: OutboundWebhookEvent }
  ): Promise<OutboundWebhookTestResult> {
    return this.requestJson<OutboundWebhookTestResult>(
      `/api/businesses/${encodeURIComponent(businessId)}/webhooks/test`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  }

  async getFunnelAnalytics(
    businessId: string,
    days = 30
  ): Promise<BusinessFunnelAnalytics> {
    const query = new URLSearchParams({ days: String(days) });
    return this.requestJson<BusinessFunnelAnalytics>(
      `/api/businesses/${encodeURIComponent(businessId)}/analytics/funnel?${query.toString()}`
    );
  }

  async getAnalytics(businessId: string): Promise<BusinessAnalytics> {
    return this.requestJson<BusinessAnalytics>(
      `/api/businesses/${encodeURIComponent(businessId)}/analytics`
    );
  }

  async listRequests(
    businessId: string,
    page = 1,
    limit = 15
  ): Promise<PaginatedList<ReviewRequestItem>> {
    const query = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    return this.requestJson<PaginatedList<ReviewRequestItem>>(
      `/api/businesses/${encodeURIComponent(businessId)}/requests?${query.toString()}`
    );
  }

  async dispatchReview(
    payload: ManualDispatchInput
  ): Promise<{ requestId: string; status: string }> {
    return this.requestJson<{ requestId: string; status: string }>(
      '/api/reviews/dispatch',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  }

  async retryReviewRequest(requestId: string): Promise<{ message: string }> {
    return this.requestJson<{ message: string }>(
      `/api/reviews/${encodeURIComponent(requestId)}/retry`,
      {
        method: 'POST',
      }
    );
  }

  async runSandboxTest(
    businessId: string,
    payload: SandboxTestInput
  ): Promise<SandboxTestResult> {
    return this.requestJson<SandboxTestResult>(
      `/api/businesses/${encodeURIComponent(businessId)}/sandbox-test`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  }

  async listCustomers(
    businessId: string,
    params: {
      page?: number;
      limit?: number;
      search?: string;
      filter?: 'all' | 'subscribed' | 'opted_out';
    } = {}
  ): Promise<PaginatedList<CustomerItem>> {
    const query = new URLSearchParams({
      page: String(params.page ?? 1),
      limit: String(params.limit ?? 20),
    });
    if (params.search && params.search.trim()) {
      query.set('search', params.search.trim());
    }
    if (params.filter && params.filter !== 'all') {
      query.set('filter', params.filter);
    }

    return this.requestJson<PaginatedList<CustomerItem>>(
      `/api/businesses/${encodeURIComponent(businessId)}/customers?${query.toString()}`
    );
  }

  async updateCustomerPreferences(
    businessId: string,
    customerId: string,
    payload: { name?: string; smsOptedOut?: boolean; emailOptedOut?: boolean }
  ): Promise<CustomerItem> {
    const res = await this.requestJson<{ customer: CustomerItem }>(
      `/api/businesses/${encodeURIComponent(businessId)}/customers/${encodeURIComponent(customerId)}/preferences`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return res.customer;
  }

  async bulkDispatchReviews(
    businessId: string,
    payload: BulkDispatchPayload
  ): Promise<BulkDispatchResponse> {
    return this.requestJson<BulkDispatchResponse>(
      `/api/businesses/${encodeURIComponent(businessId)}/customers/bulk-dispatch`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
  }

  async getSubscription(businessId: string): Promise<SubscriptionSummary> {
    return this.requestJson<SubscriptionSummary>(
      `/api/businesses/${encodeURIComponent(businessId)}/subscription`
    );
  }

  async getBillingPlans(): Promise<BillingPlanCatalogItem[]> {
    const res = await this.requestJson<{ plans: BillingPlanCatalogItem[] }>(
      '/api/billing/plans'
    );
    return res.plans;
  }

  private async downloadAuthorizedFile(
    url: string,
    fallbackFilename: string
  ): Promise<void> {
    const token = this.tokenStorage.getToken();
    if (!token) {
      throw new ApiHttpError(
        401,
        "UNAUTHENTICATED",
        "Your session has expired. Please sign in again."
      );
    }

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      throw await parseApiError(response);
    }

    const blob = await response.blob();
    const disposition = response.headers.get("content-disposition") ?? "";
    const match = disposition.match(/filename="?([^"]+)"?/i);
    const filename = match?.[1] || fallbackFilename;

    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(objectUrl);
  }

  async createCheckoutSession(
    businessId: string,
    payload: { plan: BillingPlanTier; successUrl: string; cancelUrl: string }
  ): Promise<{ checkoutUrl: string | null; sessionId: string }> {
    return this.requestJson<{ checkoutUrl: string | null; sessionId: string }>(
      `/api/businesses/${encodeURIComponent(businessId)}/billing/checkout`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
  }

  async downloadRequestsCsv(businessId: string): Promise<void> {
    await this.downloadAuthorizedFile(
      `/api/businesses/${encodeURIComponent(businessId)}/reports/requests.csv`,
      `vouchflow-requests-${businessId}.csv`
    );
  }

  async downloadCustomersCsv(businessId: string): Promise<void> {
    await this.downloadAuthorizedFile(
      `/api/businesses/${encodeURIComponent(businessId)}/reports/customers.csv`,
      `vouchflow-customers-${businessId}.csv`
    );
  }

  async exportComplianceData(businessId: string): Promise<void> {
    await this.downloadAuthorizedFile(
      `/api/businesses/${encodeURIComponent(businessId)}/compliance/export`,
      `vouchflow-gdpr-export-${businessId}.json`
    );
  }

  async listTeamMembers(businessId: string): Promise<TeamMemberItem[]> {
    const data = await this.requestJson<{ items?: TeamMemberItem[] }>(
      `/api/businesses/${encodeURIComponent(businessId)}/team`
    );
    return data.items ?? [];
  }

  async inviteTeamMember(
    businessId: string,
    payload: { name: string; email: string }
  ): Promise<{ member: TeamMemberItem; message: string }> {
    return this.requestJson<{ member: TeamMemberItem; message: string }>(
      `/api/businesses/${encodeURIComponent(businessId)}/team/invite`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
  }

  async removeTeamMember(
    businessId: string,
    userId: string
  ): Promise<{ deletedUserId: string }> {
    return this.requestJson<{ deletedUserId: string }>(
      `/api/businesses/${encodeURIComponent(businessId)}/team/${encodeURIComponent(userId)}`,
      {
        method: "DELETE",
      }
    );
  }

  async deleteBusinessAccount(
    businessId: string,
    payload: { confirmBusinessName: string; password: string }
  ): Promise<void> {
    await this.requestJson<{ message?: string }>(
      `/api/businesses/${encodeURIComponent(businessId)}`,
      {
        method: "DELETE",
        body: JSON.stringify(payload),
      }
    );
  }
}
