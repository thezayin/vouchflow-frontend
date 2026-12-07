import { expect, Page, test } from '@playwright/test';

const MOCK_SESSION = {
  token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.mock.jwt.token',
  user: {
    id: 'usr_owner_01',
    name: 'Alex Morgan',
    email: 'alex@northsidedental.co.uk',
    role: 'OWNER',
  },
  business: {
    id: 'biz_northside_01',
    name: 'Northside Dental',
    reviewUrl: 'https://g.page/r/northside-dental/review',
    defaultChannel: 'EMAIL',
    cooldownDays: 30,
  },
};

async function mockVouchFlowBackend(page: Page) {
  let isAdminSession = false;
  let isTenantSuspended = false;
  let tenantSuspendedReason: string | null = null;
  const adminSession = {
    ...MOCK_SESSION,
    user: {
      id: 'usr_admin_01',
      name: 'Platform Admin',
      email: 'admin@vouchflow.io',
      role: 'SUPER_ADMIN',
    },
  };

  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    const pathname = url.pathname;
    const method = route.request().method();

    if (pathname === '/api/admin/errors' && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ runtimeErrors: [], activityErrors: [] }),
      });
    }
    if (pathname === '/api/admin/auth-timeline' && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ recentLogins: [], otps: [] }),
      });
    }
    if (pathname === '/api/admin/dispatches' && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ dispatches: [] }),
      });
    }
    if (pathname === '/api/admin/providers/health' && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          services: {
            database: { ok: true, latencyMs: 4 },
            redis: { ok: true },
            resend: { configured: true },
            twilio: { configured: true },
          },
          pauseState: { smsPaused: false, emailPaused: false },
        }),
      });
    }
    if (pathname === '/api/admin/metrics/timeseries' && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ series: [] }),
      });
    }
    if (pathname === '/api/admin/costs/estimate' && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          estimatedMrrGbp: 98,
          smsSent30d: 120,
          estimatedSmsCostGbp: 2.4,
          emailSent30d: 360,
          estimatedEmailCostGbp: 0.3,
          grossMarginGbp: 95.3,
          highUtilizationTenants: [],
        }),
      });
    }
    if (pathname === '/api/admin/queues/stats' && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          queueName: 'review-dispatch',
          isPaused: false,
          counts: { waiting: 0, active: 0, delayed: 0, failed: 0, completed: 480 },
        }),
      });
    }
    if (pathname === '/api/admin/feature-flags' && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          flags: {
            signupsEnabled: true,
            outboundSmsEnabled: true,
            outboundEmailEnabled: true,
            strictGeoBlockEnabled: false,
            maintenanceBanner: '',
          },
        }),
      });
    }
    if (pathname === '/api/admin/observability/status' && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          sinks: {
            sentry: { configured: false },
            posthog: { configured: false },
            openTelemetry: { configured: false },
          },
        }),
      });
    }
    if (pathname.startsWith('/api/admin/tables/') && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ rows: [], total: 0, page: 1, pageSize: 15 }),
      });
    }
    if (pathname === '/api/docs.json') {
      return route.fulfill({ status: 404, body: '{}' });
    }

    if (pathname === '/api/auth/signup' && method === 'POST') {
      return route.fulfill({
        status: 202,
        contentType: 'application/json',
        body: JSON.stringify({
          verificationRequired: true,
          purpose: 'SIGNUP_VERIFY',
          email: 'alex@northsidedental.co.uk',
          expiresInSeconds: 600,
          message: 'Verification code sent to alex@northsidedental.co.uk',
        }),
      });
    }

    if (pathname === '/api/admin/overview' && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          totalBusinesses: 2,
          activeSubscriptions: 2,
          totalRequests: 480,
          deadLetterCount: 1,
          deliveryRatePercent: 98.4,
        }),
      });
    }

    if (pathname === '/api/admin/businesses' && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          businesses: [
            {
              id: 'biz-northside',
              name: 'Northside Dental',
              ownerEmail: 'alex@northsidedental.co.uk',
              plan: 'STARTER',
              status: 'ACTIVE',
              monthlyLimit: 500,
              usedThisPeriod: 120,
              isCustomLimit: false,
            },
          ],
        }),
      });
    }

    if (pathname.startsWith('/api/admin/businesses/') && pathname.endsWith('/subscription') && method === 'PATCH') {
      const body = route.request().postDataJSON() as { plan?: string; monthlyLimit?: number };
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'biz-northside',
          name: 'Northside Dental',
          ownerEmail: 'alex@northsidedental.co.uk',
          plan: body?.plan ?? 'PRO',
          status: 'ACTIVE',
          monthlyLimit: body?.monthlyLimit ?? 2500,
          usedThisPeriod: 120,
          isCustomLimit: true,
        }),
      });
    }

    if (pathname === '/api/admin/dead-letters' && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          deadLetters: [
            {
              id: 'dlq-req-901',
              businessId: 'biz-northside',
              businessName: 'Northside Dental',
              channel: 'SMS',
              attemptCount: 3,
              lastError: 'Twilio carrier timeout',
              recipientContact: '+447700900111',
              createdAt: '2026-12-03T10:00:00.000Z',
            },
          ],
        }),
      });
    }

    if (pathname.startsWith('/api/admin/dead-letters/') && pathname.endsWith('/replay') && method === 'POST') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ replayedId: 'dlq-req-901', status: 'QUEUED' }),
      });
    }

    if (pathname.endsWith('/suspension') && method === 'PATCH') {
      const body = JSON.parse(route.request().postData() ?? '{}') as {
        isSuspended?: boolean;
        reason?: string;
      };
      isTenantSuspended = Boolean(body.isSuspended);
      tenantSuspendedReason = isTenantSuspended
        ? body.reason ?? 'Suspended in read-only mode by Super-Admin'
        : null;
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          business: {
            id: 'biz-northside',
            isSuspended: isTenantSuspended,
            suspendedReason: tenantSuspendedReason,
          },
          user: {
            id: 'user-owner-1',
            isSuspended: isTenantSuspended,
            suspendedReason: tenantSuspendedReason,
          },
        }),
      });
    }

    if (pathname === '/api/businesses/biz-northside/team' && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: [
            {
              id: 'user-owner-1',
              name: 'Dr. Alex Morgan',
              email: 'alex@northsidedental.co.uk',
              role: 'OWNER',
              isVerified: true,
            },
          ],
        }),
      });
    }

    if (pathname === '/api/auth/login' && method === 'POST') {
      isAdminSession = (route.request().postData() ?? '').includes('admin@vouchflow.io');
      return route.fulfill({
        status: 202,
        contentType: 'application/json',
        body: JSON.stringify({
          verificationRequired: true,
          purpose: 'LOGIN_2FA',
          email: 'alex@northsidedental.co.uk',
          expiresInSeconds: 600,
          message: 'Login verification code sent to alex@northsidedental.co.uk',
        }),
      });
    }

    if (pathname === '/api/auth/verify-code' && method === 'POST') {
      if ((route.request().postData() ?? '').includes('admin@vouchflow.io')) isAdminSession = true;
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(
          isAdminSession
            ? adminSession
            : {
                ...MOCK_SESSION,
                user: {
                  ...MOCK_SESSION.user,
                  isSuspended: isTenantSuspended,
                  suspendedReason: tenantSuspendedReason,
                },
              }
        ),
      });
    }

    if (pathname === '/api/auth/me' && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(
          isAdminSession
            ? adminSession
            : {
                ...MOCK_SESSION,
                user: {
                  ...MOCK_SESSION.user,
                  isSuspended: isTenantSuspended,
                  suspendedReason: tenantSuspendedReason,
                },
              }
        ),
      });
    }

    if (pathname === `/api/businesses/${MOCK_SESSION.business.id}` && method === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          business: {
            id: MOCK_SESSION.business.id,
            name: MOCK_SESSION.business.name,
            reviewUrl: MOCK_SESSION.business.reviewUrl,
            defaultChannel: 'EMAIL',
            cooldownDays: 30,
            messageTemplate: 'Hi {{name}}, please leave {{business}} a review: {{link}}',
            outboundWebhookUrl: 'https://hooks.northsidedental.co.uk/vouchflow',
            outboundWebhookEvents: ['review.sent'],
            apiKeyMasked: '••••••91ab',
            webhookSecretMasked: '••••••44cd',
          },
        }),
      });
    }

    if (pathname === `/api/businesses/${MOCK_SESSION.business.id}/analytics`) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          businessId: MOCK_SESSION.business.id,
          businessName: MOCK_SESSION.business.name,
          totals: { requests: 18, customers: 15, deliveryRatePercent: 94.4 },
          byStatus: { QUEUED: 1, PROCESSING: 0, SENT: 17, FAILED: 0, DEAD_LETTER: 0 },
          byChannel: { SMS: 6, EMAIL: 12, BOTH: 0 },
          optOuts: { sms: 0, email: 1 },
        }),
      });
    }

    if (pathname === `/api/businesses/${MOCK_SESSION.business.id}/analytics/funnel`) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          businessId: MOCK_SESSION.business.id,
          windowDays: 30,
          since: '2026-11-03T00:00:00.000Z',
          funnel: {
            totalDispatched: 18,
            inFlight: 1,
            delivered: 17,
            failedOrDeadLetter: 0,
            optedOutCustomers: 1,
            deliveryConversionPercent: 94.44,
            averageLatencySeconds: 1.2,
          },
          channelBreakdown: {
            EMAIL: { total: 12, sent: 12, failed: 0, deliveryRatePercent: 100 },
            SMS: { total: 6, sent: 5, failed: 0, deliveryRatePercent: 100 },
            BOTH: { total: 0, sent: 0, failed: 0, deliveryRatePercent: 0 },
          },
          peakHoursUtc: [{ hourUtc: 10, sentCount: 9 }],
          dailySeries: [{ date: '2026-12-03', total: 6, sent: 6, failed: 0 }],
        }),
      });
    }

    if (pathname === `/api/businesses/${MOCK_SESSION.business.id}/requests`) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          page: 1,
          limit: 20,
          total: 1,
          totalPages: 1,
          items: [
            {
              id: 'req_01',
              channel: 'EMAIL',
              status: 'SENT',
              attemptCount: 1,
              scheduledFor: '2026-12-03T10:00:00.000Z',
              sentAt: '2026-12-03T10:00:02.000Z',
              lastError: null,
              createdAt: '2026-12-03T10:00:00.000Z',
              customer: {
                id: 'cust_01',
                name: 'Samira Khan',
                phoneNumber: '+447700900123',
                email: 'samira@example.com',
                smsOptedOut: false,
                emailOptedOut: false,
              },
            },
          ],
        }),
      });
    }

    if (pathname === `/api/businesses/${MOCK_SESSION.business.id}/customers`) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          page: 1,
          limit: 25,
          total: 1,
          totalPages: 1,
          items: [
            {
              id: 'cust_01',
              name: 'Samira Khan',
              phoneNumber: '+447700900123',
              email: 'samira@example.com',
              smsOptedOut: false,
              emailOptedOut: false,
              reviewRequestCount: 1,
              createdAt: '2026-12-03T10:00:00.000Z',
              updatedAt: '2026-12-03T10:00:00.000Z',
            },
          ],
        }),
      });
    }

    if (pathname === `/api/businesses/${MOCK_SESSION.business.id}/subscription`) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          businessId: MOCK_SESSION.business.id,
          plan: 'STARTER',
          status: 'TRIALING',
          monthlyLimit: 500,
          isCustomLimit: false,
          usedThisPeriod: 18,
          remainingThisPeriod: 482,
          currentPeriodStart: '2026-12-01T00:00:00.000Z',
          currentPeriodEnd: '2027-01-01T00:00:00.000Z',
          stripeCustomerId: null,
        }),
      });
    }

    if (pathname === '/api/billing/plans') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          plans: [
            { plan: 'STARTER', name: 'Starter', monthlyLimit: 500 },
            { plan: 'PRO', name: 'Pro', monthlyLimit: 2500 },
          ],
        }),
      });
    }

    return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
}

