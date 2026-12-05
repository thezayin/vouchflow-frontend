import { useEffect, useState } from 'react';
import type {
  AdminCustomerLookupResult,
  AdminRepository,
  AdminRetentionCleanupResult,
  AdminTableBrowseResult,
} from '@vouchflow/core-domain';
import {
  Card,
  OutlinePillButton,
  PrimaryPillButton,
  StatusBadge,
} from '@vouchflow/core-ui';

const PRISMA_TABLES = [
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

export interface DatabaseDataSectionProps {
  repository: AdminRepository;
  onStatus: (msg: string) => void;
  onError: (msg: string) => void;
}

export function DatabaseDataSection({
  repository,
  onStatus,
  onError,
}: DatabaseDataSectionProps) {
  const [selectedTable, setSelectedTable] = useState<string>('User');
  const [tableQuery, setTableQuery] = useState('');
  const [tablePage, setTablePage] = useState(1);
  const [tableData, setTableData] = useState<AdminTableBrowseResult | null>(null);
  const [loadingTable, setLoadingTable] = useState(false);
  const [inspectedRow, setInspectedRow] = useState<Record<string, unknown> | null>(null);

  const [customerQuery, setCustomerQuery] = useState('');
  const [customerResult, setCustomerResult] = useState<AdminCustomerLookupResult | null>(null);
  const [searchingCustomer, setSearchingCustomer] = useState(false);

  const [olderThanDays, setOlderThanDays] = useState('30');
  const [retentionPreview, setRetentionPreview] = useState<AdminRetentionCleanupResult | null>(null);
  const [confirmCleanupText, setConfirmCleanupText] = useState('');
  const [runningCleanup, setRunningCleanup] = useState(false);

  const loadTable = async (table = selectedTable, page = tablePage, q = tableQuery) => {
    if (!repository.browseTable) return;
    setLoadingTable(true);
    try {
      const res = await repository.browseTable({ table, page, pageSize: 15, q: q.trim() || undefined });
      setTableData(res);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to load table rows');
    } finally {
      setLoadingTable(false);
    }
  };

  useEffect(() => {
    void loadTable(selectedTable, 1, tableQuery);
    setTablePage(1);
  }, [selectedTable]);

  const handleCustomerSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repository.lookupCustomer || !customerQuery.trim()) return;
    setSearchingCustomer(true);
    try {
      const res = await repository.lookupCustomer(customerQuery.trim());
      setCustomerResult(res);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Customer lookup failed');
    } finally {
      setSearchingCustomer(false);
    }
  };

  const handleRetentionDryRun = async () => {
    if (!repository.runRetentionCleanup) return;
    setRunningCleanup(true);
    try {
      const res = await repository.runRetentionCleanup({
        dryRun: true,
        olderThanDays: Math.max(1, Number(olderThanDays || 30)),
      });
      setRetentionPreview(res);
      onStatus(`Retention dry-run complete (${res.olderThanDays}d cutoff).`);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Retention dry-run failed');
    } finally {
      setRunningCleanup(false);
    }
  };

  const handleRetentionExecute = async () => {
    if (!repository.runRetentionCleanup || confirmCleanupText.trim() !== 'DELETE') return;
    setRunningCleanup(true);
    try {
      const res = await repository.runRetentionCleanup({
        dryRun: false,
        olderThanDays: Math.max(1, Number(olderThanDays || 30)),
      });
      setRetentionPreview(res);
      setConfirmCleanupText('');
      onStatus('Purged expired OTPs and stale records.');
      void loadTable();
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Retention cleanup failed');
    } finally {
      setRunningCleanup(false);
    }
  };

  const columns =
    tableData && tableData.rows.length > 0
      ? Object.keys(tableData.rows[0]).slice(0, 6)
      : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <Card>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '12px', alignItems: 'center' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>
              Saved Data &amp; DB Table Explorer
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: '12px', color: 'var(--vf-text-muted-canvas)' }}>
              Inspect live PostgreSQL records across all 10 Prisma models with automatic secret redaction.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <select
              aria-label="Select database table"
              value={selectedTable}
              onChange={(e) => setSelectedTable(e.target.value)}
              style={{ padding: '7px 10px', borderRadius: '10px', border: '1px solid var(--vf-border)', background: 'var(--vf-surface)', color: 'inherit', fontSize: '13px' }}
            >
              {PRISMA_TABLES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Filter rows..."
              value={tableQuery}
              onChange={(e) => setTableQuery(e.target.value)}
              style={{ padding: '7px 10px', borderRadius: '10px', border: '1px solid var(--vf-border)', background: 'var(--vf-surface)', color: 'inherit', fontSize: '13px' }}
            />
            <OutlinePillButton type="button" onClick={() => { setTablePage(1); void loadTable(selectedTable, 1, tableQuery); }}>
              Search
            </OutlinePillButton>
          </div>
        </div>

        <div style={{ marginTop: '12px', fontSize: '12px', color: 'var(--vf-text-muted-canvas)' }}>
          {loadingTable ? 'Loading table...' : `Showing ${tableData?.rows.length ?? 0} of ${tableData?.total ?? 0} rows in ${selectedTable}`}
        </div>

        <div style={{ overflowX: 'auto', marginTop: '10px' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--vf-border)', textAlign: 'left' }}>
                {columns.map((col) => (
                  <th key={col} style={{ padding: '8px 6px' }}>{col}</th>
                ))}
                <th style={{ padding: '8px 6px' }}>JSON</th>
              </tr>
            </thead>
            <tbody>
              {(tableData?.rows ?? []).map((row, idx) => (
                <tr key={String(row.id ?? idx)} style={{ borderBottom: '1px solid var(--vf-border)' }}>
                  {columns.map((col) => {
                    const val = row[col];
                    const formatted = val === null || val === undefined ? '—' : typeof val === 'object' ? JSON.stringify(val) : String(val);
                    return (
                      <td key={col} style={{ padding: '8px 6px', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {formatted}
                      </td>
                    );
                  })}
                  <td style={{ padding: '8px 6px' }}>
                    <OutlinePillButton type="button" onClick={() => setInspectedRow(row)}>
                      Inspect
                    </OutlinePillButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {inspectedRow ? (
          <div style={{ marginTop: '12px', padding: '12px', borderRadius: '10px', background: 'var(--vf-surface-subtle)', border: '1px solid var(--vf-border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <strong style={{ fontSize: '12px' }}>Raw JSON Record</strong>
              <OutlinePillButton type="button" onClick={() => setInspectedRow(null)}>Close</OutlinePillButton>
            </div>
            <pre style={{ margin: 0, fontSize: '11px', overflowX: 'auto' }}>
              {JSON.stringify(inspectedRow, null, 2)}
            </pre>
          </div>
        ) : null}
      </Card>

      <Card>
        <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>
          Customer, Opt-Out &amp; Cooldown Lookup
        </h2>
        <form onSubmit={handleCustomerSearch} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '10px' }}>
          <input
            type="text"
            placeholder="customer@example.com or +447..."
            value={customerQuery}
            onChange={(e) => setCustomerQuery(e.target.value)}
            style={{ flex: '1 1 240px', padding: '8px 12px', borderRadius: '10px', border: '1px solid var(--vf-border)', background: 'var(--vf-surface)', color: 'inherit', fontSize: '13px' }}
          />
          <PrimaryPillButton type="submit" disabled={searchingCustomer}>
            {searchingCustomer ? 'Searching...' : 'Lookup Customer'}
          </PrimaryPillButton>
        </form>

        {customerResult ? (
          <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ fontSize: '12px' }}>
              Found <strong>{customerResult.count}</strong> customer record(s) and <strong>{customerResult.suppressions.length}</strong> suppression match(es).
            </div>
            {customerResult.customers.map((c) => (
              <div key={c.id} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--vf-border)', fontSize: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    <strong>{c.name || 'Unnamed'}</strong> ({c.email || 'no email'} · {c.phoneNumber || 'no phone'}) — Tenant: <strong>{c.business.name}</strong>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <StatusBadge tone={c.smsOptedOut ? 'warn' : 'ok'}>SMS: {c.smsOptedOut ? 'Opted Out' : 'Active'}</StatusBadge>
                    <StatusBadge tone={c.emailOptedOut ? 'warn' : 'ok'}>Email: {c.emailOptedOut ? 'Opted Out' : 'Active'}</StatusBadge>
                    <StatusBadge tone={c.cooldownStatus.inCooldown ? 'warn' : 'ok'}>
                      {c.cooldownStatus.inCooldown ? `Cooldown until ${new Date(c.cooldownStatus.cooldownEndsAt!).toLocaleDateString()}` : 'Eligible to Send'}
                    </StatusBadge>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </Card>

      <Card>
        <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>
          Data Retention &amp; Cleanup
        </h2>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginTop: '10px' }}>
          <label style={{ fontSize: '12px' }}>
            Older than (days):{' '}
            <input
              type="number"
              min={1}
              max={3650}
              value={olderThanDays}
              onChange={(e) => setOlderThanDays(e.target.value)}
              style={{ width: '76px', padding: '6px 8px', borderRadius: '8px', border: '1px solid var(--vf-border)', background: 'var(--vf-surface)', color: 'inherit' }}
            />
          </label>
          <OutlinePillButton type="button" disabled={runningCleanup} onClick={() => void handleRetentionDryRun()}>
            Preview Dry-Run
          </OutlinePillButton>
        </div>

        {retentionPreview ? (
          <div style={{ marginTop: '12px', padding: '12px', borderRadius: '10px', border: '1px solid var(--vf-border)', fontSize: '12px' }}>
            <div>Expired Verification Codes: <strong>{retentionPreview.counts.expiredVerificationCodes}</strong></div>
            <div>Stale Stripe Events: <strong>{retentionPreview.counts.staleStripeEvents}</strong></div>
            <div>Stale Activity Logs: <strong>{retentionPreview.counts.staleActivityLogs}</strong></div>
            <div style={{ display: 'flex', gap: '8px', marginTop: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                type="text"
                placeholder='Type DELETE to confirm'
                value={confirmCleanupText}
                onChange={(e) => setConfirmCleanupText(e.target.value)}
                style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid var(--vf-border)', background: 'var(--vf-surface)', color: 'inherit', fontSize: '12px' }}
              />
              <PrimaryPillButton
                type="button"
                disabled={runningCleanup || confirmCleanupText.trim() !== 'DELETE'}
                onClick={() => void handleRetentionExecute()}
              >
                Purge Records
              </PrimaryPillButton>
            </div>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
