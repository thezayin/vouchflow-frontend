import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import type { AdminRepository } from '@vouchflow/core-domain';
import { TelemetryReporter, createW3CTraceparent } from '@vouchflow/core-data';
import { RuntimeErrorsSection, AuthTimelineSection, MessagingEmailSection } from '../components/Slice2OpsSections';
import { DatabaseDataSection } from '../components/DatabaseDataSection';
import { AnalyticsCostSection, OpsFlagsSection } from '../components/Slice3AnalyticsOpsSections';

function createStubAdminRepo(): AdminRepository {
  return {
    getOverview: vi.fn(),
    listBusinesses: vi.fn(),
    getBusinessDetails: vi.fn(),
    updateBusinessSubscription: vi.fn(),
    bulkUpdateMonthlyLimits: vi.fn(),
    replayDeadLetterRequest: vi.fn(),
    bulkReplayDeadLetterRequests: vi.fn(),
    rotateApiKey: vi.fn(),
    sendTestWebhook: vi.fn(),
    updateUserSuspension: vi.fn(),
    updateBusinessSuspension: vi.fn(),
    revokeUserSessions: vi.fn(),
    listAccessBlockRules: vi.fn(),
    createAccessBlockRule: vi.fn(),
    deleteAccessBlockRule: vi.fn(),
    getRuntimeErrors: vi.fn().mockResolvedValue({
      runtimeErrors: [
        {
          id: 'err-1',
          fingerprint: 'fp-1',
          message: 'Twilio upstream 502',
          method: 'POST',
          path: '/api/reviews',
          requestId: 'req-12345678',
          count: 3,
          firstSeenAt: new Date().toISOString(),
          lastSeenAt: new Date().toISOString(),
        },
      ],
      activityErrors: [],
    }),
    getAuthTimeline: vi.fn().mockResolvedValue({
      otps: [],
      recentLogins: [
        {
          id: 'u-1',
          email: 'admin@vouchflow.co.uk',
          name: 'Admin',
          role: 'SUPER_ADMIN',
          isVerified: true,
          isSuspended: false,
          tokenVersion: 2,
          lastLoginAt: new Date().toISOString(),
          lastLoginIp: '203.0.113.10',
          lastLoginCountry: 'GB',
          lastLoginCity: 'London',
          lastLoginUserAgent: 'Mozilla/5.0',
        },
      ],
      securityLogs: [],
    }),
    listDispatches: vi.fn().mockResolvedValue({ dispatches: [] }),
    getProvidersHealth: vi.fn().mockResolvedValue({
      checkedAt: new Date().toISOString(),
      pauseState: { smsPaused: false, emailPaused: false, reason: null, updatedAt: null, updatedByAdminId: null },
      services: {
        database: { ok: true, latencyMs: 4 },
        redis: { ok: true },
        resend: { configured: true, fromAddress: 'noreply@vouchflow.co.uk' },
        twilio: { configured: true, fromNumber: '+447700900000' },
      },
    }),
    browseTable: vi.fn().mockResolvedValue({
      table: 'User',
      page: 1,
      pageSize: 15,
      total: 1,
      rows: [{ id: 'u-1', email: 'owner@clinic.co.uk', passwordHash: '[REDACTED]' }],
    }),
    getTimeSeriesMetrics: vi.fn().mockResolvedValue({
      days: 14,
      series: [{ date: '2026-12-05', sent: 12, failed: 1, deadLetter: 0, smsCount: 8, emailCount: 5, newBusinesses: 1, newCustomers: 4 }],
    }),
    getCostAndQuotaEstimate: vi.fn().mockResolvedValue({
      totalTenants: 4,
      estimatedMrrGbp: 90,
      smsSent30d: 100,
      emailSent30d: 250,
      smsUnitCostGbp: 0.032,
      emailUnitCostGbp: 0.0008,
      estimatedSmsCostGbp: 3.2,
      estimatedEmailCostGbp: 0.2,
      totalMessagingCostGbp: 3.4,
      grossMarginGbp: 86.6,
      highUtilizationTenants: [],
    }),
    getQueuesStatus: vi.fn().mockResolvedValue({
      queueName: 'review-dispatch-queue',
      isPaused: false,
      counts: { waiting: 0, active: 0, delayed: 0, failed: 2, completed: 50 },
      recentFailedJobs: [],
    }),
    getFeatureFlags: vi.fn().mockResolvedValue({
      flags: {
        maintenanceBanner: '',
        signupsEnabled: true,
        outboundSmsEnabled: true,
        outboundEmailEnabled: true,
        strictGeoBlockEnabled: true,
        updatedAt: null,
        updatedByAdminId: null,
      },
    }),
    getObservabilityStatus: vi.fn().mockResolvedValue({
      piiRedactionEnabled: true,
      sinks: {
        sentry: { configured: true, mode: 'PII-scrubbed HTTP Store' },
        posthog: { configured: false, host: 'https://eu.i.posthog.com' },
        openTelemetry: { configured: false, w3cTracePropagation: true },
        telemetryLogIngest: { configured: false },
      },
    }),
  };
}

describe('Super-Admin Slice 1–4 UI & Telemetry', () => {
  it('renders RuntimeErrorsSection, AuthTimelineSection, and MessagingEmailSection', async () => {
    const repo = createStubAdminRepo();
    render(
      <>
        <RuntimeErrorsSection repository={repo} onStatus={vi.fn()} onError={vi.fn()} />
        <AuthTimelineSection repository={repo} onStatus={vi.fn()} onError={vi.fn()} />
        <MessagingEmailSection repository={repo} onStatus={vi.fn()} onError={vi.fn()} />
      </>
    );

    await waitFor(() => {
      expect(screen.getByText(/Twilio upstream 502/)).toBeTruthy();
      expect(screen.getByText(/admin@vouchflow.co.uk/)).toBeTruthy();
      expect(screen.getByText(/4ms/)).toBeTruthy();
    });
  });

  it('renders DatabaseDataSection, AnalyticsCostSection, and OpsFlagsSection', async () => {
    const repo = createStubAdminRepo();
    render(
      <>
        <DatabaseDataSection repository={repo} onStatus={vi.fn()} onError={vi.fn()} />
        <AnalyticsCostSection repository={repo} onStatus={vi.fn()} onError={vi.fn()} />
        <OpsFlagsSection repository={repo} onStatus={vi.fn()} onError={vi.fn()} />
      </>
    );

    await waitFor(() => {
      expect(screen.getByText(/owner@clinic.co.uk/)).toBeTruthy();
      expect(screen.getByText(/£90.00/)).toBeTruthy();
      expect(screen.getByText(/Sentry: Connected/)).toBeTruthy();
    });

    fireEvent.click(screen.getByText('Inspect'));
    expect(screen.getByText(/Raw JSON Record/)).toBeTruthy();
  });

  it('generates valid W3C traceparent headers and enforces GA4 consent gating', () => {
    const tp = createW3CTraceparent();
    expect(tp).toMatch(/^00-[a-f0-9]{32}-[a-f0-9]{16}-01$/);

    const reporter = new TelemetryReporter({
      sentryDsn: 'https://publickey@o123.ingest.sentry.io/456',
      posthogKey: 'phc_test_key',
      ga4MeasurementId: 'G-TEST1234',
    });

    expect(reporter.getIntegrationStatus().ga4ConsentGranted).toBe(false);
    reporter.setAnalyticsConsent(true);
    expect(reporter.getIntegrationStatus().ga4ConsentGranted).toBe(true);
  });
});