test('completes owner login with 6-digit OTP and navigates across all Owner Dashboard tabs', async ({
  page,
}) => {
  await mockVouchFlowBackend(page);

  await page.goto('/login');
  await expect(page.getByRole('heading', { name: /Sign in/i })).toBeVisible();

  await page.getByLabel(/Email/i).fill('alex@northsidedental.co.uk');
  await page.getByLabel(/^Password$/i).fill('StrongPassword123!');
  await page.getByRole('button', { name: /Continue|Sign in/i }).first().click();

  const otpInputs = page.locator('input[inputmode="numeric"]');
  await expect(otpInputs.first()).toBeVisible();
  const count = await otpInputs.count();
  if (count >= 6) {
    for (let i = 0; i < 6; i += 1) {
      await otpInputs.nth(i).fill(String(i + 1));
    }
  } else {
    await otpInputs.first().fill('123456');
  }
  // Auto-submits upon entering the 6th OTP digit

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('heading', { name: 'Overview & Requests' })).toBeVisible();
  await expect(page.getByText('Delivery Funnel & Channel Conversion')).toBeVisible();
  await expect(page.getByText('Samira Khan')).toBeVisible();

  await page.getByRole('button', { name: 'Dispatch & Sandbox' }).click();
  await expect(page.getByRole('heading', { name: 'Manual Review Dispatch' })).toBeVisible();

  await page.getByRole('button', { name: 'Customers & Opt-Outs' }).click();
  await expect(
    page.getByRole('heading', { name: /CSV Bulk Recipient Upload/i })
  ).toBeVisible();

  await page.getByRole('button', { name: 'API Keys & Webhooks' }).click();
  await expect(
    page.getByRole('heading', { name: /API Credentials & Inbound Webhook Secret/i })
  ).toBeVisible();
  await page.getByRole('button', { name: 'Code Snippets' }).click();
  await expect(
    page.getByRole('heading', { name: /Quick API Integration Snippets & Live Runner/i })
  ).toBeVisible();
  await page.getByRole('button', { name: 'Close' }).last().click();

  await page.getByRole('button', { name: 'Settings & Billing' }).click();
  await expect(
    page.getByRole('heading', { name: /CSV Reports & GDPR Data Portability/i })
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: /Permanently Delete Business Account/i })
  ).toBeDisabled();
});

