import { useEffect, useState } from 'react';
import type {
  AdminCostEstimateResult,
  AdminFeatureFlags,
  AdminObservabilityStatusResult,
  AdminQueueStatsResult,
  AdminRepository,
  AdminTimeSeriesResult,
} from '@vouchflow/core-domain';
import {
  Card,
  OutlinePillButton,
  PrimaryPillButton,
  StatusBadge,
} from '@vouchflow/core-ui';

export interface Slice3SectionProps {
  repository: AdminRepository;
  onStatus: (msg: string) => void;
  onError: (msg: string) => void;
}

export function AnalyticsCostSection({ repository, onError }: Slice3SectionProps) {
  const [days, setDays] = useState<number>(14);
  const [seriesData, setSeriesData] = useState<AdminTimeSeriesResult | null>(null);
  const [costData, setCostData] = useState<AdminCostEstimateResult | null>(null);
  const [loading, setLoading] = useState(false);

  const loadAnalytics = async (windowDays = days) => {
    setLoading(true);
    try {
      const [tsRes, costRes] = await Promise.all([
        repository.getTimeSeriesMetrics ? repository.getTimeSeriesMetrics(windowDays) : Promise.resolve(null),
        repository.getCostAndQuotaEstimate ? repository.getCostAndQuotaEstimate() : Promise.resolve(null),
      ]);
      if (tsRes) setSeriesData(tsRes);
      if (costRes) setCostData(costRes);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to load analytics and cost estimates');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAnalytics(days);
  }, [days]);

  const maxDailyTotal = Math.max(
    1,
    ...(seriesData?.series ?? []).map((p) => p.sent + p.failed + p.deadLetter)
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Time-Series Dispatch & Growth Graph */}
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>
              Time-Series Dispatch &amp; Growth Metrics
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--vf-text-muted-canvas)' }}>
              Daily outbound delivery volume (Sent vs Failed/Dead-Letter) and new tenant/customer signups.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            {[7, 14, 30].map((d) => (
              <OutlinePillButton
                key={d}
                type="button"
                disabled={loading}
                onClick={() => setDays(d)}
              >
                {days === d ? `[${d}d]` : `${d}d`}
              </OutlinePillButton>
            ))}
          </div>
        </div>

        <div style={{ marginTop: '14px', display: 'flex', alignItems: 'flex-end', gap: '6px', height: '130px', padding: '10px 6px', borderRadius: '10px', border: '1px solid var(--vf-border)' }}>
          {(seriesData?.series ?? []).map((point) => {
            const total = point.sent + point.failed + point.deadLetter;
            const sentHeight = Math.round((point.sent / maxDailyTotal) * 96);
            const failHeight = Math.round(((point.failed + point.deadLetter) / maxDailyTotal) * 96);
            return (
              <div
                key={point.date}
                title={`${point.date}: ${point.sent} sent, ${point.failed + point.deadLetter} failed, ${point.newCustomers} new customers`}
                style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}
              >
                <div style={{ width: '100%', maxWidth: '22px', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100px' }}>
                  {failHeight > 0 ? (
                    <div style={{ height: `${Math.max(3, failHeight)}px`, background: '#ef4444', borderRadius: '3px 3px 0 0' }} />
                  ) : null}
                  <div style={{ height: `${Math.max(total > 0 ? 4 : 2, sentHeight)}px`, background: total > 0 ? '#10b981' : 'var(--vf-border)', borderRadius: failHeight > 0 ? '0 0 3px 3px' : '3px' }} />
                </div>
                <span style={{ fontSize: '9px', color: 'var(--vf-text-muted-canvas)' }}>
                  {point.date.slice(5)}
                </span>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Cost & Quota Burn-Rate Estimator */}
      <Card>
        <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>
          Resend / Twilio Cost &amp; Quota Burn-Rate Estimator (30d)
        </h2>
        <p style={{ margin: '2px 0 12px', fontSize: '12px', color: 'var(--vf-text-muted-canvas)' }}>
          Live MRR vs estimated provider messaging spend and tenants exceeding 80% monthly quota.
        </p>

        {costData ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '12px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' }}>
              <div style={{ padding: '10px', borderRadius: '10px', border: '1px solid var(--vf-border)' }}>
                <div style={{ color: 'var(--vf-text-muted-canvas)' }}>Active MRR</div>
                <strong style={{ fontSize: '16px' }}>£{costData.estimatedMrrGbp.toFixed(2)}</strong>
              </div>
              <div style={{ padding: '10px', borderRadius: '10px', border: '1px solid var(--vf-border)' }}>
                <div style={{ color: 'var(--vf-text-muted-canvas)' }}>Twilio SMS ({costData.smsSent30d})</div>
                <strong style={{ fontSize: '16px' }}>£{costData.estimatedSmsCostGbp.toFixed(2)}</strong>
              </div>
              <div style={{ padding: '10px', borderRadius: '10px', border: '1px solid var(--vf-border)' }}>
                <div style={{ color: 'var(--vf-text-muted-canvas)' }}>Resend Email ({costData.emailSent30d})</div>
                <strong style={{ fontSize: '16px' }}>£{costData.estimatedEmailCostGbp.toFixed(2)}</strong>
              </div>
              <div style={{ padding: '10px', borderRadius: '10px', border: '1px solid var(--vf-border)' }}>
                <div style={{ color: 'var(--vf-text-muted-canvas)' }}>Est. Gross Margin</div>
                <strong style={{ fontSize: '16px' }}>£{costData.grossMarginGbp.toFixed(2)}</strong>
              </div>
            </div>

            {costData.highUtilizationTenants.length > 0 ? (
              <div>
                <strong>Tenants &gt;= 80% Quota Utilization:</strong>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '6px' }}>
                  {costData.highUtilizationTenants.map((t) => (
                    <div key={t.businessId} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', borderRadius: '8px', border: '1px solid var(--vf-border)' }}>
                      <span><strong>{t.businessName}</strong> ({t.plan})</span>
                      <StatusBadge tone="warn">{t.used} / {t.limit} ({t.utilizationPct}%)</StatusBadge>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div style={{ color: 'var(--vf-text-muted-canvas)' }}>
                All tenants are currently below 80% of their monthly dispatch limit.
              </div>
            )}
          </div>
        ) : null}
      </Card>
    </div>
  );
}

