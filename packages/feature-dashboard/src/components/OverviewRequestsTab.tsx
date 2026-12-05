import { RefreshCw, RotateCcw } from 'lucide-react';
import {
  BusinessAnalytics,
  BusinessFunnelAnalytics,
  DeliveryChannel,
  ReviewRequestItem,
  ReviewRequestStatus,
} from '@vouchflow/core-domain';
import {
  BadgeTone,
  Card,
  OutlinePillButton,
  StatusBadge,
} from '@vouchflow/core-ui';

export interface OverviewRequestsTabProps {
  analytics: BusinessAnalytics | null;
  funnelAnalytics: BusinessFunnelAnalytics | null;
  funnelWindowDays: number;
  requests: ReviewRequestItem[];
  retryingId: string | null;
  onFunnelWindowChange: (days: number) => void;
  onRefresh: () => void;
  onRetryRequest: (requestId: string) => void;
}

function statusTone(status: ReviewRequestStatus): BadgeTone {
  switch (status) {
    case 'SENT':
      return 'ok';
    case 'QUEUED':
    case 'PROCESSING':
      return 'warn';
    case 'FAILED':
    case 'DEAD_LETTER':
      return 'err';
  }
}

export function OverviewRequestsTab({
  analytics,
  funnelAnalytics,
  funnelWindowDays,
  requests,
  retryingId,
  onFunnelWindowChange,
  onRefresh,
  onRetryRequest,
}: OverviewRequestsTabProps) {
  const totals = analytics?.totals ?? {
    requests: 0,
    customers: 0,
    deliveryRatePercent: 0,
  };

  const funnel = funnelAnalytics?.funnel;
  const maxDispatched = Math.max(1, funnel?.totalDispatched ?? 0);

  const funnelStages: Array<{
    label: string;
    count: number;
    tone: BadgeTone;
  }> = funnel
    ? [
        {
          label: '1. Total Dispatched',
          count: funnel.totalDispatched,
          tone: 'neutral',
        },
        {
          label: '2. In-Flight (Queued / Processing)',
          count: funnel.inFlight,
          tone: 'warn',
        },
        {
          label: '3. Delivered Successfully',
          count: funnel.delivered,
          tone: 'ok',
        },
        {
          label: '4. Failed / Dead-Letter',
          count: funnel.failedOrDeadLetter,
          tone: funnel.failedOrDeadLetter > 0 ? 'err' : 'neutral',
        },
      ]
    : [];

  const channels: DeliveryChannel[] = ['EMAIL', 'SMS', 'BOTH'];
  const dailySeries = funnelAnalytics?.dailySeries ?? [];
  const maxDailyTotal = Math.max(
    1,
    ...dailySeries.map((point) => point.total)
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '16px',
        }}
      >
        <Card>
          <div style={{ fontSize: '12px', color: 'var(--vf-text-muted-surface)' }}>
            Total Review Requests
          </div>
          <div style={{ fontSize: '28px', fontWeight: 600, marginTop: '6px' }}>
            {totals.requests}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--vf-text-secondary)', marginTop: '4px' }}>
            Sent: {analytics?.byStatus.SENT ?? 0} · Queued: {analytics?.byStatus.QUEUED ?? 0}
          </div>
        </Card>

        <Card>
          <div style={{ fontSize: '12px', color: 'var(--vf-text-muted-surface)' }}>
            Delivery Success Rate
          </div>
          <div style={{ fontSize: '28px', fontWeight: 600, marginTop: '6px' }}>
            {totals.deliveryRatePercent}%
          </div>
          <div style={{ fontSize: '12px', color: 'var(--vf-text-secondary)', marginTop: '4px' }}>
            Avg latency: {funnel?.averageLatencySeconds ?? 0}s
          </div>
        </Card>

        <Card>
          <div style={{ fontSize: '12px', color: 'var(--vf-text-muted-surface)' }}>
            Unique Customers
          </div>
          <div style={{ fontSize: '28px', fontWeight: 600, marginTop: '6px' }}>
            {totals.customers}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--vf-text-secondary)', marginTop: '4px' }}>
            Opt-outs: {analytics?.optOuts.sms ?? 0} SMS · {analytics?.optOuts.email ?? 0} Email
          </div>
        </Card>

        <Card>
          <div style={{ fontSize: '12px', color: 'var(--vf-text-muted-surface)' }}>
            Channel Breakdown
          </div>
          <div style={{ fontSize: '28px', fontWeight: 600, marginTop: '6px' }}>
            {analytics?.byChannel.EMAIL ?? 0} / {analytics?.byChannel.SMS ?? 0}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--vf-text-secondary)', marginTop: '4px' }}>
            Email vs SMS requests
          </div>
        </Card>
      </div>

      {funnel ? (
        <Card>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              marginBottom: '16px',
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 600 }}>
                Delivery Funnel &amp; Channel Conversion
              </h2>
              <p
                style={{
                  margin: '4px 0 0',
                  fontSize: '13px',
                  color: 'var(--vf-text-muted-surface)',
                }}
              >
                {funnel.deliveryConversionPercent}% end-to-end delivery conversion over the last {funnelWindowDays} days.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '6px' }}>
              {[7, 30, 90].map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => onFunnelWindowChange(days)}
                  className={
                    funnelWindowDays === days ? 'vf-btn-primary' : 'vf-btn-outline'
                  }
                  style={{ fontSize: '12px', padding: '6px 12px' }}
                >
                  {days}d
                </button>
              ))}
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '20px',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {funnelStages.map((stage) => {
                const pct =
                  funnel.totalDispatched > 0
                    ? Math.round((stage.count / maxDispatched) * 100)
                    : 0;
                return (
                  <div key={stage.label}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '13px',
                        marginBottom: '4px',
                      }}
                    >
                      <span style={{ fontWeight: 500 }}>{stage.label}</span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <StatusBadge tone={stage.tone}>{stage.count}</StatusBadge>
                        <span
                          style={{
                            fontSize: '12px',
                            color: 'var(--vf-text-muted-surface)',
                            minWidth: '36px',
                            textAlign: 'right',
                          }}
                        >
                          {pct}%
                        </span>
                      </span>
                    </div>
                    <div
                      style={{
                        width: '100%',
                        height: '8px',
                        borderRadius: '9999px',
                        background: 'var(--vf-surface-subtle)',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${pct}%`,
                          height: '100%',
                          background: 'var(--vf-action)',
                          transition: 'width 200ms ease',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div
                style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: 'var(--vf-text-muted-surface)',
                }}
              >
                Conversion by Channel
              </div>
              {channels.map((channel) => {
                const stats = funnelAnalytics?.channelBreakdown[channel] ?? {
                  total: 0,
                  sent: 0,
                  failed: 0,
                  deliveryRatePercent: 0,
                };
                return (
                  <div
                    key={channel}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '12px',
                      border: '1px solid var(--vf-border-strong)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '13px',
                    }}
                  >
                    <div>
                      <strong>{channel}</strong>
                      <div
                        style={{
                          fontSize: '12px',
                          color: 'var(--vf-text-muted-surface)',
                        }}
                      >
                        {stats.sent} sent · {stats.failed} failed · {stats.total} total
                      </div>
                    </div>
                    <StatusBadge
                      tone={stats.deliveryRatePercent >= 90 ? 'ok' : 'neutral'}
                    >
                      {stats.deliveryRatePercent}%
                    </StatusBadge>
                  </div>
                );
              })}
            </div>
          </div>

          {dailySeries.length > 0 ? (
            <div style={{ marginTop: '18px' }}>
              <div
                style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: 'var(--vf-text-muted-surface)',
                  marginBottom: '8px',
                }}
              >
                Daily Dispatch Volume
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-end',
                  gap: '6px',
                  height: '72px',
                  padding: '8px 10px',
                  borderRadius: '12px',
                  background: 'var(--vf-surface-subtle)',
                  border: '1px solid var(--vf-border-strong)',
                  overflowX: 'auto',
                }}
              >
                {dailySeries.slice(-21).map((point) => {
                  const barHeight = Math.max(
                    10,
                    Math.round((point.total / maxDailyTotal) * 48)
                  );
                  return (
                    <div
                      key={point.date}
                      title={`${point.date}: ${point.sent} sent / ${point.total} total`}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '4px',
                        minWidth: '22px',
                      }}
                    >
                      <div
                        style={{
                          width: '14px',
                          height: `${barHeight}px`,
                          borderRadius: '4px',
                          background: 'var(--vf-action)',
                        }}
                      />
                      <span
                        style={{
                          fontSize: '9px',
                          color: 'var(--vf-text-muted-surface)',
                        }}
                      >
                        {point.date.slice(8)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </Card>
      ) : null}

      <Card>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            marginBottom: '16px',
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 600 }}>
              Recent Review Requests
            </h2>
            <p
              style={{
                margin: '4px 0 0',
                fontSize: '13px',
                color: 'var(--vf-text-muted-surface)',
              }}
            >
              Live dispatch queue, delivery status, and dead-letter replay.
            </p>
          </div>
          <OutlinePillButton type="button" onClick={onRefresh}>
            <RefreshCw size={14} />
            Refresh
          </OutlinePillButton>
        </div>

        {requests.length === 0 ? (
          <div
            style={{
              padding: '28px 16px',
              textAlign: 'center',
              fontSize: '13px',
              color: 'var(--vf-text-muted-surface)',
              border: '1px dashed var(--vf-border-strong)',
              borderRadius: '14px',
            }}
          >
            No review requests dispatched yet. Open <strong>Dispatch &amp; Sandbox</strong> to send your first invite.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '13px',
              }}
            >
              <thead>
                <tr
                  style={{
                    textAlign: 'left',
                    borderBottom: '1px solid var(--vf-border)',
                    color: 'var(--vf-text-muted-surface)',
                    fontSize: '12px',
                  }}
                >
                  <th style={{ padding: '10px 8px' }}>Customer</th>
                  <th style={{ padding: '10px 8px' }}>Channel</th>
                  <th style={{ padding: '10px 8px' }}>Status</th>
                  <th style={{ padding: '10px 8px' }}>Attempts</th>
                  <th style={{ padding: '10px 8px' }}>Created</th>
                  <th style={{ padding: '10px 8px', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((item) => {
                  const canRetry =
                    item.status === 'FAILED' || item.status === 'DEAD_LETTER';
                  return (
                    <tr
                      key={item.id}
                      style={{ borderBottom: '1px solid var(--vf-border)' }}
                    >
                      <td style={{ padding: '12px 8px' }}>
                        <div style={{ fontWeight: 500 }}>
                          {item.customer.name || 'Unnamed customer'}
                        </div>
                        <div
                          style={{
                            fontSize: '12px',
                            color: 'var(--vf-text-muted-surface)',
                          }}
                        >
                          {item.customer.email || item.customer.phoneNumber || '—'}
                        </div>
                      </td>
                      <td style={{ padding: '12px 8px' }}>
                        <StatusBadge tone="neutral">{item.channel}</StatusBadge>
                      </td>
                      <td style={{ padding: '12px 8px' }}>
                        <StatusBadge tone={statusTone(item.status)}>
                          {item.status}
                        </StatusBadge>
                        {item.lastError ? (
                          <div
                            style={{
                              fontSize: '11px',
                              color: 'var(--vf-err-text)',
                              marginTop: '4px',
                            }}
                          >
                            {item.lastError}
                          </div>
                        ) : null}
                      </td>
                      <td style={{ padding: '12px 8px' }}>{item.attemptCount}</td>
                      <td
                        style={{
                          padding: '12px 8px',
                          color: 'var(--vf-text-secondary)',
                        }}
                      >
                        {new Date(item.createdAt).toLocaleString()}
                      </td>
                      <td style={{ padding: '12px 8px', textAlign: 'right' }}>
                        {canRetry ? (
                          <OutlinePillButton
                            type="button"
                            disabled={retryingId === item.id}
                            onClick={() => onRetryRequest(item.id)}
                          >
                            <RotateCcw size={13} />
                            {retryingId === item.id ? 'Retrying...' : 'Retry'}
                          </OutlinePillButton>
                        ) : (
                          <span style={{ color: 'var(--vf-text-muted-surface)' }}>—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