test('completes owner signup with password strength validation and 6-digit signup OTP redirect', async ({
  page,
}) => {
  await mockVouchFlowBackend(page);

  await page.goto('/signup');
  await expect(page.getByRole('heading', { name: /Create.*account|Sign up/i })).toBeVisible();

  await page.getByLabel(/Your name|Full name/i).fill('Alex Morgan');
  await page.getByRole('textbox', { name: 'Email address' }).fill('alex@northsidedental.co.uk');
  await page.getByLabel(/Business name/i).fill('Northside Dental');
  await page.getByLabel(/Review.*URL/i).fill('https://g.page/r/northside-dental/review');

  const passwordInput = page.getByLabel(/^Set password/i);
  const confirmPasswordInput = page.getByLabel(/^Confirm password/i);
  const submitButton = page.getByRole('button', { name: 'Create account' });

  // Weak password triggers validation alert and stays on /signup
  await passwordInput.fill('weak');
  await confirmPasswordInput.fill('weak');
  await submitButton.click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page).toHaveURL(/\/signup$/);

  // Strong matching passwords pass policy and advance to 6-digit SIGNUP_VERIFY OTP
  await passwordInput.fill('StrongPassword123!');
  await confirmPasswordInput.fill('StrongPassword123!');
  await submitButton.click();

  const otpInputs = page.locator('input[inputmode="numeric"]');
  await expect(otpInputs.first()).toBeVisible();
  const count = await otpInputs.count();
  if (count >= 6) {
    for (let i = 0; i < 6; i += 1) {
      await otpInputs.nth(i).fill(String(i + 1));
    }
  } else {
    await otpInputs.first().fill('123456');
  }

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('heading', { name: 'Overview & Requests' })).toBeVisible();
  await expect(page.getByText('Northside Dental').first()).toBeVisible();
});

