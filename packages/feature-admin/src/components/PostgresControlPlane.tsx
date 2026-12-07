import { useCallback, useEffect, useState } from 'react';
import {
  Cpu,
  Database,
  Download,
  HardDrive,
  KeyRound,
  Lock,
  Play,
  RefreshCw,
  Shield,
  Terminal,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  AdminRepository,
  DataMaskingRule,
  PostgresDataApiConfigResult,
  PostgresMonitoringResult,
  PostgresRolesResult,
  PostgresSchemasResult,
  PostgresSqlExecutionResult,
} from '@vouchflow/core-domain';
import {
  Card,
  OutlinePillButton,
  PrimaryPillButton,
  StatusBadge,
} from '@vouchflow/core-ui';

const PRISMA_MODELS = [
  'Business',
  'Subscription',
  'User',
  'AuthVerificationCode',
  'Customer',
  'ContactSuppression',
  'ProcessedStripeEvent',
  'ReviewRequest',
  'ActivityLog',
  'AccessBlockRule',
] as const;

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export interface PostgresControlPlaneProps {
  subRoute: string;
  repository: AdminRepository;
  onStatus: (msg: string) => void;
  onError: (msg: string) => void;
  onOpenCli: (cmd: string) => void;
}

export function PostgresControlPlane({
  subRoute,
  repository,
  onStatus,
  onError,
  onOpenCli,
}: PostgresControlPlaneProps) {
  // Monitoring state
  const [windowRange, setWindowRange] = useState<'1h' | '6h' | '24h' | '7d'>('1h');
  const [monitoringTab, setMonitoringTab] = useState<
    'metrics' | 'active-queries' | 'query-perf' | 'advisors' | 'sys-ops'
  >('metrics');
  const [monitoring, setMonitoring] = useState<PostgresMonitoringResult | null>(null);
  const [loadingMon, setLoadingMon] = useState(false);

  // SQL Editor state
  const [sqlDraft, setSqlDraft] = useState(
    'SELECT id, name, "defaultChannel", "cooldownDays", "createdAt"\nFROM "Business"\nORDER BY "createdAt" DESC\nLIMIT 25;'
  );
  const [writeUnlocked, setWriteUnlocked] = useState(false);
  const [sqlResult, setSqlResult] = useState<PostgresSqlExecutionResult | null>(null);
  const [runningSql, setRunningSql] = useState(false);

  // Snapshots & Maintenance state
  const [snapshotTables, setSnapshotTables] = useState<string[]>([...PRISMA_MODELS]);
  const [snapshotMaskPii, setSnapshotMaskPii] = useState(true);
  const [exportingSnapshot, setExportingSnapshot] = useState(false);
  const [maintTable, setMaintTable] = useState<string>('');
  const [runningMaint, setRunningMaint] = useState(false);

  // Schemas, Roles, Config/Masking state
  const [schemasData, setSchemasData] = useState<PostgresSchemasResult | null>(null);
  const [rolesData, setRolesData] = useState<PostgresRolesResult | null>(null);
  const [pgConfig, setPgConfig] = useState<PostgresDataApiConfigResult | null>(null);
  const [newTokenLabel, setNewTokenLabel] = useState('Read-Only BI Connector');
  const [issuedRawToken, setIssuedRawToken] = useState<string | null>(null);

  const loadMonitoring = useCallback(async () => {
    if (!repository.getPostgresMonitoring) return;
    setLoadingMon(true);
    try {
      const res = await repository.getPostgresMonitoring(windowRange);
      setMonitoring(res);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to load Postgres monitoring');
    } finally {
      setLoadingMon(false);
    }
  }, [repository, windowRange, onError]);

  useEffect(() => {
    if (subRoute === '/admin/database/monitoring' || subRoute === '/admin/database/computes') {
      void loadMonitoring();
    } else if (subRoute === '/admin/database/schemas' && repository.getPostgresSchemas) {
      repository
        .getPostgresSchemas()
        .then(setSchemasData)
        .catch((err) => onError(err instanceof Error ? err.message : 'Failed to load schemas'));
    } else if (subRoute === '/admin/database/roles' && repository.getPostgresRoles) {
      repository
        .getPostgresRoles()
        .then(setRolesData)
        .catch((err) => onError(err instanceof Error ? err.message : 'Failed to load roles'));
    } else if (
      (subRoute === '/admin/database/data-api' || subRoute === '/admin/database/masking') &&
      repository.getPostgresConfig
    ) {
      repository
        .getPostgresConfig()
        .then(setPgConfig)
        .catch((err) => onError(err instanceof Error ? err.message : 'Failed to load Data API config'));
    }
  }, [subRoute, loadMonitoring, repository, onError]);

  const handleCancelPid = async (pid: number, terminate: boolean) => {
    if (!repository.cancelPostgresQuery) return;
    try {
      const res = await repository.cancelPostgresQuery(pid, terminate);
      onStatus(
        res.signaled
          ? `${terminate ? 'Terminated' : 'Cancelled'} backend PID ${pid}.`
          : `Backend PID ${pid} already exited.`
      );
      await loadMonitoring();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to signal backend PID');
    }
  };

  const handleRunSql = async (explain = false) => {
    if (!repository.executePostgresSql) return;
    setRunningSql(true);
    try {
      const res = await repository.executePostgresSql({
        sql: sqlDraft,
        allowWrite: writeUnlocked,
        explain,
      });
      setSqlResult(res);
      onStatus(`Executed ${res.mode} query in ${res.durationMs}ms (${res.rowCount} row(s)).`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'SQL execution failed');
    } finally {
      setRunningSql(false);
    }
  };

  const handleExportSnapshot = async () => {
    if (!repository.exportPostgresSnapshot) return;
    setExportingSnapshot(true);
    try {
      const snap = await repository.exportPostgresSnapshot({
        tables: snapshotTables,
        maskPii: snapshotMaskPii,
      });
      if (typeof window !== 'undefined' && typeof URL.createObjectURL === 'function') {
        const blob = new Blob([JSON.stringify(snap, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `vouchflow-neondb-snapshot-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.json`;
        a.click();
        URL.revokeObjectURL(url);
      }
      onStatus(
        `Exported ${snap.tableCount} table(s) (${snap.totalRows} rows, masked=${snap.masked}).`
      );
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Snapshot export failed');
    } finally {
      setExportingSnapshot(false);
    }
  };

  const handleRunMaintenance = async (action: 'VACUUM_ANALYZE' | 'ANALYZE') => {
    if (!repository.runPostgresMaintenance) return;
    setRunningMaint(true);
    try {
      const res = await repository.runPostgresMaintenance({
        action,
        tableName: maintTable || undefined,
      });
      onStatus(
        `Completed ${res.operation.operation} on ${res.operation.target} in ${res.operation.durationMs}ms.`
      );
      await loadMonitoring();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Database maintenance failed');
    } finally {
      setRunningMaint(false);
    }
  };

  const handleToggleMaskingRule = async (rule: DataMaskingRule) => {
    if (!repository.updatePostgresMasking || !pgConfig) return;
    const nextRules = pgConfig.maskingRules.map((r) =>
      r.id === rule.id ? { ...r, enabled: !r.enabled } : r
    );
    try {
      const updated = await repository.updatePostgresMasking({ rules: nextRules });
      setPgConfig(updated);
      onStatus(`Updated masking rule for ${rule.table}.${rule.column}.`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to update masking rule');
    }
  };

  const handleCreateDataApiToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repository.createPostgresDataApiToken) return;
    try {
      const res = await repository.createPostgresDataApiToken({
        label: newTokenLabel,
        allowedTables: ['Business', 'Customer', 'ReviewRequest'],
        readOnly: true,
        ttlDays: 30,
      });
      setIssuedRawToken(res.token);
      setPgConfig((prev) =>
        prev ? { ...prev, tokens: [res.metadata, ...prev.tokens] } : prev
      );
      onStatus(`Issued scoped Data API token "${res.metadata.label}".`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to issue Data API token');
    }
  };

  // 1. Monitoring
  if (subRoute === '/admin/database/monitoring') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <StatusBadge tone="ok">{monitoring?.compute.status ?? 'Primary · Active'}</StatusBadge>
              <span style={{ fontSize: '12px', color: 'var(--vf-text-muted-surface)' }}>
                Database: <strong>{monitoring?.compute.databaseName ?? 'neondb'}</strong> · Pooler Max:{' '}
                <strong>{monitoring?.connections.poolerMaxClientConnections.toLocaleString() ?? '10,000'}</strong>
              </span>
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {(['1h', '6h', '24h', '7d'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  className={windowRange === r ? 'vf-btn-primary' : 'vf-btn-outline'}
                  style={{ padding: '5px 12px', fontSize: '12px' }}
                  onClick={() => setWindowRange(r)}
                >
                  Last {r}
                </button>
              ))}
              <OutlinePillButton type="button" disabled={loadingMon} onClick={() => void loadMonitoring()}>
                <RefreshCw size={13} />
                Refresh
              </OutlinePillButton>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '14px', borderTop: '1px solid var(--vf-border)', paddingTop: '12px' }}>
            {(
              [
                ['metrics', 'Metrics'],
                ['active-queries', `Active queries (${monitoring?.activeQueries.length ?? 0})`],
                ['query-perf', 'Query performance'],
                ['advisors', `Data API Advisors (${monitoring?.advisors.length ?? 0})`],
                ['sys-ops', 'System operations'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={monitoringTab === key ? 'vf-btn-primary' : 'vf-btn-outline'}
                style={{ padding: '6px 14px', fontSize: '12px' }}
                onClick={() => setMonitoringTab(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </Card>

        {monitoringTab === 'metrics' ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' }}>
            <Card>
              <div style={{ fontSize: '12px', opacity: 0.75 }}>Buffer Cache Hit Ratio</div>
              <strong style={{ fontSize: '22px' }}>{monitoring?.compute.cacheHitRate ?? 100}%</strong>
              <div style={{ fontSize: '11px', color: 'var(--vf-text-muted-surface)', marginTop: '4px' }}>
                Commits: {monitoring?.compute.xactCommit.toLocaleString() ?? 0} · Rollbacks: {monitoring?.compute.xactRollback ?? 0}
              </div>
            </Card>
            <Card>
              <div style={{ fontSize: '12px', opacity: 0.75 }}>Postgres Connections</div>
              <strong style={{ fontSize: '22px' }}>
                {monitoring?.connections.total ?? 1} (Active {monitoring?.connections.active ?? 1} / Idle {monitoring?.connections.idle ?? 0})
              </strong>
              <div style={{ fontSize: '11px', color: 'var(--vf-text-muted-surface)', marginTop: '4px' }}>
                Pooler max wait: {monitoring?.connections.maxWaitSeconds ?? 0}s
              </div>
            </Card>
            <Card>
              <div style={{ fontSize: '12px', opacity: 0.75 }}>Deadlocks</div>
              <strong style={{ fontSize: '22px' }}>{monitoring?.compute.deadlocks ?? 0}</strong>
              <div style={{ fontSize: '11px', color: 'var(--vf-text-muted-surface)', marginTop: '4px' }}>
                Tuples: +{monitoring?.compute.tupInserted.toLocaleString() ?? 0} ins / {monitoring?.compute.tupUpdated.toLocaleString() ?? 0} upd
              </div>
            </Card>
            <Card>
              <div style={{ fontSize: '12px', opacity: 0.75 }}>Database Footprint</div>
              <strong style={{ fontSize: '22px' }}>
                {formatBytes(monitoring?.compute.databaseSizeBytes ?? 0)}
              </strong>
              <div style={{ fontSize: '11px', color: 'var(--vf-text-muted-surface)', marginTop: '4px' }}>
                {monitoring?.tableStats.length ?? 10} user tables
              </div>
            </Card>
          </div>
        ) : null}

        {monitoringTab === 'active-queries' ? (
          <Card>
            <h3 style={{ margin: '0 0 10px', fontSize: '15px' }}>Live pg_stat_activity Backends</h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                <thead>
                  <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--vf-border)' }}>
                    <th style={{ padding: '8px' }}>PID</th>
                    <th style={{ padding: '8px' }}>State</th>
                    <th style={{ padding: '8px' }}>Duration</th>
                    <th style={{ padding: '8px' }}>Query</th>
                    <th style={{ padding: '8px' }}>Control</th>
                  </tr>
                </thead>
                <tbody>
                  {(monitoring?.activeQueries ?? []).map((q) => (
                    <tr key={q.pid} style={{ borderTop: '1px solid var(--vf-border)' }}>
                      <td style={{ padding: '8px' }}><code>{q.pid}</code></td>
                      <td style={{ padding: '8px' }}>
                        <StatusBadge tone={q.state === 'active' ? 'ok' : 'neutral'}>{q.state ?? 'unknown'}</StatusBadge>
                      </td>
                      <td style={{ padding: '8px' }}>{q.durationSec ?? '0.00'}s</td>
                      <td style={{ padding: '8px', fontFamily: 'monospace', maxWidth: '420px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {q.query}
                      </td>
                      <td style={{ padding: '8px', display: 'flex', gap: '6px' }}>
                        <OutlinePillButton type="button" onClick={() => void handleCancelPid(q.pid, false)}>
                          Cancel
                        </OutlinePillButton>
                        <OutlinePillButton type="button" onClick={() => void handleCancelPid(q.pid, true)}>
                          Terminate
                        </OutlinePillButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        ) : null}

        {monitoringTab === 'query-perf' ? (
          <Card>
            <h3 style={{ margin: '0 0 10px', fontSize: '15px' }}>Table Scan &amp; Tuple Statistics (pg_stat_user_tables)</h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                <thead>
                  <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--vf-border)' }}>
                    <th style={{ padding: '8px' }}>Table</th>
                    <th style={{ padding: '8px' }}>Seq Scans</th>
                    <th style={{ padding: '8px' }}>Index Scans</th>
                    <th style={{ padding: '8px' }}>Live Tuples</th>
                    <th style={{ padding: '8px' }}>Dead Tuples</th>
                  </tr>
                </thead>
                <tbody>
                  {(monitoring?.tableStats ?? []).map((t) => (
                    <tr key={t.tableName} style={{ borderTop: '1px solid var(--vf-border)' }}>
                      <td style={{ padding: '8px', fontWeight: 600 }}>{t.tableName}</td>
                      <td style={{ padding: '8px' }}>{t.seqScan.toLocaleString()}</td>
                      <td style={{ padding: '8px' }}>{t.idxScan.toLocaleString()}</td>
                      <td style={{ padding: '8px' }}>{t.liveTuples.toLocaleString()}</td>
                      <td style={{ padding: '8px' }}>{t.deadTuples.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        ) : null}

        {monitoringTab === 'advisors' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {(monitoring?.advisors ?? []).map((adv, idx) => (
              <Card key={idx}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <StatusBadge tone={adv.severity === 'warn' ? 'warn' : 'ok'}>
                    {adv.severity.toUpperCase()}
                  </StatusBadge>
                  <strong>{adv.title}</strong>
                </div>
                <p style={{ margin: '2px 0', fontSize: '12px' }}>{adv.detail}</p>
                <p style={{ margin: 0, fontSize: '12px', color: 'var(--vf-text-muted-surface)' }}>
                  Recommendation: {adv.recommendation}
                </p>
              </Card>
            ))}
          </div>
        ) : null}

        {monitoringTab === 'sys-ops' ? (
          <Card>
            <h3 style={{ margin: '0 0 10px', fontSize: '15px' }}>Recent Database Maintenance &amp; Signal Operations</h3>
            {(monitoring?.systemOperations ?? []).length === 0 ? (
              <p style={{ margin: 0, fontSize: '12px', color: 'var(--vf-text-muted-surface)' }}>
                No manual VACUUM, ANALYZE, or PID signals executed in this runtime session yet.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px' }}>
                {monitoring!.systemOperations.map((op) => (
                  <div key={op.id} style={{ padding: '8px', borderRadius: '8px', background: 'var(--vf-surface-subtle)' }}>
                    <strong>{op.operation}</strong> on <code>{op.target}</code> · {op.status} ({op.durationMs}ms) by {op.actorEmail}
                  </div>
                ))}
              </div>
            )}
          </Card>
        ) : null}
      </div>
    );
  }

  // 2. SQL Editor
  if (subRoute === '/admin/database/sql') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '12px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Database size={16} />
              <strong style={{ fontSize: '15px' }}>neondb SQL Console</strong>
              <StatusBadge tone={writeUnlocked ? 'warn' : 'ok'}>
                {writeUnlocked ? 'READ-WRITE UNLOCKED' : 'READ-ONLY GUARD ACTIVE'}
              </StatusBadge>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <OutlinePillButton type="button" onClick={() => setWriteUnlocked((v) => !v)}>
                {writeUnlocked ? <Lock size={13} /> : <Unlock size={13} />}
                {writeUnlocked ? 'Lock to Read-Only' : 'Unlock Write Mode'}
              </OutlinePillButton>
              <OutlinePillButton type="button" disabled={runningSql} onClick={() => void handleRunSql(true)}>
                Explain Analyze
              </OutlinePillButton>
              <PrimaryPillButton type="button" disabled={runningSql} onClick={() => void handleRunSql(false)}>
                <Play size={13} />
                {runningSql ? 'Running...' : 'Run Query'}
              </PrimaryPillButton>
            </div>
          </div>

          <textarea
            aria-label="SQL Editor query input"
            rows={7}
            value={sqlDraft}
            onChange={(e) => setSqlDraft(e.target.value)}
            style={{
              width: '100%',
              padding: '12px',
              borderRadius: '12px',
              border: '1px solid var(--vf-border)',
              background: '#0d1117',
              color: '#e6edf3',
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              fontSize: '12px',
            }}
          />
        </Card>

        {sqlResult ? (
          <Card>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <StatusBadge tone="ok">{sqlResult.mode}</StatusBadge>
                <span style={{ fontSize: '12px' }}>
                  <strong>{sqlResult.rowCount}</strong> row(s) in <strong>{sqlResult.durationMs}ms</strong>
                  {sqlResult.truncated ? ' (capped at 500 rows)' : ''}
                </span>
              </div>
            </div>
            {sqlResult.rows.length === 0 ? (
              <p style={{ margin: 0, fontSize: '12px', opacity: 0.75 }}>Query completed with 0 rows returned.</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--vf-border)' }}>
                      {sqlResult.columns.map((col) => (
                        <th key={col} style={{ padding: '8px' }}>{col}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sqlResult.rows.map((row, idx) => (
                      <tr key={idx} style={{ borderTop: '1px solid var(--vf-border)' }}>
                        {sqlResult.columns.map((col) => (
                          <td key={col} style={{ padding: '8px', fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
                            {typeof row[col] === 'object' && row[col] !== null
                              ? JSON.stringify(row[col])
                              : String(row[col] ?? 'NULL')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        ) : null}
      </div>
    );
  }

  // 3. Backup & Restore
  if (subRoute === '/admin/database/backups') {
    return (
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '12px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <HardDrive size={18} />
            <div>
              <h2 style={{ margin: 0, fontSize: '16px' }}>On-Demand Logical Snapshot Export</h2>
              <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--vf-text-muted-surface)' }}>
                Export a consistent JSON logical dump of selected Prisma tables with automatic PII column masking.
              </p>
            </div>
          </div>
          <PrimaryPillButton type="button" disabled={exportingSnapshot || snapshotTables.length === 0} onClick={() => void handleExportSnapshot()}>
            <Download size={14} />
            {exportingSnapshot ? 'Exporting...' : `Export Snapshot (${snapshotTables.length} tables)`}
          </PrimaryPillButton>
        </div>

        <div style={{ marginBottom: '12px' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={snapshotMaskPii}
              onChange={(e) => setSnapshotMaskPii(e.target.checked)}
            />
            Enforce PII masking rules (redact passwords, API keys, customer emails &amp; phone numbers)
          </label>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {PRISMA_MODELS.map((model) => {
            const checked = snapshotTables.includes(model);
            return (
              <button
                key={model}
                type="button"
                className={checked ? 'vf-btn-primary' : 'vf-btn-outline'}
                style={{ padding: '5px 12px', fontSize: '12px' }}
                onClick={() =>
                  setSnapshotTables((prev) =>
                    prev.includes(model) ? prev.filter((m) => m !== model) : [...prev, model]
                  )
                }
              >
                {model}
              </button>
            );
          })}
        </div>
      </Card>
    );
  }

  // 4. Computes & Maintenance
  if (subRoute === '/admin/database/computes') {
    return (
      <Card>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <Cpu size={18} />
          <h2 style={{ margin: 0, fontSize: '16px' }}>Compute Pool &amp; Manual VACUUM / ANALYZE</h2>
        </div>
        <p style={{ margin: '0 0 14px', fontSize: '12px', color: 'var(--vf-text-muted-surface)' }}>
          Reclaim dead tuple storage and refresh planner statistics across neondb tables.
        </p>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            aria-label="Maintenance target table"
            className="vf-auth-input"
            value={maintTable}
            onChange={(e) => setMaintTable(e.target.value)}
          >
            <option value="">All Public Tables</option>
            {PRISMA_MODELS.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>

          <PrimaryPillButton type="button" disabled={runningMaint} onClick={() => void handleRunMaintenance('VACUUM_ANALYZE')}>
            {runningMaint ? 'Running...' : 'Run VACUUM ANALYZE'}
          </PrimaryPillButton>
          <OutlinePillButton type="button" disabled={runningMaint} onClick={() => void handleRunMaintenance('ANALYZE')}>
            Run ANALYZE Only
          </OutlinePillButton>
        </div>
      </Card>
    );
  }

  // 5. Schemas & Migrations
  if (subRoute === '/admin/database/schemas') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <Card>
          <h2 style={{ margin: '0 0 10px', fontSize: '16px' }}>Public Schema Table &amp; Index Footprint</h2>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--vf-border)' }}>
                  <th style={{ padding: '8px' }}>Table</th>
                  <th style={{ padding: '8px' }}>Est. Rows</th>
                  <th style={{ padding: '8px' }}>Table Size</th>
                  <th style={{ padding: '8px' }}>Index Size</th>
                  <th style={{ padding: '8px' }}>Total Size</th>
                </tr>
              </thead>
              <tbody>
                {(schemasData?.tables ?? []).map((t) => (
                  <tr key={t.tableName} style={{ borderTop: '1px solid var(--vf-border)' }}>
                    <td style={{ padding: '8px', fontWeight: 600 }}>{t.tableName}</td>
                    <td style={{ padding: '8px' }}>{t.estimatedRows.toLocaleString()}</td>
                    <td style={{ padding: '8px' }}>{formatBytes(t.tableBytes)}</td>
                    <td style={{ padding: '8px' }}>{formatBytes(t.indexBytes)}</td>
                    <td style={{ padding: '8px' }}><strong>{formatBytes(t.totalBytes)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <h2 style={{ margin: '0 0 10px', fontSize: '16px' }}>Applied Prisma Migrations (_prisma_migrations)</h2>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--vf-border)' }}>
                  <th style={{ padding: '8px' }}>Migration</th>
                  <th style={{ padding: '8px' }}>Steps</th>
                  <th style={{ padding: '8px' }}>Finished At</th>
                </tr>
              </thead>
              <tbody>
                {(schemasData?.migrations ?? []).map((m) => (
                  <tr key={m.id} style={{ borderTop: '1px solid var(--vf-border)' }}>
                    <td style={{ padding: '8px', fontFamily: 'monospace' }}>{m.migrationName}</td>
                    <td style={{ padding: '8px' }}>{m.appliedStepsCount}</td>
                    <td style={{ padding: '8px' }}>{m.finishedAt ? new Date(m.finishedAt).toLocaleString() : 'Pending'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    );
  }

  // 6. Roles
  if (subRoute === '/admin/database/roles') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
            <Shield size={17} />
            <h2 style={{ margin: 0, fontSize: '16px' }}>PostgreSQL System Roles (pg_roles)</h2>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--vf-border)' }}>
                  <th style={{ padding: '8px' }}>Role Name</th>
                  <th style={{ padding: '8px' }}>Superuser</th>
                  <th style={{ padding: '8px' }}>Can Login</th>
                  <th style={{ padding: '8px' }}>Create DB</th>
                </tr>
              </thead>
              <tbody>
                {(rolesData?.postgresRoles ?? []).map((r) => (
                  <tr key={r.roleName} style={{ borderTop: '1px solid var(--vf-border)' }}>
                    <td style={{ padding: '8px', fontFamily: 'monospace', fontWeight: 600 }}>{r.roleName}</td>
                    <td style={{ padding: '8px' }}>{r.isSuperuser ? 'YES' : 'NO'}</td>
                    <td style={{ padding: '8px' }}>{r.canLogin ? 'YES' : 'NO'}</td>
                    <td style={{ padding: '8px' }}>{r.canCreateDb ? 'YES' : 'NO'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <h2 style={{ margin: '0 0 10px', fontSize: '16px' }}>VouchFlow Application RBAC Distribution</h2>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            {(rolesData?.applicationRoles ?? []).map((ar) => (
              <div key={ar.role} style={{ padding: '12px 16px', borderRadius: '12px', background: 'var(--vf-surface-subtle)', border: '1px solid var(--vf-border)' }}>
                <div style={{ fontSize: '11px', opacity: 0.75 }}>{ar.role}</div>
                <strong style={{ fontSize: '20px' }}>{ar.userCount}</strong>
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  // 7. Data API
  if (subRoute === '/admin/database/data-api') {
    return (
      <Card>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <KeyRound size={17} />
          <h2 style={{ margin: 0, fontSize: '16px' }}>Scoped Table Data API Tokens</h2>
        </div>
        <p style={{ margin: '0 0 12px', fontSize: '12px', color: 'var(--vf-text-muted-surface)' }}>
          Issue read-only, table-scoped Data API tokens for internal BI or compliance exports.
        </p>

        <form onSubmit={handleCreateDataApiToken} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
          <input
            type="text"
            className="vf-auth-input"
            value={newTokenLabel}
            onChange={(e) => setNewTokenLabel(e.target.value)}
            placeholder="Token label"
          />
          <PrimaryPillButton type="submit">Issue Scoped Token</PrimaryPillButton>
        </form>

        {issuedRawToken ? (
          <div style={{ padding: '10px 12px', borderRadius: '10px', background: 'var(--vf-ok-bg)', border: '1px solid var(--vf-ok-border)', fontSize: '12px', marginBottom: '12px' }}>
            Copy token now (shown once): <code>{issuedRawToken}</code>
          </div>
        ) : null}

        {(pgConfig?.tokens ?? []).length === 0 ? (
          <p style={{ margin: 0, fontSize: '12px', opacity: 0.75 }}>No active scoped Data API tokens issued.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px' }}>
            {pgConfig!.tokens.map((t) => (
              <div key={t.id} style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--vf-border)' }}>
                <strong>{t.label}</strong> (<code>{t.prefix}…</code>) · Tables: {t.allowedTables.join(', ')} · Expires {new Date(t.expiresAt).toLocaleDateString()}
              </div>
            ))}
          </div>
        )}
      </Card>
    );
  }

  // 8. Data Masking
  return (
    <Card>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Trash2 size={17} />
          <div>
            <h2 style={{ margin: 0, fontSize: '16px' }}>Column-Level PII Data Masking Rules</h2>
            <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--vf-text-muted-surface)' }}>
              Enforced automatically across logical snapshot exports and redacted admin views.
            </p>
          </div>
        </div>
        <OutlinePillButton type="button" onClick={() => onOpenCli('db browse Customer')}>
          <Terminal size={13} />
          Verify via CLI
        </OutlinePillButton>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
          <thead>
            <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--vf-border)' }}>
              <th style={{ padding: '8px' }}>Model</th>
              <th style={{ padding: '8px' }}>Column</th>
              <th style={{ padding: '8px' }}>Strategy</th>
              <th style={{ padding: '8px' }}>Status</th>
              <th style={{ padding: '8px' }}>Toggle</th>
            </tr>
          </thead>
          <tbody>
            {(pgConfig?.maskingRules ?? []).map((rule) => (
              <tr key={rule.id} style={{ borderTop: '1px solid var(--vf-border)' }}>
                <td style={{ padding: '8px', fontWeight: 600 }}>{rule.table}</td>
                <td style={{ padding: '8px', fontFamily: 'monospace' }}>{rule.column}</td>
                <td style={{ padding: '8px' }}><StatusBadge tone="neutral">{rule.strategy}</StatusBadge></td>
                <td style={{ padding: '8px' }}>
                  <StatusBadge tone={rule.enabled ? 'ok' : 'warn'}>
                    {rule.enabled ? 'ENFORCED' : 'DISABLED'}
                  </StatusBadge>
                </td>
                <td style={{ padding: '8px' }}>
                  <OutlinePillButton type="button" onClick={() => void handleToggleMaskingRule(rule)}>
                    {rule.enabled ? 'Disable' : 'Enable'}
                  </OutlinePillButton>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
