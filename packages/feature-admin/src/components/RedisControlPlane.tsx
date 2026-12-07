import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Lock,
  Play,
  RefreshCw,
  Search,
  Shield,
  Sliders,
  Terminal,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  AdminRepository,
  RedisCliResult,
  RedisKeyInspectResult,
  RedisOverviewResult,
  RedisScanKeysResult,
  RedisSecurityResult,
  RedisSlowlogResult,
} from '@vouchflow/core-domain';
import {
  Card,
  OutlinePillButton,
  PrimaryPillButton,
  StatusBadge,
} from '@vouchflow/core-ui';

export interface RedisControlPlaneProps {
  subRoute: string;
  repository: AdminRepository;
  onStatus: (msg: string) => void;
  onError: (msg: string) => void;
  onOpenCli: (cmd: string) => void;
}

export function RedisControlPlane({
  subRoute,
  repository,
  onStatus,
  onError,
  onOpenCli,
}: RedisControlPlaneProps) {
  const [overview, setOverview] = useState<RedisOverviewResult | null>(null);
  const [policyDraft, setPolicyDraft] = useState('noeviction');
  const [slowlog, setSlowlog] = useState<RedisSlowlogResult | null>(null);
  const [scanPattern, setScanPattern] = useState('*');
  const [scanResult, setScanResult] = useState<RedisScanKeysResult | null>(null);
  const [inspectedKey, setInspectedKey] = useState<RedisKeyInspectResult | null>(null);
  const [ttlDraft, setTtlDraft] = useState('300');
  const [redisCliDraft, setRedisCliDraft] = useState('INFO server');
  const [redisCliWriteUnlocked, setRedisCliWriteUnlocked] = useState(false);
  const [redisCliOutput, setRedisCliOutput] = useState<RedisCliResult | null>(null);
  const [securityData, setSecurityData] = useState<RedisSecurityResult | null>(null);
  const [busy, setBusy] = useState(false);

  const loadOverview = useCallback(async () => {
    if (!repository.getRedisOverview) return;
    setBusy(true);
    try {
      const res = await repository.getRedisOverview();
      setOverview(res);
      if (res.memory.evictionPolicy && res.memory.evictionPolicy !== 'unknown') {
        setPolicyDraft(res.memory.evictionPolicy);
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to load Redis telemetry');
    } finally {
      setBusy(false);
    }
  }, [repository, onError]);

  const loadKeys = useCallback(async (patternOverride?: string) => {
    if (!repository.scanRedisKeys) return;
    setBusy(true);
    try {
      const res = await repository.scanRedisKeys(patternOverride ?? scanPattern, 60);
      setScanResult(res);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to scan Redis keys');
    } finally {
      setBusy(false);
    }
  }, [repository, scanPattern, onError]);

  useEffect(() => {
    if (
      subRoute === '/admin/redis/overview' ||
      subRoute === '/admin/redis/metrics' ||
      subRoute === '/admin/redis/alerts'
    ) {
      void loadOverview();
    } else if (subRoute === '/admin/redis/slowlog' && repository.getRedisSlowlog) {
      repository
        .getRedisSlowlog(25)
        .then(setSlowlog)
        .catch((err) => onError(err instanceof Error ? err.message : 'Failed to load Redis slowlog'));
    } else if (subRoute === '/admin/redis/browser') {
      void loadKeys('*');
    } else if (subRoute === '/admin/redis/security' && repository.getRedisSecurity) {
      repository
        .getRedisSecurity()
        .then(setSecurityData)
        .catch((err) => onError(err instanceof Error ? err.message : 'Failed to load Redis ACL & clients'));
    }
  }, [subRoute, loadOverview, loadKeys, repository, onError]);

  const handleSaveEvictionPolicy = async () => {
    if (!repository.updateRedisConfig) return;
    setBusy(true);
    try {
      const updated = await repository.updateRedisConfig(policyDraft);
      onStatus(`Updated Redis maxmemory-policy to "${updated.evictionPolicy}".`);
      await loadOverview();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update eviction policy');
    } finally {
      setBusy(false);
    }
  };

  const handleResetSlowlog = async () => {
    if (!repository.resetRedisSlowlog) return;
    setBusy(true);
    try {
      await repository.resetRedisSlowlog();
      setSlowlog({ entries: [] });
      onStatus('Reset Redis slowlog buffer.');
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to reset slowlog');
    } finally {
      setBusy(false);
    }
  };

  const handleInspectKey = async (key: string) => {
    if (!repository.inspectRedisKey) return;
    try {
      setInspectedKey(await repository.inspectRedisKey(key));
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to inspect Redis key');
    }
  };

  const handleMutateKey = async (key: string, action: 'DEL' | 'EXPIRE' | 'PERSIST') => {
    if (!repository.mutateRedisKey) return;
    try {
      await repository.mutateRedisKey({
        key,
        action,
        ttlSeconds: action === 'EXPIRE' ? Number(ttlDraft || '300') : undefined,
      });
      onStatus(`Executed ${action} on Redis key "${key}".`);
      if (action === 'DEL') {
        setInspectedKey(null);
      } else {
        await handleInspectKey(key);
      }
      await loadKeys();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to mutate Redis key');
    }
  };

  const handleRunRedisCli = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repository.executeRedisCli) return;
    setBusy(true);
    try {
      const res = await repository.executeRedisCli({
        command: redisCliDraft,
        allowWrite: redisCliWriteUnlocked,
      });
      setRedisCliOutput(res);
      onStatus(`Executed ${res.command} (${res.mode}) in ${res.durationMs}ms.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'redis-cli command failed');
    } finally {
      setBusy(false);
    }
  };

  // 1. Overview & Config
  if (subRoute === '/admin/redis/overview') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
          <Card>
            <div style={{ fontSize: '12px', opacity: 0.75 }}>Dataset Memory</div>
            <strong style={{ fontSize: '22px' }}>{overview?.memory.usedMemoryHuman ?? '—'}</strong>
            <div style={{ fontSize: '11px', color: 'var(--vf-text-muted-surface)', marginTop: '4px' }}>
              Peak: {overview?.memory.usedMemoryPeakHuman ?? '—'} · Redis {overview?.server.redisVersion ?? ''}
            </div>
          </Card>
          <Card>
            <div style={{ fontSize: '12px', opacity: 0.75 }}>Throughput &amp; Latency</div>
            <strong style={{ fontSize: '22px' }}>
              {overview?.throughput.instantaneousOpsPerSec ?? 0} Ops/s · {overview?.pingLatencyMs ?? 0}ms
            </strong>
            <div style={{ fontSize: '11px', color: 'var(--vf-text-muted-surface)', marginTop: '4px' }}>
              Hit rate: {overview?.throughput.hitRatePercent ?? 100}%
            </div>
          </Card>
          <Card>
            <div style={{ fontSize: '12px', opacity: 0.75 }}>Connected Clients</div>
            <strong style={{ fontSize: '22px' }}>
              {overview?.clients.connectedClients ?? 0} / {overview?.clients.maxClients ?? 10000}
            </strong>
            <div style={{ fontSize: '11px', color: 'var(--vf-text-muted-surface)', marginTop: '4px' }}>
              Blocked: {overview?.clients.blockedClients ?? 0} · Rejected: {overview?.clients.rejectedConnections ?? 0}
            </div>
          </Card>
          <Card>
            <div style={{ fontSize: '12px', opacity: 0.75 }}>Total Keyspace</div>
            <strong style={{ fontSize: '22px' }}>{overview?.keyspace.totalKeys ?? 0} keys</strong>
            <div style={{ fontSize: '11px', color: 'var(--vf-text-muted-surface)', marginTop: '4px' }}>
              Evicted: {overview?.throughput.evictedKeys ?? 0} · Expired: {overview?.throughput.expiredKeys ?? 0}
            </div>
          </Card>
        </div>

        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '15px' }}>Data Eviction Policy (maxmemory-policy)</h3>
              <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--vf-text-muted-surface)' }}>
                BullMQ requires <code>noeviction</code> so queued dispatch jobs are never dropped under memory pressure.
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <select
                aria-label="Redis eviction policy"
                className="vf-auth-input"
                value={policyDraft}
                onChange={(e) => setPolicyDraft(e.target.value)}
              >
                <option value="noeviction">noeviction (Recommended for BullMQ)</option>
                <option value="volatile-lru">volatile-lru</option>
                <option value="allkeys-lru">allkeys-lru</option>
                <option value="volatile-ttl">volatile-ttl</option>
              </select>
              <PrimaryPillButton type="button" disabled={busy} onClick={() => void handleSaveEvictionPolicy()}>
                Apply Policy
              </PrimaryPillButton>
              <OutlinePillButton type="button" disabled={busy} onClick={() => void loadOverview()}>
                <RefreshCw size={13} />
                Refresh
              </OutlinePillButton>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  // 2. Metrics
  if (subRoute === '/admin/redis/metrics') {
    return (
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Activity size={17} />
            <h2 style={{ margin: 0, fontSize: '16px' }}>Redis Telemetry Counters</h2>
          </div>
          <OutlinePillButton type="button" disabled={busy} onClick={() => void loadOverview()}>
            <RefreshCw size={13} />
            Refresh Telemetry
          </OutlinePillButton>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '12px', fontSize: '13px' }}>
          <div style={{ padding: '12px', borderRadius: '12px', background: 'var(--vf-surface-subtle)' }}>
            <div style={{ fontSize: '11px', opacity: 0.75 }}>Total Commands Processed</div>
            <strong>{overview?.throughput.totalCommandsProcessed.toLocaleString() ?? 0}</strong>
          </div>
          <div style={{ padding: '12px', borderRadius: '12px', background: 'var(--vf-surface-subtle)' }}>
            <div style={{ fontSize: '11px', opacity: 0.75 }}>Keyspace Hits / Misses</div>
            <strong>
              {overview?.throughput.keyspaceHits.toLocaleString() ?? 0} / {overview?.throughput.keyspaceMisses.toLocaleString() ?? 0}
            </strong>
          </div>
          <div style={{ padding: '12px', borderRadius: '12px', background: 'var(--vf-surface-subtle)' }}>
            <div style={{ fontSize: '11px', opacity: 0.75 }}>Fragmentation Ratio</div>
            <strong>{overview?.memory.fragmentationRatio ?? 1}</strong>
          </div>
          <div style={{ padding: '12px', borderRadius: '12px', background: 'var(--vf-surface-subtle)' }}>
            <div style={{ fontSize: '11px', opacity: 0.75 }}>Instance Uptime</div>
            <strong>{Math.floor((overview?.server.uptimeSeconds ?? 0) / 3600)}h</strong>
          </div>
        </div>
      </Card>
    );
  }

  // 3. Slowlog
  if (subRoute === '/admin/redis/slowlog') {
    return (
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sliders size={17} />
            <h2 style={{ margin: 0, fontSize: '16px' }}>Redis Slowlog Entries</h2>
          </div>
          <OutlinePillButton type="button" disabled={busy} onClick={() => void handleResetSlowlog()}>
            Reset Slowlog
          </OutlinePillButton>
        </div>
        {(slowlog?.entries ?? []).length === 0 ? (
          <p style={{ margin: 0, fontSize: '13px', color: 'var(--vf-text-muted-surface)' }}>
            No slow Redis commands recorded.
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--vf-border)' }}>
                  <th style={{ padding: '8px' }}>ID</th>
                  <th style={{ padding: '8px' }}>Timestamp</th>
                  <th style={{ padding: '8px' }}>Duration (µs)</th>
                  <th style={{ padding: '8px' }}>Command</th>
                </tr>
              </thead>
              <tbody>
                {slowlog!.entries.map((entry) => (
                  <tr key={entry.id} style={{ borderTop: '1px solid var(--vf-border)' }}>
                    <td style={{ padding: '8px' }}>{entry.id}</td>
                    <td style={{ padding: '8px' }}>{new Date(entry.timestamp).toLocaleString()}</td>
                    <td style={{ padding: '8px' }}><strong>{entry.durationMicros.toLocaleString()} µs</strong></td>
                    <td style={{ padding: '8px', fontFamily: 'monospace' }}>{entry.command}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    );
  }

  // 4. Alerts
  if (subRoute === '/admin/redis/alerts') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {(overview?.alerts ?? []).map((a, idx) => (
          <Card key={idx}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <AlertCircle size={16} />
              <StatusBadge tone={a.severity === 'warn' ? 'warn' : 'ok'}>
                {a.severity.toUpperCase()}
              </StatusBadge>
              <strong>{a.title}</strong>
            </div>
            <p style={{ margin: 0, fontSize: '12px', color: 'var(--vf-text-muted-surface)' }}>{a.detail}</p>
          </Card>
        ))}
      </div>
    );
  }

  // 5. Data Browser & redis-cli
  if (subRoute === '/admin/redis/browser') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '12px', flexWrap: 'wrap' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '16px' }}>Redis Insight Keyspace Browser</h2>
              <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--vf-text-muted-surface)' }}>
                Non-blocking <code>SCAN</code> explorer across BullMQ queues (<code>bull:*</code>), rate-limiters, and idempotency keys.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {(['*', 'bull:*', 'rl:*', 'idemp:*'] as const).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={scanPattern === preset ? 'vf-btn-primary' : 'vf-btn-outline'}
                  style={{ padding: '5px 10px', fontSize: '12px' }}
                  onClick={() => {
                    setScanPattern(preset);
                    void loadKeys(preset);
                  }}
                >
                  {preset}
                </button>
              ))}
              <input
                type="text"
                aria-label="Redis key pattern"
                className="vf-auth-input"
                style={{ width: '150px' }}
                value={scanPattern}
                onChange={(e) => setScanPattern(e.target.value)}
              />
              <PrimaryPillButton type="button" disabled={busy} onClick={() => void loadKeys()}>
                <Search size={13} />
                Scan
              </PrimaryPillButton>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--vf-border)' }}>
                  <th style={{ padding: '8px' }}>Key</th>
                  <th style={{ padding: '8px' }}>Type</th>
                  <th style={{ padding: '8px' }}>TTL</th>
                  <th style={{ padding: '8px' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {(scanResult?.keys ?? []).map((item) => (
                  <tr key={item.key} style={{ borderTop: '1px solid var(--vf-border)' }}>
                    <td style={{ padding: '8px', fontFamily: 'monospace' }}>{item.key}</td>
                    <td style={{ padding: '8px' }}><StatusBadge tone="neutral">{item.type}</StatusBadge></td>
                    <td style={{ padding: '8px' }}>{item.ttlSeconds === -1 ? 'Persistent' : `${item.ttlSeconds}s`}</td>
                    <td style={{ padding: '8px' }}>
                      <OutlinePillButton type="button" onClick={() => void handleInspectKey(item.key)}>
                        Inspect
                      </OutlinePillButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {inspectedKey ? (
            <div style={{ marginTop: '14px', padding: '12px', borderRadius: '12px', background: 'var(--vf-surface-subtle)', border: '1px solid var(--vf-border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
                <div>
                  <strong>{inspectedKey.key}</strong> ({inspectedKey.type}) · TTL:{' '}
                  {inspectedKey.ttlSeconds === -1 ? 'Persistent' : `${inspectedKey.ttlSeconds}s`}
                  {inspectedKey.memoryBytes !== null ? ` · ${inspectedKey.memoryBytes} B` : ''}
                </div>
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                  <input
                    type="number"
                    min={1}
                    aria-label="Key TTL seconds"
                    className="vf-auth-input"
                    style={{ width: '85px' }}
                    value={ttlDraft}
                    onChange={(e) => setTtlDraft(e.target.value)}
                  />
                  <OutlinePillButton type="button" onClick={() => void handleMutateKey(inspectedKey.key, 'EXPIRE')}>
                    Set TTL
                  </OutlinePillButton>
                  <OutlinePillButton type="button" onClick={() => void handleMutateKey(inspectedKey.key, 'PERSIST')}>
                    Persist
                  </OutlinePillButton>
                  <OutlinePillButton type="button" onClick={() => void handleMutateKey(inspectedKey.key, 'DEL')}>
                    <Trash2 size={12} /> Delete
                  </OutlinePillButton>
                </div>
              </div>
              <pre style={{ margin: 0, fontSize: '11px', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                {JSON.stringify(inspectedKey.preview, null, 2)}
              </pre>
            </div>
          ) : null}
        </Card>

        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', marginBottom: '10px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Terminal size={16} />
              <strong>Interactive redis-cli Console</strong>
              <StatusBadge tone={redisCliWriteUnlocked ? 'warn' : 'ok'}>
                {redisCliWriteUnlocked ? 'WRITE UNLOCKED' : 'READ-ONLY'}
              </StatusBadge>
            </div>
            <OutlinePillButton type="button" onClick={() => setRedisCliWriteUnlocked((v) => !v)}>
              {redisCliWriteUnlocked ? <Lock size={13} /> : <Unlock size={13} />}
              {redisCliWriteUnlocked ? 'Lock Read-Only' : 'Unlock Write Mode'}
            </OutlinePillButton>
          </div>
          <form onSubmit={handleRunRedisCli} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <input
              type="text"
              aria-label="redis-cli command input"
              className="vf-auth-input"
              style={{ flex: 1, fontFamily: 'monospace' }}
              value={redisCliDraft}
              onChange={(e) => setRedisCliDraft(e.target.value)}
              placeholder="PING, DBSIZE, INFO memory, TTL <key>, LLEN bull:review-dispatch-queue:wait"
            />
            <PrimaryPillButton type="submit" disabled={busy}>
              <Play size={13} /> Execute
            </PrimaryPillButton>
          </form>
          {redisCliOutput ? (
            <pre style={{ marginTop: '10px', padding: '10px', borderRadius: '10px', background: '#0d1117', color: '#e6edf3', fontSize: '12px', overflowX: 'auto' }}>
              {JSON.stringify(redisCliOutput.result, null, 2)}
            </pre>
          ) : null}
        </Card>
      </div>
    );
  }

  // 6. Access & ACL Security
  return (
    <Card>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Shield size={17} />
          <h2 style={{ margin: 0, fontSize: '16px' }}>Redis ACL Users, TLS &amp; Connected Clients</h2>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <StatusBadge tone={securityData?.tlsEnabled ? 'ok' : 'neutral'}>
            TLS: {securityData?.tlsEnabled ? 'ENCRYPTED (rediss://)' : 'INTERNAL VPC / PLAINTEXT'}
          </StatusBadge>
          <OutlinePillButton type="button" onClick={() => onOpenCli('queues status')}>
            <Terminal size={13} /> Check Queues
          </OutlinePillButton>
        </div>
      </div>

      <div style={{ marginBottom: '12px' }}>
        <strong style={{ fontSize: '13px' }}>ACL Rules (User: {securityData?.currentUser ?? 'default'})</strong>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '6px' }}>
          {(securityData?.aclUsers ?? []).map((rule, i) => (
            <code key={i} style={{ padding: '6px 8px', borderRadius: '6px', background: 'var(--vf-surface-subtle)', fontSize: '11px' }}>
              {rule}
            </code>
          ))}
        </div>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
          <thead>
            <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--vf-border)' }}>
              <th style={{ padding: '8px' }}>Client ID</th>
              <th style={{ padding: '8px' }}>Address</th>
              <th style={{ padding: '8px' }}>Name</th>
              <th style={{ padding: '8px' }}>Last Cmd</th>
              <th style={{ padding: '8px' }}>Idle</th>
            </tr>
          </thead>
          <tbody>
            {(securityData?.clients ?? []).map((c) => (
              <tr key={c.id} style={{ borderTop: '1px solid var(--vf-border)' }}>
                <td style={{ padding: '8px' }}>{c.id}</td>
                <td style={{ padding: '8px', fontFamily: 'monospace' }}>{c.addr}</td>
                <td style={{ padding: '8px' }}>{c.name}</td>
                <td style={{ padding: '8px' }}><code>{c.cmd}</code></td>
                <td style={{ padding: '8px' }}>{c.idleSeconds}s</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