test('verifies SUPER_ADMIN access to /admin, dead-letter replay, and tenant subscription limit updates', async ({
  page,
}) => {
  await mockVouchFlowBackend(page);

  await page.goto('/login');
  await page.getByLabel(/Email/i).fill('admin@vouchflow.io');
  await page.getByLabel(/^Password$/i).fill('AdminPass123!');
  await page.getByRole('button', { name: /Continue|Sign in/i }).first().click();

  const otpInputs = page.locator('input[inputmode="numeric"]');
  await expect(otpInputs.first()).toBeVisible();
  const count = await otpInputs.count();
  if (count >= 6) {
    for (let i = 0; i < 6; i += 1) {
      await otpInputs.nth(i).fill(String(i + 1));
    }
  } else {
    await otpInputs.first().fill('123456');
  }

  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto('/admin');
  await expect(
    page.getByRole('heading', { name: 'Super-Admin Platform Oversight' })
  ).toBeVisible();

  await page.getByRole('button', { name: 'Dispatch Stream & DLQ' }).click();
  await expect(page.getByText('dlq-req-901')).toBeVisible();

  await page.getByRole('button', { name: /^Replay$/i }).first().click();
  await expect(page.getByRole('status')).toContainText(/Replayed dead-letter request dlq-req-901/i);
  await expect(page.locator('code', { hasText: 'dlq-req-901' })).not.toBeVisible();

  await page.getByRole('button', { name: 'Plans & Quotas' }).click();
  await page.getByLabel('Plan for Northside Dental').selectOption('PRO');
  await page.getByLabel('Monthly limit for Northside Dental').fill('2500');
  await page.getByRole('button', { name: /Save Override/i }).click();

  await expect(page.getByRole('status')).toContainText(/Updated subscription for biz-northside/i);
  await expect(page.getByText('120 / 2500')).toBeVisible();
});


