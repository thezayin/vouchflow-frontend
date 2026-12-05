import React, { useMemo, useRef, useState } from 'react';
import { Download, Search, Send, Upload } from 'lucide-react';
import {
  BulkDispatchPayload,
  BulkDispatchResponse,
  BulkRecipientInput,
  CustomerItem,
  DeliveryChannel,
} from '@vouchflow/core-domain';
import {
  Card,
  OutlinePillButton,
  PrimaryPillButton,
  StatusBadge,
} from '@vouchflow/core-ui';

export interface CustomersCrmTabProps {
  customers: CustomerItem[];
  isSubmitting: boolean;
  onFilterChange: (params: {
    search?: string;
    filter?: 'all' | 'subscribed' | 'opted_out';
  }) => void;
  onToggleOptOut: (
    customer: CustomerItem,
    channel: 'sms' | 'email'
  ) => Promise<void>;
  onBulkDispatch: (
    payload: BulkDispatchPayload
  ) => Promise<BulkDispatchResponse | null>;
}

const SAMPLE_CSV = `name,email,phoneNumber,channelOverride
Samira Khan,samira@example.com,+447700900123,EMAIL
Daniel Carter,daniel@example.com,+447700900456,SMS
Priya Nair,priya@example.com,,EMAIL`;

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parseBulkRecipientsCsv(rawCsv: string): {
  recipients: BulkRecipientInput[];
  skippedRows: number;
} {
  const lines = rawCsv
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) {
    return { recipients: [], skippedRows: 0 };
  }

  const firstRow = splitCsvLine(lines[0]).map((col) => col.toLowerCase());
  const hasHeader =
    firstRow.includes('email') ||
    firstRow.includes('phonenumber') ||
    firstRow.includes('phone') ||
    firstRow.includes('name');

  let nameIdx = 0;
  let emailIdx = 1;
  let phoneIdx = 2;
  let channelIdx = 3;
  let startIndex = 0;

  if (hasHeader) {
    startIndex = 1;
    nameIdx = firstRow.findIndex((c) => c === 'name' || c === 'customername');
    emailIdx = firstRow.findIndex((c) => c === 'email');
    phoneIdx = firstRow.findIndex(
      (c) => c === 'phonenumber' || c === 'phone' || c === 'mobile'
    );
    channelIdx = firstRow.findIndex(
      (c) => c === 'channeloverride' || c === 'channel'
    );
  }

  const recipients: BulkRecipientInput[] = [];
  let skippedRows = 0;

  for (let i = startIndex; i < lines.length; i += 1) {
    const cols = splitCsvLine(lines[i]);
    const name = nameIdx >= 0 ? cols[nameIdx]?.trim() : undefined;
    const email = emailIdx >= 0 ? cols[emailIdx]?.trim() : undefined;
    const phoneNumber = phoneIdx >= 0 ? cols[phoneIdx]?.trim() : undefined;
    const rawChannel =
      channelIdx >= 0 ? cols[channelIdx]?.trim().toUpperCase() : undefined;

    if (!email && !phoneNumber) {
      skippedRows += 1;
      continue;
    }

    const channelOverride: DeliveryChannel | undefined =
      rawChannel === 'SMS' || rawChannel === 'EMAIL' || rawChannel === 'BOTH'
        ? rawChannel
        : undefined;

    recipients.push({
      ...(name ? { name } : {}),
      ...(email ? { email } : {}),
      ...(phoneNumber ? { phoneNumber } : {}),
      ...(channelOverride ? { channelOverride } : {}),
    });
  }

  return { recipients: recipients.slice(0, 100), skippedRows };
}

