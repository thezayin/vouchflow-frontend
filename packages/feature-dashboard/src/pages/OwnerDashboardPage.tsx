import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  KeyRound,
  LogOut,
  Send,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  AuthSession,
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
  ReviewRequestItem,
  RotatedCredentials,
  SandboxTestInput,
  SandboxTestResult,
  SubscriptionSummary,
  TeamMemberItem,
  UpdateBusinessSettingsInput,
} from '@vouchflow/core-domain';
import { FixedSidebarLayout } from '@vouchflow/core-ui';
import { OverviewRequestsTab } from '../components/OverviewRequestsTab';
import { DispatchSandboxTab } from '../components/DispatchSandboxTab';
import { CustomersCrmTab } from '../components/CustomersCrmTab';
import { ApiKeysWebhooksTab } from '../components/ApiKeysWebhooksTab';
import { SettingsBillingTab } from '../components/SettingsBillingTab';

export type DashboardTab =
  | 'overview'
  | 'dispatch'
  | 'customers'
  | 'credentials'
  | 'settings';

export interface OwnerDashboardPageProps {
  session: AuthSession;
  repository: DashboardRepository;
  onSignOut: () => void;
}

export function OwnerDashboardPage({
  session,
  repository,
  onSignOut,
}: OwnerDashboardPageProps) {
  const business = session.business;
  const businessId = business?.id ?? "";
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const [settings, setSettings] = useState<BusinessSettings | null>(null);
  const [analytics, setAnalytics] = useState<BusinessAnalytics | null>(null);
  const [funnelAnalytics, setFunnelAnalytics] = useState<BusinessFunnelAnalytics | null>(null);
  const [funnelWindowDays, setFunnelWindowDays] = useState<number>(30);
  const [requests, setRequests] = useState<ReviewRequestItem[]>([]);
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [subscription, setSubscription] = useState<SubscriptionSummary | null>(
    null
  );
  const [plans, setPlans] = useState<BillingPlanCatalogItem[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMemberItem[]>([]);
  const [sandboxResult, setSandboxResult] = useState<SandboxTestResult | null>(
    null
  );
  const [rotatedCredentials, setRotatedCredentials] =
    useState<RotatedCredentials | null>(null);
  const [webhookTestResult, setWebhookTestResult] =
    useState<OutboundWebhookTestResult | null>(null);

  const loadWorkspace = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [
        loadedSettings,
        loadedAnalytics,
        loadedFunnel,
        loadedRequests,
        loadedCustomers,
        loadedSub,
        loadedPlans,
        loadedTeam,
      ] = await Promise.all([
        repository.getSettings(businessId),
        repository.getAnalytics(businessId),
        repository.getFunnelAnalytics(businessId, funnelWindowDays),
        repository.listRequests(businessId, 1, 20),
        repository.listCustomers(businessId, { page: 1, limit: 25 }),
        repository.getSubscription(businessId),
        repository.getBillingPlans(),
        repository.listTeamMembers ? repository.listTeamMembers(businessId).catch(() => []) : Promise.resolve([]),
      ]);

      setSettings(loadedSettings);
      setAnalytics(loadedAnalytics);
      setFunnelAnalytics(loadedFunnel);
      setRequests(loadedRequests.items);
      setCustomers(loadedCustomers.items);
      setSubscription(loadedSub);
      setPlans(loadedPlans);
      setTeamMembers(loadedTeam);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to load dashboard data'
      );
    } finally {
      setIsLoading(false);
    }
  }, [businessId, funnelWindowDays, repository]);

  useEffect(() => {
    if (!businessId) {
      setIsLoading(false);
      return;
    }
    void loadWorkspace();
  }, [businessId, loadWorkspace]);

  const handleFunnelWindowChange = async (days: number) => {
    setFunnelWindowDays(days);
    try {
      const updatedFunnel = await repository.getFunnelAnalytics(businessId, days);
      setFunnelAnalytics(updatedFunnel);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to load funnel analytics"
      );
    }
  };

  const handleRetryRequest = async (requestId: string) => {
    setRetryingId(requestId);
    setErrorMessage(null);
    setInfoMessage(null);
    try {
      const res = await repository.retryReviewRequest(requestId);
      setInfoMessage(res.message || 'Review request re-queued.');
      await loadWorkspace();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to retry review request'
      );
    } finally {
      setRetryingId(null);
    }
  };

  const handleDispatchLive = async (payload: ManualDispatchInput) => {
    setIsSubmitting(true);
    setErrorMessage(null);
    setInfoMessage(null);
    try {
      const res = await repository.dispatchReview(payload);
      setInfoMessage(`Review request queued (ID: ${res.requestId}).`);
      await loadWorkspace();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to dispatch review request'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRunSandbox = async (payload: SandboxTestInput) => {
    setIsSubmitting(true);
    setErrorMessage(null);
    setInfoMessage(null);
    try {
      const res = await repository.runSandboxTest(businessId, payload);
      setSandboxResult(res);
      if (res.dispatched) {
        setInfoMessage('Live sandbox test message dispatched.');
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Sandbox test failed'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCustomerFilter = async (params: {
    search?: string;
    filter?: 'all' | 'subscribed' | 'opted_out';
  }) => {
    try {
      const res = await repository.listCustomers(businessId, {
        page: 1,
        limit: 25,
        ...params,
      });
      setCustomers(res.items);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to filter customers'
      );
    }
  };

  const handleBulkDispatch = async (
    payload: BulkDispatchPayload
  ): Promise<BulkDispatchResponse | null> => {
    setIsSubmitting(true);
    setErrorMessage(null);
    setInfoMessage(null);
    try {
      const response = await repository.bulkDispatchReviews(businessId, payload);
      setInfoMessage(
        `Batch processed: ${response.summary.queued} queued, ${response.summary.skippedCooldown} skipped (cooldown), ${response.summary.failed} failed.`
      );
      await loadWorkspace();
      return response;
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Bulk dispatch failed"
      );
      return null;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleOptOut = async (
    customer: CustomerItem,
    channel: 'sms' | 'email'
  ) => {
    setErrorMessage(null);
    try {
      const updated = await repository.updateCustomerPreferences(
        businessId,
        customer.id,
        channel === 'sms'
          ? { smsOptedOut: !customer.smsOptedOut }
          : { emailOptedOut: !customer.emailOptedOut }
      );
      setCustomers((prev) =>
        prev.map((item) =>
          item.id === updated.id
            ? {
                ...item,
                smsOptedOut: updated.smsOptedOut,
                emailOptedOut: updated.emailOptedOut,
              }
            : item
        )
      );
      setInfoMessage('Customer consent preferences updated.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to update customer'
      );
    }
  };

  const handleRotateKeys = async (
    target: 'apiKey' | 'webhookSecret' | 'both'
  ) => {
    setIsSubmitting(true);
    setErrorMessage(null);
    setInfoMessage(null);
    try {
      const rotated = await repository.rotateKeys(businessId, target);
      setRotatedCredentials(rotated);
      setSettings((prev) =>
        prev
          ? {
              ...prev,
              apiKeyMasked: rotated.apiKeyMasked,
              webhookSecretMasked: rotated.webhookSecretMasked,
            }
          : prev
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to rotate credentials'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveWebhook = async (
    url: string | null,
    events: OutboundWebhookEvent[]
  ) => {
    setIsSubmitting(true);
    setErrorMessage(null);
    setInfoMessage(null);
    try {
      const updated = await repository.updateSettings(businessId, {
        outboundWebhookUrl: url,
        outboundWebhookEvents: events,
      });
      setSettings(updated);
      setInfoMessage('Outbound webhook settings saved.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to save webhook settings'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTestWebhook = async (event: OutboundWebhookEvent) => {
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const result = await repository.testOutboundWebhook(businessId, {
        event,
      });
      setWebhookTestResult(result);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Outbound webhook ping failed'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveSettings = async (payload: UpdateBusinessSettingsInput) => {
    setIsSubmitting(true);
    setErrorMessage(null);
    setInfoMessage(null);
    try {
      const updated = await repository.updateSettings(businessId, payload);
      setSettings(updated);
      setInfoMessage('Business settings saved.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to save settings'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownloadRequestsCsv = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await repository.downloadRequestsCsv(businessId);
      setInfoMessage("Review requests CSV downloaded.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to download requests.csv"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownloadCustomersCsv = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await repository.downloadCustomersCsv(businessId);
      setInfoMessage("Customers CSV downloaded.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to download customers.csv"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExportComplianceData = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await repository.exportComplianceData(businessId);
      setInfoMessage("GDPR tenant archive exported.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to export GDPR data"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInviteTeamMember = async (payload: { name: string; email: string }) => {
    if (!repository.inviteTeamMember) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    setInfoMessage(null);
    try {
      const res = await repository.inviteTeamMember(businessId, payload);
      setTeamMembers((prev) => [...prev, res.member]);
      setInfoMessage(res.message);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to invite staff member"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemoveTeamMember = async (userId: string) => {
    if (!repository.removeTeamMember) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    setInfoMessage(null);
    try {
      await repository.removeTeamMember(businessId, userId);
      setTeamMembers((prev) => prev.filter((m) => m.id !== userId));
      setInfoMessage("Staff member removed from workspace.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to remove staff member"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteBusinessAccount = async (payload: {
    confirmBusinessName: string;
    password: string;
  }) => {
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await repository.deleteBusinessAccount(businessId, payload);
      onSignOut();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to delete business account"
      );
      setIsSubmitting(false);
    }
  };

  const handleUpgradePlan = async (plan: BillingPlanTier) => {
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const origin = window.location.origin;
      const checkout = await repository.createCheckoutSession(businessId, {
        plan,
        successUrl: `${origin}/dashboard?billing=success`,
        cancelUrl: `${origin}/dashboard?billing=canceled`,
      });
      if (checkout.checkoutUrl) {
        window.location.assign(checkout.checkoutUrl);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Unable to start Stripe checkout session'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const navItems: Array<{
    id: DashboardTab;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'overview',
      label: 'Overview & Requests',
      icon: <BarChart3 size={15} />,
    },
    {
      id: 'dispatch',
      label: 'Dispatch & Sandbox',
      icon: <Send size={15} />,
    },
    {
      id: 'customers',
      label: 'Customers & Opt-Outs',
      icon: <Users size={15} />,
    },
    {
      id: 'credentials',
      label: 'API Keys & Webhooks',
      icon: <KeyRound size={15} />,
    },
    {
      id: 'settings',
      label: 'Settings & Billing',
      icon: <Settings size={15} />,
    },
  ];

  return (
    <FixedSidebarLayout
      brandTitle={settings?.name || business?.name || "VouchFlow Workspace"}
      brandSubtitle={session.user.email}
      navigation={
        <nav
          aria-label="Owner dashboard sections"
          style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setErrorMessage(null);
                  setInfoMessage(null);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '12px',
                  border: 'none',
                  textAlign: 'left',
                  fontSize: '13px',
                  fontWeight: isActive ? 600 : 500,
                  background: isActive
                    ? 'var(--vf-surface)'
                    : 'transparent',
                  color: 'var(--vf-text)',
                  cursor: 'pointer',
                }}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      }
      sidebarFooter={
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {session.user.role === 'SUPER_ADMIN' ? (
            <Link to="/admin" className="vf-btn-outline">
              <ShieldCheck size={14} />
              Platform Admin
            </Link>
          ) : null}
          <Link to="/docs" className="vf-btn-outline">
            <BookOpen size={14} />
            API Reference
          </Link>
          <button
            type="button"
            onClick={onSignOut}
            className="vf-btn-outline"
          >
            <LogOut size={14} />
            Sign out
          </button>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
        <header>
          <h1 style={{ margin: 0, fontSize: '26px', fontWeight: 600 }}>
            {navItems.find((item) => item.id === activeTab)?.label}
          </h1>
          <p
            style={{
              margin: '4px 0 0',
              fontSize: '13px',
              color: 'var(--vf-text-muted-canvas)',
            }}
          >
            Signed in as {session.user.name} ({session.user.role})
          </p>
        </header>

        {session.user.isSuspended ? (
          <div
            data-testid="ACCOUNT_SUSPENDED_READ_ONLY_BANNER"
            role="status"
            style={{
              padding: "14px 16px",
              borderRadius: "14px",
              background: "var(--vf-warn-bg)",
              border: "1px solid var(--vf-warn-border)",
              color: "var(--vf-warn-text)",
              fontSize: "13px",
              lineHeight: 1.5,
            }}
          >
            <strong>Workspace Suspended (Read-Only Mode):</strong>{" "}
            {session.user.suspendedReason ||
              "Your account has been placed in read-only mode by a platform administrator."}{" "}
            You can view your analytics, export CSV/GDPR data, or permanently delete your account, while adding or updating records is disabled.
          </div>
        ) : null}

        {errorMessage ? (
          <div
            role="alert"
            style={{
              padding: '12px 16px',
              borderRadius: '14px',
              background: 'var(--vf-err-bg)',
              border: '1px solid var(--vf-err-border)',
              color: 'var(--vf-err-text)',
              fontSize: '13px',
            }}
          >
            {errorMessage}
          </div>
        ) : null}

        {infoMessage ? (
          <div
            role="status"
            style={{
              padding: '12px 16px',
              borderRadius: '14px',
              background: 'var(--vf-ok-bg)',
              border: '1px solid var(--vf-ok-border)',
              color: 'var(--vf-ok-text)',
              fontSize: '13px',
            }}
          >
            {infoMessage}
          </div>
        ) : null}

        {isLoading && !settings ? (
          <div
            style={{
              padding: '32px',
              textAlign: 'center',
              fontSize: '13px',
              color: 'var(--vf-text-muted-canvas)',
            }}
          >
            Loading workspace...
          </div>
        ) : null}

        {!isLoading && activeTab === 'overview' ? (
          <OverviewRequestsTab
            analytics={analytics}
            funnelAnalytics={funnelAnalytics}
            funnelWindowDays={funnelWindowDays}
            requests={requests}
            retryingId={retryingId}
            onFunnelWindowChange={(days) => void handleFunnelWindowChange(days)}
            onRefresh={() => void loadWorkspace()}
            onRetryRequest={(id) => void handleRetryRequest(id)}
          />
        ) : null}

        {!isLoading && settings && activeTab === 'dispatch' ? (
          <DispatchSandboxTab
            businessId={businessId}
            defaultChannel={settings.defaultChannel}
            isSubmitting={isSubmitting}
            sandboxResult={sandboxResult}
            onDispatchLive={handleDispatchLive}
            onRunSandbox={handleRunSandbox}
          />
        ) : null}

        {!isLoading && activeTab === 'customers' ? (
          <CustomersCrmTab
            customers={customers}
            isSubmitting={isSubmitting}
            onFilterChange={(params) => void handleCustomerFilter(params)}
            onToggleOptOut={handleToggleOptOut}
            onBulkDispatch={handleBulkDispatch}
          />
        ) : null}

        {!isLoading && settings && activeTab === 'credentials' ? (
          <ApiKeysWebhooksTab
            settings={settings}
            rotatedCredentials={rotatedCredentials}
            webhookTestResult={webhookTestResult}
            isSubmitting={isSubmitting}
            onRotateKeys={handleRotateKeys}
            onSaveWebhook={handleSaveWebhook}
            onTestWebhook={handleTestWebhook}
          />
        ) : null}

        {!isLoading && settings && activeTab === 'settings' ? (
          <SettingsBillingTab
            settings={settings}
            subscription={subscription}
            plans={plans}
            isSubmitting={isSubmitting}
            onSaveSettings={handleSaveSettings}
            onUpgradePlan={handleUpgradePlan}
            onDownloadRequestsCsv={handleDownloadRequestsCsv}
            onDownloadCustomersCsv={handleDownloadCustomersCsv}
            onExportComplianceData={handleExportComplianceData}
            teamMembers={teamMembers}
          isSuspended={Boolean(session.user.isSuspended)}
          canManageTeam={session.user.role === "OWNER" || session.user.role === "SUPER_ADMIN"}
          onInviteTeamMember={handleInviteTeamMember}
          onRemoveTeamMember={handleRemoveTeamMember}
          onDeleteBusinessAccount={handleDeleteBusinessAccount}
          />
        ) : null}
      </div>
    </FixedSidebarLayout>
  );
}
