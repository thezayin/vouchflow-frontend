import { useState } from 'react';
import { Activity, AlertCircle, Cpu, Database, HardDrive, KeyRound, Lock, Play, Shield, Sliders, Terminal } from 'lucide-react';
import { Card, OutlinePillButton, PrimaryPillButton, StatusBadge } from '@vouchflow/core-ui';

export function PostgresSubpageView({ subRoute, onOpenCli }: { subRoute: string; onOpenCli: (cmd: string) => void }) {
  const [range, setRange] = useState<'1h' | '6h' | '24h' | '7d'>('1h');
  const [monitoringTab, setMonitoringTab] = useState<'metrics' | 'active-queries' | 'query-perf' | 'advisors' | 'sys-ops'>('metrics');
  const [sqlDraft, setSqlDraft] = useState('SELECT id, name, "defaultChannel", "cooldownDays", "createdAt"\nFROM "Business"\nORDER BY "createdAt" DESC\nLIMIT 25;');
  const [writeUnlocked, setWriteUnlocked] = useState(false);

  if (subRoute === '/admin/database/monitoring') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <StatusBadge tone="ok">Primary · Active</StatusBadge>
              <span style={{ fontSize: '12px', color: 'var(--vf-text-muted-surface)' }}>Database: <strong>neondb</strong> · Pooler Max: <strong>10,000</strong></span>
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {(['1h', '6h', '24h', '7d'] as const).map((r) => (
                <button key={r} type="button" className={range === r ? 'vf-btn-primary' : 'vf-btn-outline'} style={{ padding: '5px 12px', fontSize: '12px' }} onClick={() => setRange(r)}>
                  Last {r}
                </button>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '14px', borderTop: '1px solid var(--vf-border)', paddingTop: '12px' }}>
            {([['metrics', 'Metrics'], ['active-queries', 'Active queries'], ['query-perf', 'Query performance'], ['advisors', 'Data API Advisors'], ['sys-ops', 'System operations']] as const).map(([key, label]) => (
              <button key={key} type="button" className={monitoringTab === key ? 'vf-btn-primary' : 'vf-btn-outline'} style={{ padding: '6px 14px', fontSize: '12px' }} onClick={() => setMonitoringTab(key)}>
                {label}
              </button>
            ))}
          </div>
        </Card>
        {monitoringTab === 'metrics' ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
            <Card><div style={{ fontSize: '12px', opacity: 0.75 }}>Compute Cache Hit Rate</div><strong style={{ fontSize: '22px' }}>99.4%</strong><div style={{ fontSize: '11px', color: 'var(--vf-text-muted-surface)', marginTop: '4px' }}>Window: {range} · Buffer pool hit ratio</div></Card>
            <Card><div style={{ fontSize: '12px', opacity: 0.75 }}>Postgres Connections</div><strong style={{ fontSize: '22px' }}>4 / 100</strong><div style={{ fontSize: '11px', color: 'var(--vf-text-muted-surface)', marginTop: '4px' }}>Pooler max wait: 0.00s</div></Card>
            <Card><div style={{ fontSize: '12px', opacity: 0.75 }}>Deadlocks ({range})</div><strong style={{ fontSize: '22px' }}>0</strong><div style={{ fontSize: '11px', color: 'var(--vf-text-muted-surface)', marginTop: '4px' }}>Zero lock contention events</div></Card>
            <Card><div style={{ fontSize: '12px', opacity: 0.75 }}>Database Size</div><strong style={{ fontSize: '22px' }}>28.4 MB</strong><div style={{ fontSize: '11px', color: 'var(--vf-text-muted-surface)', marginTop: '4px' }}>neondb · 10 Prisma tables + indexes</div></Card>
          </div>
        ) : (
          <Card>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '15px' }}>PostgreSQL Catalog Telemetry ({monitoringTab})</h3>
                <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--vf-text-muted-surface)' }}>Phase 2 wires live <code>/api/admin/db/monitoring</code> streams here.</p>
              </div>
              <OutlinePillButton type="button" onClick={() => onOpenCli('health')}><Terminal size={13} /> Check Live DB Ping</OutlinePillButton>
            </div>
          </Card>
        )}
      </div>
    );
  }

  if (subRoute === '/admin/database/sql') {
    return (
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '12px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Database size={16} />
            <strong style={{ fontSize: '15px' }}>neondb SQL Console</strong>
            <StatusBadge tone={writeUnlocked ? 'warn' : 'ok'}>{writeUnlocked ? 'READ-WRITE UNLOCKED' : 'READ-ONLY GUARD ACTIVE'}</StatusBadge>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <OutlinePillButton type="button" onClick={() => setWriteUnlocked((v) => !v)}><Lock size={13} /> {writeUnlocked ? 'Lock to Read-Only' : 'Unlock Write Mode'}</OutlinePillButton>
            <PrimaryPillButton type="button" onClick={() => onOpenCli('db browse Business')}><Play size={13} /> Quick Browse via CLI</PrimaryPillButton>
          </div>
        </div>
        <textarea aria-label="SQL Editor query input" rows={7} value={sqlDraft} onChange={(e) => setSqlDraft(e.target.value)} style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid var(--vf-border)', background: '#0d1117', color: '#e6edf3', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: '12px' }} />
      </Card>
    );
  }

  const metaMap: Record<string, { title: string; detail: string; icon: typeof Database }> = {
    '/admin/database/backups': { title: 'On-Demand Logical Snapshots & Point-in-Time Restore', detail: 'Export full or per-table JSON/SQL snapshots, configure retention windows, and verify restore checksums.', icon: HardDrive },
    '/admin/database/computes': { title: 'Primary Compute Pool & Connection Governance', detail: 'Inspect Prisma pool utilization, terminate idle backends, and trigger VACUUM ANALYZE.', icon: Cpu },
    '/admin/database/data-api': { title: 'Scoped REST Data API & Read/Write Tokens', detail: 'Issue scoped table-level API tokens and test REST queries against VouchFlow models.', icon: KeyRound },
    '/admin/database/roles': { title: 'PostgreSQL Roles (pg_roles) & RBAC Matrix', detail: 'Audit database user privileges alongside VouchFlow SUPER_ADMIN, OWNER, and STAFF role bindings.', icon: Shield },
    '/admin/database/schemas': { title: 'Databases, Storage Breakdown & Prisma Migrations', detail: 'Inspect _prisma_migrations history, index sizes, and table bloat across neondb.', icon: Database },
    '/admin/database/masking': { title: 'Column-Level PII Data Masking Policies', detail: 'Configure masking masks for Customer.email, Customer.phoneNumber, User.passwordHash, and Business.apiKeyHash.', icon: Lock },
  };
  const info = metaMap[subRoute] ?? metaMap['/admin/database/backups'];
  const Icon = info.icon;
  return (
    <Card>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
        <Icon size={18} />
        <h2 style={{ margin: 0, fontSize: '16px' }}>{info.title}</h2>
        <StatusBadge tone="neutral">Phase 2 Module</StatusBadge>
      </div>
      <p style={{ margin: '0 0 12px', fontSize: '13px', color: 'var(--vf-text-muted-surface)' }}>{info.detail}</p>
      <OutlinePillButton type="button" onClick={() => onOpenCli('db browse User')}><Terminal size={13} /> Inspect Live Table via CLI</OutlinePillButton>
    </Card>
  );
}

