import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AdminBusinessRow,
  AdminDeadLetterRow,
  AdminOverview,
  AdminRepository,
  AuthSession,
} from '@vouchflow/core-domain';
import { HttpAdminRepository, parseApiError, subscribeUnauthorized, TokenStorage } from '@vouchflow/core-data';
import { SuperAdminConsolePage } from '../pages/SuperAdminConsolePage';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const ADMIN_SESSION: AuthSession = {
  token: 'admin-jwt-token',
  user: {
    id: 'usr-admin-1',
    name: 'Platform Admin',
    email: 'admin@vouchflow.io',
    role: 'SUPER_ADMIN',
    businessId: null,
  },
  business: {
    id: 'biz-platform',
    name: 'VouchFlow Platform',
    reviewUrl: 'https://vouchflow.io',
    defaultChannel: 'EMAIL',
    cooldownDays: 30,
  },
};

describe('HttpAdminRepository', () => {
  it('sends Bearer authorization for single dead-letter replay and subscription overrides', async () => {
    const tokenStorage = new TokenStorage();
    tokenStorage.setToken('jwt-super-admin');
    const repo = new HttpAdminRepository(tokenStorage, 'https://api.vouchflow.test');

    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ replayedId: 'dlq-101', status: 'QUEUED' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            business: {
              id: 'biz-1',
              name: 'Northside Dental',
              ownerEmail: 'alex@northsidedental.co.uk',
              plan: 'PRO',
              status: 'ACTIVE',
              monthlyLimit: 3000,
              usedThisPeriod: 120,
              isCustomLimit: true,
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );

    const replayResult = await repo.replayDeadLetter('dlq-101');
    expect(replayResult).toEqual({ replayedId: 'dlq-101', status: 'QUEUED' });
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      'https://api.vouchflow.test/api/admin/dead-letters/dlq-101/replay',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer jwt-super-admin',
        }),
      })
    );

    const updatedBiz = await repo.updateBusinessSubscription({
      businessId: 'biz-1',
      plan: 'PRO',
      monthlyLimit: 3000,
      isCustomLimit: true,
    });
    expect(updatedBiz.plan).toBe('PRO');
    expect(updatedBiz.monthlyLimit).toBe(3000);
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'https://api.vouchflow.test/api/admin/businesses/biz-1/subscription',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({
          plan: 'PRO',
          monthlyLimit: 3000,
          isCustomLimit: true,
        }),
      })
    );
  });
});

