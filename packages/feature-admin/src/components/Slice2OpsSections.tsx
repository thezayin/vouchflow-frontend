import { useEffect, useState } from 'react';
import type {
  AdminAuthTimelineResult,
  AdminDispatchesResult,
  AdminProvidersHealthResult,
  AdminRepository,
  AdminRuntimeErrorsResult,
  AdminTemplatePreviewResult,
} from '@vouchflow/core-domain';
import {
  Card,
  OutlinePillButton,
  PrimaryPillButton,
  StatusBadge,
} from '@vouchflow/core-ui';

export interface Slice2SectionProps {
  repository: AdminRepository;
  onStatus: (msg: string) => void;
  onError: (msg: string) => void;
}

export function RuntimeErrorsSection({ repository, onError }: Slice2SectionProps) {
  const [data, setData] = useState<AdminRuntimeErrorsResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [expandedStackId, setExpandedStackId] = useState<string | null>(null);

  const loadErrors = async () => {
    if (!repository.getRuntimeErrors) return;
    setLoading(true);
    try {
      const res = await repository.getRuntimeErrors(40);
      setData(res);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to load runtime errors');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadErrors();
  }, []);

  return (
    <Card>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>
            System &amp; Runtime Error Stream
          </h2>
          <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--vf-text-muted-canvas)' }}>
            Grouped 5xx runtime exceptions and worker delivery failures with request correlation IDs.
          </p>
        </div>
        <OutlinePillButton type="button" disabled={loading} onClick={() => void loadErrors()}>
          {loading ? 'Refreshing...' : 'Refresh Errors'}
        </OutlinePillButton>
      </div>

      <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <strong style={{ fontSize: '12px' }}>
          In-Process 5xx Exceptions ({data?.runtimeErrors.length ?? 0})
        </strong>
        {(data?.runtimeErrors ?? []).length === 0 ? (
          <div style={{ fontSize: '12px', color: 'var(--vf-text-muted-canvas)' }}>
            No unhandled 5xx runtime errors captured since server boot.
          </div>
        ) : (
          (data?.runtimeErrors ?? []).map((err) => (
            <div key={err.id} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--vf-border)', fontSize: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                <div>
                  <StatusBadge tone="warn">{err.count}x</StatusBadge>{' '}
                  <strong>{err.method} {err.path}</strong> — {err.message}
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  {err.requestId ? <code>req:{err.requestId.slice(0, 8)}</code> : null}
                  {err.stack ? (
                    <OutlinePillButton
                      type="button"
                      onClick={() => setExpandedStackId(expandedStackId === err.id ? null : err.id)}
                    >
                      {expandedStackId === err.id ? 'Hide Stack' : 'Stack Trace'}
                    </OutlinePillButton>
                  ) : null}
                </div>
              </div>
              {expandedStackId === err.id && err.stack ? (
                <pre style={{ marginTop: '8px', fontSize: '11px', overflowX: 'auto', padding: '8px', borderRadius: '8px', background: 'var(--vf-surface-subtle)' }}>
                  {err.stack}
                </pre>
              ) : null}
            </div>
          ))
        )}

        <strong style={{ fontSize: '12px', marginTop: '8px' }}>
          Recent Dispatch &amp; Activity Errors ({data?.activityErrors.length ?? 0})
        </strong>
        {(data?.activityErrors ?? []).slice(0, 12).map((log) => (
          <div key={log.id} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--vf-border)', fontSize: '12px' }}>
            <strong>{log.businessName}</strong> · <code>{log.eventType}</code>: {log.errorMessage}
          </div>
        ))}
      </div>
    </Card>
  );
}