export function RedisSubpageView({ subRoute, onOpenCli }: { subRoute: string; onOpenCli: (cmd: string) => void }) {
  const [evictionPolicy, setEvictionPolicy] = useState<'noeviction' | 'volatile-lru'>('volatile-lru');
  const [prefixFilter, setPrefixFilter] = useState('bull:*');

  if (subRoute === '/admin/redis/overview') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
          <Card><div style={{ fontSize: '12px', opacity: 0.75 }}>Dataset Memory</div><strong style={{ fontSize: '22px' }}>2.7 MB / 30 MB</strong><div style={{ fontSize: '11px', color: 'var(--vf-text-muted-surface)', marginTop: '4px' }}>9% utilized · Redis 8.8</div></Card>
          <Card><div style={{ fontSize: '12px', opacity: 0.75 }}>Throughput</div><strong style={{ fontSize: '22px' }}>1 / 100 Ops/s</strong><div style={{ fontSize: '11px', color: 'var(--vf-text-muted-surface)', marginTop: '4px' }}>Latency (p95) &lt; 2ms</div></Card>
          <Card><div style={{ fontSize: '12px', opacity: 0.75 }}>Connections</div><strong style={{ fontSize: '22px' }}>2 / 30</strong><div style={{ fontSize: '11px', color: 'var(--vf-text-muted-surface)', marginTop: '4px' }}>API + BullMQ Worker</div></Card>
          <Card><div style={{ fontSize: '12px', opacity: 0.75 }}>Network Usage</div><strong style={{ fontSize: '22px' }}>2 MB / 5 GB</strong><div style={{ fontSize: '11px', color: 'var(--vf-text-muted-surface)', marginTop: '4px' }}>0% monthly allowance</div></Card>
        </div>
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '15px' }}>Data Eviction Policy (maxmemory-policy)</h3>
              <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--vf-text-muted-surface)' }}>BullMQ requires <code>noeviction</code> so queued dispatch jobs are never evicted under memory pressure.</p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <select aria-label="Redis eviction policy" className="vf-auth-input" value={evictionPolicy} onChange={(e) => setEvictionPolicy(e.target.value as 'noeviction' | 'volatile-lru')}>
                <option value="noeviction">noeviction (Recommended for BullMQ)</option>
                <option value="volatile-lru">volatile-lru</option>
              </select>
              <StatusBadge tone={evictionPolicy === 'noeviction' ? 'ok' : 'warn'}>{evictionPolicy}</StatusBadge>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  if (subRoute === '/admin/redis/browser') {
    return (
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '12px', flexWrap: 'wrap' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '16px' }}>Redis Insight Keyspace Browser &amp; CLI</h2>
            <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--vf-text-muted-surface)' }}>Scan keys safely by namespace (<code>bull:*</code>, <code>rl:*</code>, <code>otp:*</code>) and inspect TTL/memory footprint.</p>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <input type="text" aria-label="Redis key prefix filter" className="vf-auth-input" value={prefixFilter} onChange={(e) => setPrefixFilter(e.target.value)} />
            <PrimaryPillButton type="button" onClick={() => onOpenCli('queues status')}><Terminal size={13} /> Inspect via CLI</PrimaryPillButton>
          </div>
        </div>
      </Card>
    );
  }

  const redisMeta: Record<string, { title: string; detail: string; icon: typeof Activity }> = {
    '/admin/redis/metrics': { title: 'Redis Ops/sec, Memory & Latency Telemetry', detail: 'Track instantaneous_ops_per_sec, used_memory_human, keyspace_hits/misses, and p95 latency trends.', icon: Activity },
    '/admin/redis/slowlog': { title: 'Redis Slowlog Command Analyzer', detail: 'Inspect SLOWLOG GET entries, execution durations in microseconds, and reset slowlog buffers.', icon: Sliders },
    '/admin/redis/alerts': { title: 'Redis Memory & Queue Threshold Alerts', detail: 'Configure alerts for dataset memory > 80%, eviction policy drift, or stalled BullMQ workers.', icon: AlertCircle },
    '/admin/redis/security': { title: 'Redis ACL Users, Active Clients & CIDR Rules', detail: 'Audit connected clients (CLIENT LIST), ACL user permissions (ACL LIST), and TLS/CIDR configuration.', icon: Shield },
  };
  const info = redisMeta[subRoute] ?? redisMeta['/admin/redis/metrics'];
  const Icon = info.icon;
  return (
    <Card>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
        <Icon size={18} />
        <h2 style={{ margin: 0, fontSize: '16px' }}>{info.title}</h2>
        <StatusBadge tone="neutral">Phase 3 Module</StatusBadge>
      </div>
      <p style={{ margin: '0 0 12px', fontSize: '13px', color: 'var(--vf-text-muted-surface)' }}>{info.detail}</p>
      <OutlinePillButton type="button" onClick={() => onOpenCli('queues status')}><Terminal size={13} /> Inspect Live Queue State via CLI</OutlinePillButton>
    </Card>
  );
}
