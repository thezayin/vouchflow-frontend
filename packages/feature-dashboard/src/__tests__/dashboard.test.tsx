import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BusinessAnalytics,
  BusinessFunnelAnalytics,
  BusinessSettings,
} from '@vouchflow/core-domain';
import { parseBulkRecipientsCsv } from '../components/CustomersCrmTab';
import { OverviewRequestsTab } from '../components/OverviewRequestsTab';
import { SettingsBillingTab } from '../components/SettingsBillingTab';

afterEach(() => {
  cleanup();
});

describe('parseBulkRecipientsCsv', () => {
  it('parses header-mapped CSV rows, quoted commas, and skips rows missing contacts', () => {
    const csv = [
      'name,email,phoneNumber,channelOverride',
      '"Khan, Samira",samira@example.com,+447700900123,sms',
      'Missing Contact,,,EMAIL',
      'Priya Nair,priya@example.com,,INVALID_CHANNEL',
    ].join('\n');

    const result = parseBulkRecipientsCsv(csv);

    expect(result.skippedRows).toBe(1);
    expect(result.recipients).toEqual([
      {
        name: 'Khan, Samira',
        email: 'samira@example.com',
        phoneNumber: '+447700900123',
        channelOverride: 'SMS',
      },
      {
        name: 'Priya Nair',
        email: 'priya@example.com',
      },
    ]);
  });

  it('caps parsed recipients at 100 rows to match backend bulk-dispatch limits', () => {
    const rows = ['name,email'];
    for (let i = 1; i <= 125; i += 1) {
      rows.push(`Customer ${i},customer${i}@example.com`);
    }

    const result = parseBulkRecipientsCsv(rows.join('\n'));
    expect(result.recipients).toHaveLength(100);
    expect(result.recipients[0].email).toBe('customer1@example.com');
    expect(result.recipients[99].email).toBe('customer100@example.com');
  });
});

describe('OverviewRequestsTab funnel analytics', () => {
  const analytics: BusinessAnalytics = {
    businessId: 'biz_1',
    businessName: 'Northside Dental',
    totals: {
      requests: 50,
      customers: 42,
      deliveryRatePercent: 94,
    },
    byStatus: {
      QUEUED: 2,
      PROCESSING: 1,
      SENT: 44,
      FAILED: 2,
      DEAD_LETTER: 1,
    },
    byChannel: {
      SMS: 20,
      EMAIL: 25,
      BOTH: 5,
    },
    optOuts: {
      sms: 1,
      email: 2,
    },
  };

  const funnelAnalytics: BusinessFunnelAnalytics = {
    businessId: 'biz_1',
    windowDays: 30,
    since: '2026-11-03T00:00:00.000Z',
    funnel: {
      totalDispatched: 50,
      inFlight: 3,
      delivered: 44,
      failedOrDeadLetter: 3,
      optedOutCustomers: 3,
      deliveryConversionPercent: 88,
      averageLatencySeconds: 1.4,
    },
    channelBreakdown: {
      EMAIL: { total: 25, sent: 24, failed: 1, deliveryRatePercent: 96 },
      SMS: { total: 20, sent: 16, failed: 1, deliveryRatePercent: 94.12 },
      BOTH: { total: 5, sent: 4, failed: 1, deliveryRatePercent: 80 },
    },
    peakHoursUtc: [{ hourUtc: 14, sentCount: 18 }],
    dailySeries: [{ date: '2026-12-03', total: 10, sent: 9, failed: 1 }],
  };

  it('renders funnel stages, conversion metrics, and triggers window switching', () => {
    const onFunnelWindowChange = vi.fn();

    render(
      <OverviewRequestsTab
        analytics={analytics}
        funnelAnalytics={funnelAnalytics}
        funnelWindowDays={30}
        requests={[]}
        retryingId={null}
        onFunnelWindowChange={onFunnelWindowChange}
        onRefresh={vi.fn()}
        onRetryRequest={vi.fn()}
      />
    );

    expect(screen.getByText('Delivery Funnel & Channel Conversion')).toBeInTheDocument();
    expect(screen.getByText(/88% end-to-end delivery conversion/)).toBeInTheDocument();
    expect(screen.getByText('1. Total Dispatched')).toBeInTheDocument();
    expect(screen.getByText('3. Delivered Successfully')).toBeInTheDocument();
    expect(screen.getByText('96%')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '7d' }));
    expect(onFunnelWindowChange).toHaveBeenCalledWith(7);
  });
});