export function AuthTimelineSection({ repository, onError }: Slice2SectionProps) {
  const [query, setQuery] = useState('');
  const [timeline, setTimeline] = useState<AdminAuthTimelineResult | null>(null);
  const [loading, setLoading] = useState(false);

  const loadTimeline = async (q = query) => {
    if (!repository.getAuthTimeline) return;
    setLoading(true);
    try {
      const res = await repository.getAuthTimeline({ q: q.trim() || undefined, limit: 25 });
      setTimeline(res);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to load auth timeline');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadTimeline('');
  }, []);

  return (
    <Card>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>
            Sign-In, OTP &amp; Session Timeline
          </h2>
          <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--vf-text-muted-canvas)' }}>
            Inspect OTP verification codes, attempts, last login geo/IP, and active token versions.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <input
            type="text"
            placeholder="Filter by user email..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ padding: '7px 10px', borderRadius: '10px', border: '1px solid var(--vf-border)', background: 'var(--vf-surface)', color: 'inherit', fontSize: '12px' }}
          />
          <OutlinePillButton type="button" disabled={loading} onClick={() => void loadTimeline(query)}>
            Filter
          </OutlinePillButton>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '12px', marginTop: '12px' }}>
        <div style={{ padding: '10px', borderRadius: '10px', border: '1px solid var(--vf-border)' }}>
          <strong style={{ fontSize: '12px' }}>Recent User Sign-Ins &amp; Token Versions</strong>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px', fontSize: '12px' }}>
            {(timeline?.recentLogins ?? []).map((u) => (
              <div key={u.id} style={{ paddingBottom: '6px', borderBottom: '1px solid var(--vf-border)' }}>
                <div><strong>{u.email}</strong> ({u.role}) · v{u.tokenVersion}</div>
                <div style={{ color: 'var(--vf-text-muted-canvas)', fontSize: '11px' }}>
                  IP: {u.lastLoginIp || '—'} · {[u.lastLoginCity, u.lastLoginCountry].filter(Boolean).join(', ') || 'Unknown location'}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ padding: '10px', borderRadius: '10px', border: '1px solid var(--vf-border)' }}>
          <strong style={{ fontSize: '12px' }}>OTP Verification Codes ({timeline?.otps.length ?? 0})</strong>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px', fontSize: '12px' }}>
            {(timeline?.otps ?? []).slice(0, 12).map((otp) => (
              <div key={otp.id} style={{ paddingBottom: '6px', borderBottom: '1px solid var(--vf-border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '6px' }}>
                  <span><strong>{otp.email}</strong> · {otp.purpose}</span>
                  <StatusBadge tone={otp.consumedAt ? 'ok' : new Date(otp.expiresAt).getTime() < Date.now() ? 'warn' : 'neutral'}>
                    {otp.consumedAt ? 'Consumed' : new Date(otp.expiresAt).getTime() < Date.now() ? 'Expired' : 'Active'}
                  </StatusBadge>
                </div>
                <div style={{ color: 'var(--vf-text-muted-canvas)', fontSize: '11px' }}>
                  Attempts: {otp.attempts} · Created: {new Date(otp.createdAt).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}

export function MessagingEmailSection({ repository, onStatus, onError }: Slice2SectionProps) {
  const [statusFilter, setStatusFilter] = useState('');
  const [channelFilter, setChannelFilter] = useState('');
  const [dispatchQuery, setDispatchQuery] = useState('');
  const [dispatches, setDispatches] = useState<AdminDispatchesResult['dispatches']>([]);
  const [health, setHealth] = useState<AdminProvidersHealthResult | null>(null);
  const [pauseReason, setPauseReason] = useState('');

  const [previewKind, setPreviewKind] = useState<'REVIEW_REQUEST' | 'OTP_VERIFY'>('REVIEW_REQUEST');
  const [previewBiz, setPreviewBiz] = useState('Acme Dental Studio');
  const [previewCustomer, setPreviewCustomer] = useState('Sarah Jenkins');
  const [previewTemplate, setPreviewTemplate] = useState(
    "Hi {{name}}, thanks for choosing {{business}}! We'd love your feedback: {{link}}"
  );
  const [previewResult, setPreviewResult] = useState<AdminTemplatePreviewResult | null>(null);

  const loadDispatchesAndHealth = async () => {
    try {
      const [dRes, hRes] = await Promise.all([
        repository.listDispatches
          ? repository.listDispatches({
              status: statusFilter || undefined,
              channel: channelFilter || undefined,
              q: dispatchQuery.trim() || undefined,
              limit: 25,
            })
          : Promise.resolve({ dispatches: [] }),
        repository.getProvidersHealth ? repository.getProvidersHealth() : Promise.resolve(null),
      ]);
      setDispatches(dRes.dispatches);
      if (hRes) setHealth(hRes);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to load messaging diagnostics');
    }
  };

  useEffect(() => {
    void loadDispatchesAndHealth();
  }, []);

  const handleTogglePause = async (channel: 'sms' | 'email') => {
    if (!repository.updateProvidersPause || !health) return;
    try {
      const nextSms = channel === 'sms' ? !health.pauseState.smsPaused : health.pauseState.smsPaused;
      const nextEmail = channel === 'email' ? !health.pauseState.emailPaused : health.pauseState.emailPaused;
      const res = await repository.updateProvidersPause({
        smsPaused: nextSms,
        emailPaused: nextEmail,
        reason: pauseReason.trim() || undefined,
      });
      setHealth({ ...health, pauseState: res.pauseState });
      onStatus(`Updated provider dispatch state (SMS: ${res.pauseState.smsPaused ? 'PAUSED' : 'ACTIVE'}, Email: ${res.pauseState.emailPaused ? 'PAUSED' : 'ACTIVE'}).`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update provider pause state');
    }
  };

  const handleRenderPreview = async () => {
    if (!repository.previewTemplate) return;
    try {
      const res = await repository.previewTemplate({
        kind: previewKind,
        businessName: previewBiz,
        customerName: previewCustomer,
        template: previewTemplate,
      });
      setPreviewResult(res);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to render template preview');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>
              Provider Health &amp; Emergency Pause Controls
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--vf-text-muted-canvas)' }}>
              Monitor PostgreSQL, Redis, Resend, and Twilio readiness or pause outbound dispatch channels during incidents.
            </p>
          </div>
          <OutlinePillButton type="button" onClick={() => void loadDispatchesAndHealth()}>
            Check Health
          </OutlinePillButton>
        </div>

        {health ? (
          <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12px' }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <StatusBadge tone={health.services.database.ok ? 'ok' : 'warn'}>
                DB: {health.services.database.ok ? `OK (${health.services.database.latencyMs}ms)` : 'DOWN'}
              </StatusBadge>
              <StatusBadge tone={health.services.redis.ok ? 'ok' : 'warn'}>
                Redis: {health.services.redis.ok ? 'PONG' : 'DOWN'}
              </StatusBadge>
              <StatusBadge tone={health.services.resend.configured ? 'ok' : 'warn'}>
                Resend: {health.services.resend.configured ? 'Configured' : 'Missing Key'}
              </StatusBadge>
              <StatusBadge tone={health.services.twilio.configured ? 'ok' : 'warn'}>
                Twilio: {health.services.twilio.configured ? 'Configured' : 'Missing Creds'}
              </StatusBadge>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <input
                type="text"
                placeholder="Incident pause reason (optional)"
                value={pauseReason}
                onChange={(e) => setPauseReason(e.target.value)}
                style={{ flex: '1 1 220px', padding: '6px 10px', borderRadius: '8px', border: '1px solid var(--vf-border)', background: 'var(--vf-surface)', color: 'inherit' }}
              />
              <OutlinePillButton type="button" onClick={() => void handleTogglePause('sms')}>
                {health.pauseState.smsPaused ? 'Resume SMS Dispatches' : 'Pause SMS Dispatches'}
              </OutlinePillButton>
              <OutlinePillButton type="button" onClick={() => void handleTogglePause('email')}>
                {health.pauseState.emailPaused ? 'Resume Email Dispatches' : 'Pause Email Dispatches'}
              </OutlinePillButton>
            </div>
          </div>
        ) : null}
      </Card>

      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>
            Outbound Email &amp; SMS Dispatch Inspector
          </h2>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid var(--vf-border)', background: 'var(--vf-surface)', color: 'inherit', fontSize: '12px' }}
            >
              <option value="">All Statuses</option>
              <option value="QUEUED">QUEUED</option>
              <option value="PROCESSING">PROCESSING</option>
              <option value="SENT">SENT</option>
              <option value="FAILED">FAILED</option>
              <option value="DEAD_LETTER">DEAD_LETTER</option>
            </select>
            <select
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid var(--vf-border)', background: 'var(--vf-surface)', color: 'inherit', fontSize: '12px' }}
            >
              <option value="">All Channels</option>
              <option value="SMS">SMS</option>
              <option value="EMAIL">EMAIL</option>
              <option value="BOTH">BOTH</option>
            </select>
            <input
              type="text"
              placeholder="Business, email, phone..."
              value={dispatchQuery}
              onChange={(e) => setDispatchQuery(e.target.value)}
              style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid var(--vf-border)', background: 'var(--vf-surface)', color: 'inherit', fontSize: '12px' }}
            />
            <OutlinePillButton type="button" onClick={() => void loadDispatchesAndHealth()}>
              Search
            </OutlinePillButton>
          </div>
        </div>

        <div style={{ overflowX: 'auto', marginTop: '10px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--vf-border)', textAlign: 'left' }}>
                <th style={{ padding: '8px 6px' }}>Tenant</th>
                <th style={{ padding: '8px 6px' }}>Recipient</th>
                <th style={{ padding: '8px 6px' }}>Channel</th>
                <th style={{ padding: '8px 6px' }}>Status</th>
                <th style={{ padding: '8px 6px' }}>Retries</th>
                <th style={{ padding: '8px 6px' }}>Latest Log</th>
              </tr>
            </thead>
            <tbody>
              {dispatches.map((d) => (
                <tr key={d.id} style={{ borderBottom: '1px solid var(--vf-border)' }}>
                  <td style={{ padding: '8px 6px' }}>{d.business.name}</td>
                  <td style={{ padding: '8px 6px' }}>{d.customer.email || d.customer.phoneNumber || d.customer.name || '—'}</td>
                  <td style={{ padding: '8px 6px' }}>{d.channel}</td>
                  <td style={{ padding: '8px 6px' }}>
                    <StatusBadge tone={d.status === 'SENT' ? 'ok' : d.status === 'DEAD_LETTER' || d.status === 'FAILED' ? 'warn' : 'neutral'}>
                      {d.status}
                    </StatusBadge>
                  </td>
                  <td style={{ padding: '8px 6px' }}>{d.retryCount}</td>
                  <td style={{ padding: '8px 6px' }}>{d.latestLog?.errorMessage || d.latestLog?.eventType || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>
          Live Email &amp; SMS Template Previewer
        </h2>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '10px' }}>
          <select
            value={previewKind}
            onChange={(e) => setPreviewKind(e.target.value as 'REVIEW_REQUEST' | 'OTP_VERIFY')}
            style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid var(--vf-border)', background: 'var(--vf-surface)', color: 'inherit', fontSize: '12px' }}
          >
            <option value="REVIEW_REQUEST">Review Request Template</option>
            <option value="OTP_VERIFY">Auth OTP Email Template</option>
          </select>
          <input
            type="text"
            value={previewBiz}
            onChange={(e) => setPreviewBiz(e.target.value)}
            placeholder="Business name"
            style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid var(--vf-border)', background: 'var(--vf-surface)', color: 'inherit', fontSize: '12px' }}
          />
          <input
            type="text"
            value={previewCustomer}
            onChange={(e) => setPreviewCustomer(e.target.value)}
            placeholder="Customer name"
            style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid var(--vf-border)', background: 'var(--vf-surface)', color: 'inherit', fontSize: '12px' }}
          />
          <PrimaryPillButton type="button" onClick={() => void handleRenderPreview()}>
            Render Preview
          </PrimaryPillButton>
        </div>

        {previewKind === 'REVIEW_REQUEST' ? (
          <textarea
            rows={2}
            value={previewTemplate}
            onChange={(e) => setPreviewTemplate(e.target.value)}
            style={{ width: '100%', marginTop: '8px', padding: '8px', borderRadius: '8px', border: '1px solid var(--vf-border)', background: 'var(--vf-surface)', color: 'inherit', fontSize: '12px' }}
          />
        ) : null}

        {previewResult ? (
          <div style={{ marginTop: '10px', padding: '12px', borderRadius: '10px', border: '1px solid var(--vf-border)', fontSize: '12px' }}>
            <div><strong>Subject:</strong> {previewResult.subject}</div>
            <div style={{ marginTop: '4px' }}>
              <strong>Plain Text / SMS:</strong> {previewResult.text}
              {previewResult.smsSegmentCount ? ` (${previewResult.characterCount} chars · ${previewResult.smsSegmentCount} SMS segment(s))` : ''}
            </div>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