export function CustomersCrmTab({
  customers,
  isSubmitting,
  onFilterChange,
  onToggleOptOut,
  onBulkDispatch,
}: CustomersCrmTabProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'subscribed' | 'opted_out'>('all');
  const [csvText, setCsvText] = useState('');
  const [delayMinutes, setDelayMinutes] = useState(0);
  const [batchResult, setBatchResult] = useState<BulkDispatchResponse | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const parsedCsv = useMemo(() => parseBulkRecipientsCsv(csvText), [csvText]);

  const applyFilter = (
    nextSearch: string,
    nextFilter: 'all' | 'subscribed' | 'opted_out'
  ) => {
    setSearch(nextSearch);
    setFilter(nextFilter);
    onFilterChange({ search: nextSearch, filter: nextFilter });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCsvText(reader.result);
        setBatchResult(null);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDownloadSample = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'vouchflow-bulk-recipients-sample.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleBatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedCsv.recipients.length === 0) return;

    const response = await onBulkDispatch({
      recipients: parsedCsv.recipients,
      delayMinutes: delayMinutes > 0 ? delayMinutes : undefined,
    });

    if (response) {
      setBatchResult(response);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <Card>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            marginBottom: '14px',
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 600 }}>
              CSV Bulk Recipient Upload &amp; Batch Dispatch
            </h2>
            <p
              style={{
                margin: '4px 0 0',
                fontSize: '13px',
                color: 'var(--vf-text-muted-surface)',
              }}
            >
              Upload up to 100 rows per batch (columns: <code>name,email,phoneNumber,channelOverride</code>).
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileUpload}
              style={{ display: 'none' }}
            />
            <OutlinePillButton
              type="button"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={14} />
              Upload .CSV
            </OutlinePillButton>
            <OutlinePillButton type="button" onClick={handleDownloadSample}>
              <Download size={14} />
              Sample CSV
            </OutlinePillButton>
          </div>
        </div>

        <form
          onSubmit={handleBatchSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
        >
          <textarea
            className="vf-auth-input"
            rows={5}
            placeholder={SAMPLE_CSV}
            value={csvText}
            onChange={(e) => {
              setCsvText(e.target.value);
              setBatchResult(null);
            }}
            style={{
              height: 'auto',
              padding: '12px 14px',
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              fontSize: '12px',
            }}
          />

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <StatusBadge tone={parsedCsv.recipients.length > 0 ? 'ok' : 'neutral'}>
                {parsedCsv.recipients.length} valid recipient{parsedCsv.recipients.length === 1 ? '' : 's'}
              </StatusBadge>
              {parsedCsv.skippedRows > 0 ? (
                <StatusBadge tone="warn">
                  {parsedCsv.skippedRows} row{parsedCsv.skippedRows === 1 ? '' : 's'} missing contact skipped
                </StatusBadge>
              ) : null}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '12px',
                  color: 'var(--vf-text-secondary)',
                }}
              >
                <span>Delay (min):</span>
                <input
                  type="number"
                  min={0}
                  max={10080}
                  className="vf-auth-input"
                  value={delayMinutes}
                  onChange={(e) => setDelayMinutes(Number(e.target.value) || 0)}
                  style={{ width: '90px', height: '34px' }}
                />
              </label>

              <PrimaryPillButton
                type="submit"
                disabled={isSubmitting || parsedCsv.recipients.length === 0}
              >
                <Send size={14} />
                {isSubmitting
                  ? 'Dispatching Batch...'
                  : `Dispatch ${parsedCsv.recipients.length} Recipient${parsedCsv.recipients.length === 1 ? '' : 's'}`}
              </PrimaryPillButton>
            </div>
          </div>
        </form>

        {batchResult ? (
          <div
            style={{
              marginTop: '16px',
              padding: '14px',
              borderRadius: '14px',
              background: 'var(--vf-surface-subtle)',
              border: '1px solid var(--vf-border-strong)',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <strong style={{ fontSize: '13px' }}>Batch Summary:</strong>
              <StatusBadge tone="ok">Queued: {batchResult.summary.queued}</StatusBadge>
              <StatusBadge tone="warn">
                Skipped (Cooldown): {batchResult.summary.skippedCooldown}
              </StatusBadge>
              <StatusBadge tone={batchResult.summary.failed > 0 ? 'err' : 'neutral'}>
                Failed: {batchResult.summary.failed}
              </StatusBadge>
            </div>

            {batchResult.results.some((r) => r.status !== 'QUEUED') ? (
              <div style={{ fontSize: '12px', color: 'var(--vf-text-secondary)' }}>
                {batchResult.results
                  .filter((r) => r.status !== 'QUEUED')
                  .slice(0, 5)
                  .map((r) => (
                    <div key={r.index}>
                      Row {r.index + 1}: <strong>{r.status}</strong>
                      {r.message ? ` — ${r.message}` : ''}
                    </div>
                  ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </Card>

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
              Customer Directory &amp; Suppression Controls
            </h2>
            <p
              style={{
                margin: '4px 0 0',
                fontSize: '13px',
                color: 'var(--vf-text-muted-surface)',
              }}
            >
              Manage SMS and email consent preferences per customer.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative' }}>
              <Search
                size={14}
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--vf-text-muted-surface)',
                }}
              />
              <input
                type="search"
                className="vf-auth-input"
                placeholder="Search name, email, phone..."
                value={search}
                onChange={(e) => applyFilter(e.target.value, filter)}
                style={{ paddingLeft: '32px', width: '230px' }}
              />
            </div>

            <select
              className="vf-auth-input"
              value={filter}
              onChange={(e) =>
                applyFilter(
                  search,
                  e.target.value as 'all' | 'subscribed' | 'opted_out'
                )
              }
              style={{ width: '150px' }}
            >
              <option value="all">All customers</option>
              <option value="subscribed">Subscribed</option>
              <option value="opted_out">Opted out</option>
            </select>
          </div>
        </div>

        {customers.length === 0 ? (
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
            No customers match the current filter.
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
                  <th style={{ padding: '10px 8px' }}>Requests</th>
                  <th style={{ padding: '10px 8px' }}>SMS Consent</th>
                  <th style={{ padding: '10px 8px' }}>Email Consent</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((customer) => (
                  <tr
                    key={customer.id}
                    style={{ borderBottom: '1px solid var(--vf-border)' }}
                  >
                    <td style={{ padding: '12px 8px' }}>
                      <div style={{ fontWeight: 500 }}>
                        {customer.name || 'Unnamed customer'}
                      </div>
                      <div
                        style={{
                          fontSize: '12px',
                          color: 'var(--vf-text-muted-surface)',
                        }}
                      >
                        {[customer.email, customer.phoneNumber]
                          .filter(Boolean)
                          .join(' · ') || 'No contact details'}
                      </div>
                    </td>
                    <td style={{ padding: '12px 8px' }}>
                      {customer.reviewRequestCount}
                    </td>
                    <td style={{ padding: '12px 8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <StatusBadge tone={customer.smsOptedOut ? 'err' : 'ok'}>
                          {customer.smsOptedOut ? 'Opted out' : 'Subscribed'}
                        </StatusBadge>
                        <OutlinePillButton
                          type="button"
                          onClick={() => onToggleOptOut(customer, 'sms')}
                        >
                          {customer.smsOptedOut ? 'Resubscribe' : 'Opt out'}
                        </OutlinePillButton>
                      </div>
                    </td>
                    <td style={{ padding: '12px 8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <StatusBadge tone={customer.emailOptedOut ? 'err' : 'ok'}>
                          {customer.emailOptedOut ? 'Opted out' : 'Subscribed'}
                        </StatusBadge>
                        <OutlinePillButton
                          type="button"
                          onClick={() => onToggleOptOut(customer, 'email')}
                        >
                          {customer.emailOptedOut ? 'Resubscribe' : 'Opt out'}
                        </OutlinePillButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
