import { TokenStorage } from '../auth/TokenStorage';
import { ApiHttpError, parseApiError } from '../http/ApiErrorParser';
export class HttpDashboardRepository {
    tokenStorage;
    constructor(tokenStorage = new TokenStorage()) {
        this.tokenStorage = tokenStorage;
    }
    async requestJson(url, init = {}) {
        const token = this.tokenStorage.getToken();
        if (!token) {
            throw new ApiHttpError(401, 'UNAUTHENTICATED', 'Your session has expired. Please sign in again.');
        }
        const headers = {
            Authorization: `Bearer ${token}`,
            ...(init.headers ?? {}),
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
        return (await response.json());
    }
    async getSettings(businessId) {
        const res = await this.requestJson(`/api/businesses/${encodeURIComponent(businessId)}`);
        return res.business;
    }
    async updateSettings(businessId, payload) {
        const res = await this.requestJson(`/api/businesses/${encodeURIComponent(businessId)}`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
        });
        return res.business;
    }
    async rotateKeys(businessId, target) {
        return this.requestJson(`/api/businesses/${encodeURIComponent(businessId)}/rotate-keys`, {
            method: 'POST',
            body: JSON.stringify({ target }),
        });
    }
    async testOutboundWebhook(businessId, payload) {
        return this.requestJson(`/api/businesses/${encodeURIComponent(businessId)}/webhooks/test`, {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    }
    async getFunnelAnalytics(businessId, days = 30) {
        const query = new URLSearchParams({ days: String(days) });
        return this.requestJson(`/api/businesses/${encodeURIComponent(businessId)}/analytics/funnel?${query.toString()}`);
    }
    async getAnalytics(businessId) {
        return this.requestJson(`/api/businesses/${encodeURIComponent(businessId)}/analytics`);
    }
    async listRequests(businessId, page = 1, limit = 15) {
        const query = new URLSearchParams({
            page: String(page),
            limit: String(limit),
        });
        return this.requestJson(`/api/businesses/${encodeURIComponent(businessId)}/requests?${query.toString()}`);
    }
    async dispatchReview(payload) {
        return this.requestJson('/api/reviews/dispatch', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    }
    async retryReviewRequest(requestId) {
        return this.requestJson(`/api/reviews/${encodeURIComponent(requestId)}/retry`, {
            method: 'POST',
        });
    }
    async runSandboxTest(businessId, payload) {
        return this.requestJson(`/api/businesses/${encodeURIComponent(businessId)}/sandbox-test`, {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    }
    async listCustomers(businessId, params = {}) {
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
        return this.requestJson(`/api/businesses/${encodeURIComponent(businessId)}/customers?${query.toString()}`);
    }
    async updateCustomerPreferences(businessId, customerId, payload) {
        const res = await this.requestJson(`/api/businesses/${encodeURIComponent(businessId)}/customers/${encodeURIComponent(customerId)}/preferences`, {
            method: 'PATCH',
            body: JSON.stringify(payload),
        });
        return res.customer;
    }
    async bulkDispatchReviews(businessId, payload) {
        return this.requestJson(`/api/businesses/${encodeURIComponent(businessId)}/customers/bulk-dispatch`, {
            method: "POST",
            body: JSON.stringify(payload),
        });
    }
    async getSubscription(businessId) {
        return this.requestJson(`/api/businesses/${encodeURIComponent(businessId)}/subscription`);
    }
    async getBillingPlans() {
        const res = await this.requestJson('/api/billing/plans');
        return res.plans;
    }
    async downloadAuthorizedFile(url, fallbackFilename) {
        const token = this.tokenStorage.getToken();
        if (!token) {
            throw new ApiHttpError(401, "UNAUTHENTICATED", "Your session has expired. Please sign in again.");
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
    async createCheckoutSession(businessId, payload) {
        return this.requestJson(`/api/businesses/${encodeURIComponent(businessId)}/billing/checkout`, {
            method: "POST",
            body: JSON.stringify(payload),
        });
    }
    async downloadRequestsCsv(businessId) {
        await this.downloadAuthorizedFile(`/api/businesses/${encodeURIComponent(businessId)}/reports/requests.csv`, `vouchflow-requests-${businessId}.csv`);
    }
    async downloadCustomersCsv(businessId) {
        await this.downloadAuthorizedFile(`/api/businesses/${encodeURIComponent(businessId)}/reports/customers.csv`, `vouchflow-customers-${businessId}.csv`);
    }
    async exportComplianceData(businessId) {
        await this.downloadAuthorizedFile(`/api/businesses/${encodeURIComponent(businessId)}/compliance/export`, `vouchflow-gdpr-export-${businessId}.json`);
    }
    async listTeamMembers(businessId) {
        const data = await this.requestJson(`/api/businesses/${encodeURIComponent(businessId)}/team`);
        return data.items ?? [];
    }
    async inviteTeamMember(businessId, payload) {
        return this.requestJson(`/api/businesses/${encodeURIComponent(businessId)}/team/invite`, {
            method: "POST",
            body: JSON.stringify(payload),
        });
    }
    async removeTeamMember(businessId, userId) {
        return this.requestJson(`/api/businesses/${encodeURIComponent(businessId)}/team/${encodeURIComponent(userId)}`, {
            method: "DELETE",
        });
    }
    async deleteBusinessAccount(businessId, payload) {
        await this.requestJson(`/api/businesses/${encodeURIComponent(businessId)}`, {
            method: "DELETE",
            body: JSON.stringify(payload),
        });
    }
}