export function BullMqQueueSection({ repository, onStatus, onError }: Slice3SectionProps) {
  const [queueStats, setQueueStats] = useState<AdminQueueStatsResult | null>(null);
  const [busy, setBusy] = useState(false);
  const loadQueue = async () => {
    try {
      if (!repository.getQueuesStatus) return;
      setQueueStats(await repository.getQueuesStatus());
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to load BullMQ queue status");
    }
  };
  useEffect(() => { void loadQueue(); }, []);
  const handleQueueAction = async (action: "pause" | "resume" | "retry-failed" | "clean-failed") => {
    if (!repository.controlQueues) return;
    setBusy(true);
    try {
      setQueueStats(await repository.controlQueues(action));
      onStatus(`Executed queue action: ${action}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Queue action failed");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 700 }}>BullMQ Queue &amp; Worker Controls</h2>
          <p style={{ margin: "2px 0 0", fontSize: "12px", color: "var(--vf-text-muted-canvas)" }}>
            Inspect live Redis queue depth and pause, resume, or bulk-retry failed dispatch jobs.
          </p>
        </div>
        <OutlinePillButton type="button" disabled={busy} onClick={() => void loadQueue()}>Refresh Queue</OutlinePillButton>
      </div>
      {queueStats ? (
        <div style={{ marginTop: "12px", display: "flex", flexDirection: "column", gap: "10px", fontSize: "12px" }}>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
            <StatusBadge tone={queueStats.isPaused ? "warn" : "ok"}>{queueStats.queueName}: {queueStats.isPaused ? "PAUSED" : "RUNNING"}</StatusBadge>
            <span>Waiting: <strong>{queueStats.counts.waiting}</strong></span>
            <span>Active: <strong>{queueStats.counts.active}</strong></span>
            <span>Delayed: <strong>{queueStats.counts.delayed}</strong></span>
            <span>Failed: <strong>{queueStats.counts.failed}</strong></span>
            <span>Completed: <strong>{queueStats.counts.completed}</strong></span>
          </div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <OutlinePillButton type="button" disabled={busy} onClick={() => void handleQueueAction(queueStats.isPaused ? "resume" : "pause")}>{queueStats.isPaused ? "Resume Worker Queue" : "Pause Worker Queue"}</OutlinePillButton>
            <OutlinePillButton type="button" disabled={busy || queueStats.counts.failed === 0} onClick={() => void handleQueueAction("retry-failed")}>Retry Failed Jobs ({queueStats.counts.failed})</OutlinePillButton>
            <OutlinePillButton type="button" disabled={busy || queueStats.counts.failed === 0} onClick={() => void handleQueueAction("clean-failed")}>Clean Failed Jobs</OutlinePillButton>
          </div>
        </div>
      ) : null}
    </Card>
  );
}

export function PlatformFlagsAndTelemetrySection({ repository, onStatus, onError }: Slice3SectionProps) {
  const [flags, setFlags] = useState<AdminFeatureFlags | null>(null);
  const [bannerDraft, setBannerDraft] = useState("");
  const [obsStatus, setObsStatus] = useState<AdminObservabilityStatusResult | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    Promise.all([
      repository.getFeatureFlags ? repository.getFeatureFlags() : Promise.resolve(null),
      repository.getObservabilityStatus ? repository.getObservabilityStatus() : Promise.resolve(null),
    ]).then(([fRes, oRes]) => {
      if (fRes) { setFlags(fRes.flags); setBannerDraft(fRes.flags.maintenanceBanner); }
      if (oRes) setObsStatus(oRes);
    }).catch((err) => onError(err instanceof Error ? err.message : "Failed to load feature flag controls"));
  }, []);
  const handleSaveFlags = async (patch: Partial<Omit<AdminFeatureFlags, "updatedAt" | "updatedByAdminId">>) => {
    if (!repository.updateFeatureFlags) return;
    setBusy(true);
    try {
      const updated = await repository.updateFeatureFlags(patch);
      setFlags(updated.flags);
      setBannerDraft(updated.flags.maintenanceBanner);
      onStatus("Updated platform feature flags & safety switches.");
    } catch (err) {
      onError(err instanceof Error ? err.message : "Failed to update feature flags");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <Card>
        <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 700 }}>Feature Flags &amp; Maintenance Banner Toggles</h2>
        <p style={{ margin: "2px 0 12px", fontSize: "12px", color: "var(--vf-text-muted-canvas)" }}>
          Toggle global platform switches and configure a system-wide maintenance notice without redeploying.
        </p>
        {flags ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "12px" }}>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <OutlinePillButton type="button" disabled={busy} onClick={() => void handleSaveFlags({ signupsEnabled: !flags.signupsEnabled })}>Signups: {flags.signupsEnabled ? "ENABLED" : "DISABLED"}</OutlinePillButton>
              <OutlinePillButton type="button" disabled={busy} onClick={() => void handleSaveFlags({ outboundSmsEnabled: !flags.outboundSmsEnabled })}>Global SMS: {flags.outboundSmsEnabled ? "ENABLED" : "DISABLED"}</OutlinePillButton>
              <OutlinePillButton type="button" disabled={busy} onClick={() => void handleSaveFlags({ outboundEmailEnabled: !flags.outboundEmailEnabled })}>Global Email: {flags.outboundEmailEnabled ? "ENABLED" : "DISABLED"}</OutlinePillButton>
              <OutlinePillButton type="button" disabled={busy} onClick={() => void handleSaveFlags({ strictGeoBlockEnabled: !flags.strictGeoBlockEnabled })}>Geo/IP Rules: {flags.strictGeoBlockEnabled ? "ENFORCED" : "BYPASSED"}</OutlinePillButton>
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
              <input type="text" placeholder="Maintenance banner message (leave empty to hide)" value={bannerDraft} onChange={(e) => setBannerDraft(e.target.value)} style={{ flex: "1 1 260px", padding: "7px 10px", borderRadius: "8px", border: "1px solid var(--vf-border)", background: "var(--vf-surface)", color: "inherit" }} />
              <PrimaryPillButton type="button" disabled={busy} onClick={() => void handleSaveFlags({ maintenanceBanner: bannerDraft })}>Save Banner</PrimaryPillButton>
            </div>
          </div>
        ) : null}
      </Card>
      <Card>
        <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 700 }}>External Observability &amp; Telemetry Sinks</h2>
        <p style={{ margin: "2px 0 10px", fontSize: "12px", color: "var(--vf-text-muted-canvas)" }}>
          PII-redacted error reporting, product analytics, consent-aware GA4, and W3C OpenTelemetry trace propagation.
        </p>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", fontSize: "12px" }}>
          <StatusBadge tone="ok">PII Redaction: Active</StatusBadge>
          <StatusBadge tone={obsStatus?.sinks.sentry.configured ? "ok" : "neutral"}>Sentry: {obsStatus?.sinks.sentry.configured ? "Connected" : "Env Standby"}</StatusBadge>
          <StatusBadge tone={obsStatus?.sinks.posthog.configured ? "ok" : "neutral"}>PostHog: {obsStatus?.sinks.posthog.configured ? "Connected" : "Env Standby"}</StatusBadge>
          <StatusBadge tone={obsStatus?.sinks.openTelemetry.configured ? "ok" : "neutral"}>OpenTelemetry OTLP: {obsStatus?.sinks.openTelemetry.configured ? "Exporting" : "W3C Trace Headers Active"}</StatusBadge>
        </div>
      </Card>
    </div>
  );
}

export function OpsFlagsSection({ repository, onStatus, onError }: Slice3SectionProps) {
  const [queueStats, setQueueStats] = useState<AdminQueueStatsResult | null>(null);
  const [flags, setFlags] = useState<AdminFeatureFlags | null>(null);
  const [bannerDraft, setBannerDraft] = useState('');
  const [obsStatus, setObsStatus] = useState<AdminObservabilityStatusResult | null>(null);
  const [busy, setBusy] = useState(false);

  const loadOps = async () => {
    try {
      const [qRes, fRes, oRes] = await Promise.all([
        repository.getQueuesStatus ? repository.getQueuesStatus() : Promise.resolve(null),
        repository.getFeatureFlags ? repository.getFeatureFlags() : Promise.resolve(null),
        repository.getObservabilityStatus ? repository.getObservabilityStatus() : Promise.resolve(null),
      ]);
      if (qRes) setQueueStats(qRes);
      if (fRes) {
        setFlags(fRes.flags);
        setBannerDraft(fRes.flags.maintenanceBanner);
      }
      if (oRes) setObsStatus(oRes);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to load queue & feature flag controls');
    }
  };

  useEffect(() => {
    void loadOps();
  }, []);

  const handleQueueAction = async (action: 'pause' | 'resume' | 'retry-failed' | 'clean-failed') => {
    if (!repository.controlQueues) return;
    setBusy(true);
    try {
      const updated = await repository.controlQueues(action);
      setQueueStats(updated);
      onStatus(`Executed queue action: ${action}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Queue action failed');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveFlags = async (patch: Partial<Omit<AdminFeatureFlags, 'updatedAt' | 'updatedByAdminId'>>) => {
    if (!repository.updateFeatureFlags) return;
    setBusy(true);
    try {
      const updated = await repository.updateFeatureFlags(patch);
      setFlags(updated.flags);
      setBannerDraft(updated.flags.maintenanceBanner);
      onStatus('Updated platform feature flags & safety switches.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update feature flags');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* BullMQ Queue & Worker Controls */}
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>
              BullMQ Queue &amp; Worker Controls
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--vf-text-muted-canvas)' }}>
              Inspect live Redis queue depth and pause, resume, or bulk-retry failed dispatch jobs.
            </p>
          </div>
          <OutlinePillButton type="button" disabled={busy} onClick={() => void loadOps()}>
            Refresh Queue
          </OutlinePillButton>
        </div>

        {queueStats ? (
          <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12px' }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <StatusBadge tone={queueStats.isPaused ? 'warn' : 'ok'}>
                {queueStats.queueName}: {queueStats.isPaused ? 'PAUSED' : 'RUNNING'}
              </StatusBadge>
              <span>Waiting: <strong>{queueStats.counts.waiting}</strong></span>
              <span>Active: <strong>{queueStats.counts.active}</strong></span>
              <span>Delayed: <strong>{queueStats.counts.delayed}</strong></span>
              <span>Failed: <strong>{queueStats.counts.failed}</strong></span>
              <span>Completed: <strong>{queueStats.counts.completed}</strong></span>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <OutlinePillButton type="button" disabled={busy} onClick={() => void handleQueueAction(queueStats.isPaused ? 'resume' : 'pause')}>
                {queueStats.isPaused ? 'Resume Worker Queue' : 'Pause Worker Queue'}
              </OutlinePillButton>
              <OutlinePillButton type="button" disabled={busy || queueStats.counts.failed === 0} onClick={() => void handleQueueAction('retry-failed')}>
                Retry Failed Jobs ({queueStats.counts.failed})
              </OutlinePillButton>
              <OutlinePillButton type="button" disabled={busy || queueStats.counts.failed === 0} onClick={() => void handleQueueAction('clean-failed')}>
                Clean Failed Jobs
              </OutlinePillButton>
            </div>
          </div>
        ) : null}
      </Card>

      {/* Feature Flags & Maintenance Banner */}
      <Card>
        <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>
          Feature Flags &amp; Maintenance Banner Toggles
        </h2>
        <p style={{ margin: '2px 0 12px', fontSize: '12px', color: 'var(--vf-text-muted-canvas)' }}>
          Toggle global platform switches and configure a system-wide maintenance notice without redeploying.
        </p>

        {flags ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12px' }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <OutlinePillButton type="button" disabled={busy} onClick={() => void handleSaveFlags({ signupsEnabled: !flags.signupsEnabled })}>
                Signups: {flags.signupsEnabled ? 'ENABLED' : 'DISABLED'}
              </OutlinePillButton>
              <OutlinePillButton type="button" disabled={busy} onClick={() => void handleSaveFlags({ outboundSmsEnabled: !flags.outboundSmsEnabled })}>
                Global SMS: {flags.outboundSmsEnabled ? 'ENABLED' : 'DISABLED'}
              </OutlinePillButton>
              <OutlinePillButton type="button" disabled={busy} onClick={() => void handleSaveFlags({ outboundEmailEnabled: !flags.outboundEmailEnabled })}>
                Global Email: {flags.outboundEmailEnabled ? 'ENABLED' : 'DISABLED'}
              </OutlinePillButton>
              <OutlinePillButton type="button" disabled={busy} onClick={() => void handleSaveFlags({ strictGeoBlockEnabled: !flags.strictGeoBlockEnabled })}>
                Geo/IP Rules: {flags.strictGeoBlockEnabled ? 'ENFORCED' : 'BYPASSED'}
              </OutlinePillButton>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <input
                type="text"
                placeholder="Maintenance banner message (leave empty to hide)"
                value={bannerDraft}
                onChange={(e) => setBannerDraft(e.target.value)}
                style={{ flex: '1 1 260px', padding: '7px 10px', borderRadius: '8px', border: '1px solid var(--vf-border)', background: 'var(--vf-surface)', color: 'inherit' }}
              />
              <PrimaryPillButton type="button" disabled={busy} onClick={() => void handleSaveFlags({ maintenanceBanner: bannerDraft })}>
                Save Banner
              </PrimaryPillButton>
            </div>
          </div>
        ) : null}
      </Card>

      {/* External Observability & Telemetry (Sentry, PostHog, GA4, OpenTelemetry) */}
      <Card>
        <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>
          External Observability &amp; Telemetry Sinks
        </h2>
        <p style={{ margin: '2px 0 10px', fontSize: '12px', color: 'var(--vf-text-muted-canvas)' }}>
          PII-redacted error reporting, product analytics, consent-aware GA4, and W3C OpenTelemetry trace propagation.
        </p>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', fontSize: '12px' }}>
          <StatusBadge tone="ok">PII Redaction: Active</StatusBadge>
          <StatusBadge tone={obsStatus?.sinks.sentry.configured ? 'ok' : 'neutral'}>
            Sentry: {obsStatus?.sinks.sentry.configured ? 'Connected' : 'Env Standby'}
          </StatusBadge>
          <StatusBadge tone={obsStatus?.sinks.posthog.configured ? 'ok' : 'neutral'}>
            PostHog: {obsStatus?.sinks.posthog.configured ? 'Connected' : 'Env Standby'}
          </StatusBadge>
          <StatusBadge tone={obsStatus?.sinks.openTelemetry.configured ? 'ok' : 'neutral'}>
            OpenTelemetry OTLP: {obsStatus?.sinks.openTelemetry.configured ? 'Exporting' : 'W3C Trace Headers Active'}
          </StatusBadge>
        </div>
      </Card>
    </div>
  );
}