describe('SuperAdminConsolePage', () => {
  it('supports bulk dead-letter replay and bulk tenant monthly limit overrides', async () => {
    const overview: AdminOverview = {
      totalBusinesses: 2,
      activeSubscriptions: 2,
      totalRequests: 950,
      deadLetterCount: 2,
      deliveryRatePercent: 97.5,
    };

    const businesses: AdminBusinessRow[] = [
      {
        id: 'biz-1',
        name: 'Northside Dental',
        ownerEmail: 'alex@northsidedental.co.uk',
        plan: 'STARTER',
        status: 'ACTIVE',
        monthlyLimit: 500,
        usedThisPeriod: 120,
        isCustomLimit: false,
      },
      {
        id: 'biz-2',
        name: 'City Physio Clinic',
        ownerEmail: 'ops@cityphysio.co.uk',
        plan: 'PRO',
        status: 'ACTIVE',
        monthlyLimit: 1500,
        usedThisPeriod: 410,
        isCustomLimit: false,
      },
    ];

    const deadLetters: AdminDeadLetterRow[] = [
      {
        id: 'dlq-101',
        businessId: 'biz-1',
        businessName: 'Northside Dental',
        channel: 'SMS',
        attemptCount: 3,
        lastError: 'Twilio timeout',
        recipientContact: '+447700900111',
        createdAt: '2026-12-03T10:00:00.000Z',
      },
      {
        id: 'dlq-102',
        businessId: 'biz-2',
        businessName: 'City Physio Clinic',
        channel: 'EMAIL',
        attemptCount: 3,
        lastError: 'SMTP 451 temporary failure',
        recipientContact: 'patient@example.com',
        createdAt: '2026-12-03T10:05:00.000Z',
      },
    ];

    const mockRepo: AdminRepository = {
      getOverview: vi.fn().mockResolvedValue(overview),
      listBusinesses: vi.fn().mockResolvedValue(businesses),
      listDeadLetters: vi.fn().mockResolvedValue(deadLetters),
      replayDeadLetter: vi.fn(),
      replayDeadLettersBulk: vi.fn().mockResolvedValue({ replayedCount: 2 }),
      updateBusinessSubscription: vi.fn(),
      bulkUpdateBusinessLimits: vi.fn().mockResolvedValue({ updatedCount: 2 }),
    };

    render(
      <SuperAdminConsolePage
        session={ADMIN_SESSION}
        repository={mockRepo}
        onSignOut={vi.fn()}
      />
    );

    expect(
      await screen.findByRole('heading', { name: 'Super-Admin Platform Oversight' })
    ).toBeInTheDocument();

    // Navigate to Dispatch Stream & DLQ sub-page
    fireEvent.click(screen.getByRole('button', { name: /Dispatch Stream & DLQ/i }));
    // Select both dead-letter rows and trigger Bulk Replay
    fireEvent.click(await screen.findByLabelText('Select dead-letter dlq-101'));
    fireEvent.click(screen.getByLabelText('Select dead-letter dlq-102'));
    fireEvent.click(screen.getByRole('button', { name: /Bulk Replay \(2\)/i }));

    await waitFor(() => {
      expect(mockRepo.replayDeadLettersBulk).toHaveBeenCalledWith(['dlq-101', 'dlq-102']);
    });
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Replayed 2 dead-letter request(s) to queue.'
    );
    expect(screen.queryByText('dlq-101')).not.toBeInTheDocument();
    expect(screen.queryByText('dlq-102')).not.toBeInTheDocument();

    // Navigate to Plans & Quotas sub-page
    fireEvent.click(screen.getByRole('button', { name: /Plans & Quotas/i }));
    // Select both tenants and apply a bulk monthly limit override
    fireEvent.click(await screen.findByLabelText('Select tenant Northside Dental'));
    fireEvent.click(screen.getByLabelText('Select tenant City Physio Clinic'));
    fireEvent.change(screen.getByLabelText('Bulk monthly limit'), {
      target: { value: '5000' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Bulk Limit \(2\)/i }));

    await waitFor(() => {
      expect(mockRepo.bulkUpdateBusinessLimits).toHaveBeenCalledWith({
        businessIds: ['biz-1', 'biz-2'],
        monthlyLimit: 5000,
      });
    });
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Applied monthly limit 5000 to 2 tenant(s).'
    );
    expect(screen.getByText('120 / 5000')).toBeInTheDocument();
    expect(screen.getByText('410 / 5000')).toBeInTheDocument();

    // Open VF-OPS CLI drawer and execute a command
    fireEvent.click(screen.getByRole('button', { name: /VF-OPS CLI/i }));
    const cliInput = await screen.findByLabelText('VF-OPS CLI command input');
    fireEvent.change(cliInput, { target: { value: 'tenants list' } });
    fireEvent.submit(cliInput.closest('form')!);
    expect(await screen.findByText(/Northside Dental \| STARTER \| 120\/5000/i)).toBeInTheDocument();
  });
});


describe('parseApiError global 401 session-expiry interceptor', () => {
  it('notifies unauthorized listeners on protected 401 responses but ignores login 401s', async () => {
    const onUnauthorized = vi.fn();
    const unsubscribe = subscribeUnauthorized(onUnauthorized);

    const loginRes = new Response(
      JSON.stringify({ message: 'Invalid credentials' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
    Object.defineProperty(loginRes, 'url', { value: 'https://api.vouchflow.test/api/auth/login' });
    await parseApiError(loginRes);
    expect(onUnauthorized).not.toHaveBeenCalled();

    const protectedRes = new Response(
      JSON.stringify({ message: 'Token expired' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
    Object.defineProperty(protectedRes, 'url', { value: 'https://api.vouchflow.test/api/businesses/biz-1/settings' });
    await parseApiError(protectedRes);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);

    unsubscribe();
  });
});