describe('SettingsBillingTab GDPR business deletion guard', () => {
  const settings: BusinessSettings = {
    id: 'biz_1',
    name: 'Northside Dental',
    reviewUrl: 'https://g.page/r/northside/review',
    defaultChannel: 'EMAIL',
    cooldownDays: 30,
    messageTemplate: 'Hi {{name}}, review {{business}} here: {{link}}',
    outboundWebhookUrl: null,
    outboundWebhookEvents: ['review.sent'],
    apiKeyMasked: '••••••abc123',
    webhookSecretMasked: '••••••xyz789',
  };

  it('keeps delete button disabled until exact business name and password match, then submits', () => {
    const onDeleteBusinessAccount = vi.fn().mockResolvedValue(undefined);

    render(
      <SettingsBillingTab
        settings={settings}
        subscription={null}
        plans={[]}
        isSubmitting={false}
        onSaveSettings={vi.fn()}
        onUpgradePlan={vi.fn()}
        onDownloadRequestsCsv={vi.fn()}
        onDownloadCustomersCsv={vi.fn()}
        onExportComplianceData={vi.fn()}
        onDeleteBusinessAccount={onDeleteBusinessAccount}
      />
    );

    const deleteButton = screen.getByRole('button', {
      name: /Permanently Delete Business Account/i,
    });
    expect(deleteButton).toBeDisabled();

    const confirmInput = screen.getByPlaceholderText('Northside Dental');
    const passwordInput = screen.getByPlaceholderText('Enter your password');

    // Wrong business name keeps button disabled
    fireEvent.change(confirmInput, { target: { value: 'Wrong Name' } });
    fireEvent.change(passwordInput, { target: { value: 'SecretPass123!' } });
    expect(deleteButton).toBeDisabled();

    // Exact business name enables button and submits payload
    fireEvent.change(confirmInput, { target: { value: 'Northside Dental' } });
    expect(deleteButton).toBeEnabled();

    fireEvent.click(deleteButton);
    expect(onDeleteBusinessAccount).toHaveBeenCalledWith({
      confirmBusinessName: 'Northside Dental',
      password: 'SecretPass123!',
    });
  });
});

import {
  buildIntegrationSnippet,
  IntegrationSnippetsModal,
} from '../components/IntegrationSnippetsModal';

describe('IntegrationSnippetsModal & snippet generator', () => {
  it('populates businessId into cURL, Node.js, and Python dispatch snippets', () => {
    const curlSnippet = buildIntegrationSnippet({
      businessId: 'biz_999',
      language: 'curl',
      mode: 'dispatch',
      baseUrl: 'https://api.vouchflow.io',
    });
    expect(curlSnippet).toContain('https://api.vouchflow.io/api/reviews/dispatch');
    expect(curlSnippet).toContain('"businessId": "biz_999"');
    expect(curlSnippet).toContain('x-api-key: YOUR_VF_LIVE_API_KEY');

    const pythonWebhookSnippet = buildIntegrationSnippet({
      businessId: 'biz_999',
      language: 'python',
      mode: 'webhook',
      baseUrl: 'https://api.vouchflow.io',
    });
    expect(pythonWebhookSnippet).toContain(
      'https://api.vouchflow.io/api/webhooks/biz_999'
    );
    expect(pythonWebhookSnippet).toContain(
      '"x-webhook-secret": "YOUR_VF_WHSEC_SECRET"'
    );
  });

  it('switches languages and endpoint modes interactively inside the modal', () => {
    render(
      <IntegrationSnippetsModal
        isOpen={true}
        businessId="biz_999"
        apiKeyHint="••••••abc123"
        webhookSecretHint="••••••xyz789"
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText('Quick API Integration Snippets & Live Runner')).toBeInTheDocument();
    expect(screen.getByText(/curl -X POST/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Node.js' }));
    expect(screen.getByText(/const response = await fetch/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'POS / CRM Webhook' }));
    expect(screen.getAllByText(/\/api\/webhooks\/biz_999/).length).toBeGreaterThanOrEqual(2);
  });
});

describe('IntegrationSnippetsModal live request runner', () => {
  it('executes a live dispatch request with x-api-key and renders status + JSON body', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({ requestId: 'req_live_01', status: 'QUEUED' }),
        {
          status: 202,
          headers: { 'Content-Type': 'application/json' },
        }
      )
    );

    render(
      <IntegrationSnippetsModal
        isOpen={true}
        businessId="biz_999"
        apiKeyHint="••••••abc123"
        webhookSecretHint="••••••xyz789"
        unmaskedApiKey="vf_live_test_secret_123"
        onClose={vi.fn()}
      />
    );

    const runButton = screen.getByRole('button', { name: /Send Live Request/i });
    expect(runButton).toBeEnabled();

    fireEvent.click(runButton);

    expect(await screen.findByText('HTTP 202')).toBeInTheDocument();
    expect(screen.getByText(/req_live_01/)).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/reviews/dispatch',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'x-api-key': 'vf_live_test_secret_123',
        }),
      })
    );

    fetchSpy.mockRestore();
  });
});