test('redirects authenticated OWNER users away from /admin back to /dashboard', async ({
  page,
}) => {
  await mockVouchFlowBackend(page);

  await page.goto('/login');
  await page.getByLabel(/Email/i).fill('alex@northsidedental.co.uk');
  await page.getByLabel(/^Password$/i).fill('StrongPassword123!');
  await page.getByRole('button', { name: /Continue|Sign in/i }).first().click();

  const otpInputs = page.locator('input[inputmode="numeric"]');
  await expect(otpInputs.first()).toBeVisible();
  const count = await otpInputs.count();
  if (count >= 6) {
    for (let i = 0; i < 6; i += 1) {
      await otpInputs.nth(i).fill(String(i + 1));
    }
  } else {
    await otpInputs.first().fill('123456');
  }

  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole('heading', { name: 'Overview & Requests' })).toBeVisible();
});


test('verifies Super-Admin Geo/IP blocklist rules, user/tenant suspension, and Read-Only Owner Workspace banner', async ({
  page,
}) => {
  await mockVouchFlowBackend(page);

  const accessRules: Array<{
    id: string;
    type: string;
    value: string;
    countryCode: string | null;
    reason: string | null;
    createdByAdminId: string | null;
    expiresAt: string | null;
    createdAt: string;
  }> = [];

  await page.route('**/api/admin/access-rules**', async (route) => {
    const req = route.request();
    if (req.method() === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ items: accessRules }),
      });
    }
    if (req.method() === 'POST') {
      const body = JSON.parse(req.postData() ?? '{}') as {
        type: string;
        value: string;
        countryCode?: string;
        reason?: string;
      };
      const created = {
        id: `rule-${accessRules.length + 1}`,
        type: body.type,
        value: body.value,
        countryCode: body.countryCode ?? null,
        reason: body.reason ?? null,
        createdByAdminId: 'admin-1',
        expiresAt: null,
        createdAt: new Date().toISOString(),
      };
      accessRules.unshift(created);
      return route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({ rule: created }),
      });
    }
    return route.fallback();
  });

  // 1. Login as SUPER_ADMIN and configure a Geo block rule + suspend Northside Dental
  await page.goto('/login');
  await page.getByLabel(/Email/i).fill('admin@vouchflow.io');
  await page.getByLabel(/^Password$/i).fill('StrongPassword123!');
  await page.getByRole('button', { name: /Continue|Sign in/i }).first().click();

  const otpInputs = page.locator('input[inputmode="numeric"]');
  await expect(otpInputs.first()).toBeVisible();
  for (let i = 0; i < 6; i += 1) {
    await otpInputs.nth(i).fill(String(i + 1));
  }

  await expect(page).toHaveURL(/\/dashboard$/);
  await page.goto('/admin');
  await page.getByRole('button', { name: 'Geo & IP Firewall' }).click();
  await page.getByLabel('Block rule type').selectOption('CITY');
  await page.getByPlaceholder(/City name/i).fill('London');
  await page.getByPlaceholder(/Country ISO-2/i).fill('GB');
  await page.getByRole('button', { name: /Add Block Rule/i }).click();
  await expect(page.getByText('London (GB)')).toBeVisible();

  await page.getByRole('button', { name: 'Suspension & Forensics' }).click();
  await page.getByRole('button', { name: /Suspend \(Read-Only\)/i }).first().click();
  await expect(page.getByText('SUSPENDED (READ-ONLY)')).toBeVisible();

  // 2. Sign out and verify suspended OWNER sees Read-Only suspension banner in /dashboard
  await page.getByRole('button', { name: /Sign out/i }).click();
  await page.goto('/login');
  await page.getByLabel(/Email/i).fill('alex@northsidedental.co.uk');
  await page.getByLabel(/^Password$/i).fill('StrongPassword123!');
  await page.getByRole('button', { name: /Continue|Sign in/i }).first().click();

  await expect(otpInputs.first()).toBeVisible();
  for (let i = 0; i < 6; i += 1) {
    await otpInputs.nth(i).fill(String(i + 1));
  }

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByTestId('ACCOUNT_SUSPENDED_READ_ONLY_BANNER')).toBeVisible();
  await expect(page.getByTestId('ACCOUNT_SUSPENDED_READ_ONLY_BANNER')).toContainText(
    /Workspace Suspended \(Read-Only Mode\)/i
  );
});


test('displays global maintenanceBanner when /health reports active platform maintenance', async ({
  page,
}) => {
  await page.route('**/health', async (route) => {
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        status: 'ok',
        platform: {
          maintenanceBanner: 'Scheduled SMS gateway maintenance at 22:00 UTC.',
        },
      }),
    });
  });

  await page.goto('/login');
  const banner = page.getByRole('status').filter({
    hasText: 'Scheduled SMS gateway maintenance at 22:00 UTC.',
  });
  await expect(banner).toBeVisible();
});
