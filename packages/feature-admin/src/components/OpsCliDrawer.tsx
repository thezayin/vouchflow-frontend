import { useEffect, useRef, useState } from 'react';
import { Maximize2, Terminal, X } from 'lucide-react';
import { AdminBusinessRow, AdminRepository } from '@vouchflow/core-domain';

export interface CliHistoryEntry {
  id: string;
  command: string;
  output: string;
  tone: 'ok' | 'err' | 'info';
  timestamp: string;
}

export interface OpsCliConsoleProps {
  repository: AdminRepository;
  businesses: AdminBusinessRow[];
  onRefreshConsole: () => Promise<void>;
  onNavigate: (path: string) => void;
  queuedCommand?: string | null;
  onConsumeQueuedCommand?: () => void;
  fullScreen?: boolean;
}

const KNOWN_COMMANDS = [
  'help',
  'overview',
  'health',
  'tenants list',
  'tenant set-plan',
  'tenant limit',
  'tenant suspend',
  'tenant unsuspend',
  'dlq list',
  'dlq replay',
  'queues status',
  'queues pause',
  'queues resume',
  'queues retry-failed',
  'flags list',
  'banner set',
  'banner clear',
  'db browse User',
  'db browse Business',
  'db browse Customer',
  'db browse ReviewRequest',
  'goto /admin/database/monitoring',
  'goto /admin/redis/overview',
  'clear',
];

export function OpsCliConsole({
  repository,
  businesses,
  onRefreshConsole,
  onNavigate,
  queuedCommand,
  onConsumeQueuedCommand,
  fullScreen = false,
}: OpsCliConsoleProps) {
  const [input, setInput] = useState('');
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyCursor, setHistoryCursor] = useState<number>(-1);
  const [running, setRunning] = useState(false);
  const [entries, setEntries] = useState<CliHistoryEntry[]>([
    {
      id: 'boot-1',
      command: 'vf-ops --version',
      output: 'VouchFlow Infrastructure & Ops CLI v1.0.0 — Type `help` for commands or Tab to autocomplete.',
      tone: 'info',
      timestamp: new Date().toLocaleTimeString(),
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [entries]);

  const appendEntry = (command: string, output: string, tone: 'ok' | 'err' | 'info' = 'ok') => {
    setEntries((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, command, output, tone, timestamp: new Date().toLocaleTimeString() },
    ]);
  };

  const executeCommand = async (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    setCmdHistory((prev) => [trimmed, ...prev.slice(0, 49)]);
    setHistoryCursor(-1);
    setInput('');

    if (trimmed === 'clear') { setEntries([]); return; }

    const parts = trimmed.match(/(?:[^\s"]+|"[^"]*")+/g)?.map((p) => p.replace(/^"|"$/g, '')) ?? [];
    const root = (parts[0] || '').toLowerCase();
    const sub = (parts[1] || '').toLowerCase();

    setRunning(true);
    try {
      if (root === 'help') {
        appendEntry(
          trimmed,
          [
            'Available VF-OPS Commands:',
            '  overview                                  Fetch platform KPI counters',
            '  health                                    Check Neon DB, Redis, Resend, and Twilio readiness',
            '  tenants list                              List tenants, plan tiers, and monthly quota usage',
            '  tenant set-plan <businessId> <PLAN>       Override plan (INDIVIDUAL|STARTER|PRO|AGENCY)',
            '  tenant limit <businessId> <NUMBER>        Override monthly dispatch quota',
            '  tenant suspend <businessId>               Set tenant to read-only suspension mode',
            '  tenant unsuspend <businessId>             Restore active tenant access',
            '  dlq list                                  List failed dead-letter review requests',
            '  dlq replay <requestId|all>                Re-queue single or all dead-letter requests',
            '  queues status|pause|resume|retry-failed   Control BullMQ review-dispatch-queue',
            '  flags list                                Show feature switches & maintenance banner',
            '  banner set "<message>" | banner clear     Broadcast or clear global maintenance banner',
            '  db browse <ModelName>                     Fetch latest 5 rows from Prisma model',
            '  goto <route>                              Navigate console (e.g. goto /admin/database/sql)',
            '  clear                                     Clear terminal buffer',
          ].join('\n'),
          'info'
        );
        return;
      }
      if (root === 'goto' && parts[1]) { onNavigate(parts[1]); appendEntry(trimmed, `Navigated to ${parts[1]}`, 'ok'); return; }
      if (root === 'overview') { appendEntry(trimmed, JSON.stringify(await repository.getOverview(), null, 2), 'ok'); return; }
      if (root === 'health') {
        if (!repository.getProvidersHealth) { appendEntry(trimmed, 'Provider health endpoint unavailable.', 'err'); return; }
        appendEntry(trimmed, JSON.stringify(await repository.getProvidersHealth(), null, 2), 'ok');
        return;
      }
      if (root === 'tenants' && (sub === 'list' || !sub)) {
        const list = businesses.length > 0 ? businesses : await repository.listBusinesses();
        appendEntry(trimmed, list.map((b) => `${b.id} | ${b.name} | ${b.plan} | ${b.usedThisPeriod}/${b.monthlyLimit} | ${b.isSuspended ? 'SUSPENDED' : 'ACTIVE'}`).join('\n') || 'No tenants found.', 'ok');
        return;
      }
      if (root === 'tenant' && sub === 'set-plan' && parts[2] && parts[3]) {
        const existing = businesses.find((b) => b.id === parts[2]);
        const updated = await repository.updateBusinessSubscription({ businessId: parts[2], plan: parts[3].toUpperCase(), monthlyLimit: existing?.monthlyLimit ?? 500, isCustomLimit: true });
        await onRefreshConsole();
        appendEntry(trimmed, `Updated ${parts[2]} -> plan=${updated.plan}`, 'ok');
        return;
      }
      if (root === 'tenant' && sub === 'limit' && parts[2] && parts[3]) {
        const existing = businesses.find((b) => b.id === parts[2]);
        const updated = await repository.updateBusinessSubscription({ businessId: parts[2], plan: existing?.plan ?? 'STARTER', monthlyLimit: Math.max(1, Number(parts[3])), isCustomLimit: true });
        await onRefreshConsole();
        appendEntry(trimmed, `Updated ${parts[2]} -> monthlyLimit=${updated.monthlyLimit}`, 'ok');
        return;
      }
      if (root === 'tenant' && (sub === 'suspend' || sub === 'unsuspend') && parts[2]) {
        if (!repository.updateBusinessSuspension) { appendEntry(trimmed, 'Suspension endpoint unavailable.', 'err'); return; }
        const isSuspended = sub === 'suspend';
        await repository.updateBusinessSuspension(parts[2], { isSuspended, reason: isSuspended ? 'Suspended via VF-OPS CLI' : undefined });
        await onRefreshConsole();
        appendEntry(trimmed, `Tenant ${parts[2]} is now ${isSuspended ? 'SUSPENDED' : 'ACTIVE'}.`, 'ok');
        return;
      }
      if (root === 'dlq' && (sub === 'list' || !sub)) {
        const dlq = await repository.listDeadLetters();
        appendEntry(trimmed, dlq.length === 0 ? 'Dead-letter queue is empty.' : dlq.map((d) => `${d.id} | ${d.businessName} | ${d.channel} | ${d.lastError || 'Failed'}`).join('\n'), 'ok');
        return;
      }
      if (root === 'dlq' && sub === 'replay' && parts[2]) {
        if (parts[2] === 'all') {
          const dlq = await repository.listDeadLetters();
          if (dlq.length === 0) { appendEntry(trimmed, 'No dead-letter requests to replay.', 'info'); return; }
          const res = await repository.replayDeadLettersBulk(dlq.map((d) => d.id));
          await onRefreshConsole();
          appendEntry(trimmed, `Replayed ${res.replayedCount} dead-letter request(s).`, 'ok');
        } else {
          const res = await repository.replayDeadLetter(parts[2]);
          await onRefreshConsole();
          appendEntry(trimmed, `Replayed ${res.replayedId} -> ${res.status}`, 'ok');
        }
        return;
      }
      if (root === 'redis') {
        if ((sub === 'info' || !sub) && repository.getRedisOverview) {
          appendEntry(trimmed, JSON.stringify(await repository.getRedisOverview(), null, 2), 'ok');
          return;
        }
        if (sub === 'scan' && repository.scanRedisKeys) {
          appendEntry(trimmed, JSON.stringify(await repository.scanRedisKeys(parts[2] || "*", 25), null, 2), 'ok');
          return;
        }
        if (sub === 'cli' && repository.executeRedisCli) {
          const cmdStr = trimmed.replace(/^redis\s+cli\s+/i, "");
          const res = await repository.executeRedisCli({ command: cmdStr, allowWrite: false });
          appendEntry(trimmed, JSON.stringify(res.result, null, 2), 'ok');
          return;
        }
      }
      if (root === 'queues') {
        if ((sub === 'status' || !sub) && repository.getQueuesStatus) {
          appendEntry(trimmed, JSON.stringify(await repository.getQueuesStatus(), null, 2), 'ok');
          return;
        }
        if ((sub === 'pause' || sub === 'resume' || sub === 'retry-failed' || sub === 'clean-failed') && repository.controlQueues) {
          const q = await repository.controlQueues(sub);
          appendEntry(trimmed, `Queue ${q.queueName} -> ${q.isPaused ? 'PAUSED' : 'RUNNING'}`, 'ok');
          return;
        }
      }
      if (root === 'flags' && repository.getFeatureFlags) {
        appendEntry(trimmed, JSON.stringify((await repository.getFeatureFlags()).flags, null, 2), 'ok');
        return;
      }
      if (root === 'banner' && repository.updateFeatureFlags) {
        const message = sub === 'clear' ? '' : parts.slice(2).join(' ');
        const res = await repository.updateFeatureFlags({ maintenanceBanner: message });
        appendEntry(trimmed, res.flags.maintenanceBanner ? `Banner set: "${res.flags.maintenanceBanner}"` : 'Banner cleared.', 'ok');
        return;
      }
      if (root === 'db' && sub === 'sql' && repository.executePostgresSql) {
        const sqlQuery = trimmed.replace(/^db\s+sql\s+/i, "");
        const res = await repository.executePostgresSql({ sql: sqlQuery, allowWrite: false });
        appendEntry(trimmed, `[${res.mode} · ${res.durationMs}ms · ${res.rowCount} rows]\n${JSON.stringify(res.rows, null, 2)}`, 'ok');
        return;
      }
      if (root === 'db' && sub === 'vacuum' && repository.runPostgresMaintenance) {
        const res = await repository.runPostgresMaintenance({ action: "VACUUM_ANALYZE", tableName: parts[2] });
        appendEntry(trimmed, `VACUUM ANALYZE completed on ${res.operation.target} in ${res.operation.durationMs}ms.`, 'ok');
        return;
      }
      if (root === 'db' && sub === 'browse' && parts[2] && repository.browseTable) {
        const res = await repository.browseTable({ table: parts[2], page: 1, pageSize: 5 });
        appendEntry(trimmed, `Table ${res.table} (total=${res.total}):\n${JSON.stringify(res.rows, null, 2)}`, 'ok');
        return;
      }
      appendEntry(trimmed, `Unknown command "${trimmed}". Type \`help\` to inspect supported commands.`, 'err');
    } catch (err) {
      appendEntry(trimmed, err instanceof Error ? err.message : 'Command execution failed', 'err');
    } finally {
      setRunning(false);
    }
  };

  useEffect(() => {
    if (queuedCommand) {
      void executeCommand(queuedCommand);
      onConsumeQueuedCommand?.();
    }
  }, [queuedCommand]);

  return (
    <div style={{ background: '#0d1117', color: '#e6edf3', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace', fontSize: '12px', borderRadius: fullScreen ? '16px' : '0', border: fullScreen ? '1px solid #30363d' : 'none', display: 'flex', flexDirection: 'column', height: fullScreen ? '520px' : '240px' }}>
      <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {entries.map((entry) => (
          <div key={entry.id}>
            <div style={{ color: '#7ee787', fontWeight: 600 }}>
              <span style={{ color: '#8b949e', marginRight: '8px' }}>[{entry.timestamp}]</span>
              VF-OPS &gt; {entry.command}
            </div>
            <pre style={{ margin: '4px 0 0', whiteSpace: 'pre-wrap', wordBreak: 'break-word', color: entry.tone === 'err' ? '#ffa198' : entry.tone === 'info' ? '#79c0ff' : '#c9d1d9' }}>
              {entry.output}
            </pre>
          </div>
        ))}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void executeCommand(input); }} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 16px', borderTop: '1px solid #30363d', background: '#161b22' }}>
        <span style={{ color: '#7ee787', fontWeight: 700 }}>VF-OPS &gt;</span>
        <input
          type="text"
          aria-label="VF-OPS CLI command input"
          disabled={running}
          placeholder={running ? 'Executing...' : 'Enter command (help, health, tenants list, queues status, dlq list)...'}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Tab') {
              e.preventDefault();
              const q = input.trim().toLowerCase();
              const match = q ? KNOWN_COMMANDS.find((c) => c.toLowerCase().startsWith(q)) : undefined;
              if (match) setInput(match);
            } else if (e.key === 'ArrowUp' && cmdHistory.length > 0) {
              e.preventDefault();
              const next = Math.min(cmdHistory.length - 1, historyCursor + 1);
              setHistoryCursor(next);
              setInput(cmdHistory[next]);
            } else if (e.key === 'ArrowDown') {
              e.preventDefault();
              if (historyCursor <= 0) { setHistoryCursor(-1); setInput(''); }
              else { const next = historyCursor - 1; setHistoryCursor(next); setInput(cmdHistory[next]); }
            }
          }}
          style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', color: '#f0f6fc', fontFamily: 'inherit', fontSize: '12px' }}
        />
      </form>
    </div>
  );
}

export interface OpsCliDrawerProps extends OpsCliConsoleProps {
  open: boolean;
  onClose: () => void;
  onExpandFullScreen: () => void;
}

export function OpsCliDrawer({ open, onClose, onExpandFullScreen, ...consoleProps }: OpsCliDrawerProps) {
  if (!open) return null;
  return (
    <div role="region" aria-label="VF-OPS Command Line Drawer" style={{ position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 60, borderTop: '1px solid #30363d', boxShadow: '0 -12px 32px rgba(0, 0, 0, 0.25)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 16px', background: '#161b22', color: '#e6edf3', fontSize: '12px', borderBottom: '1px solid #30363d' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
          <Terminal size={14} />
          <span>VF-OPS Terminal Drawer</span>
          <span style={{ opacity: 0.65, fontWeight: 400 }}>(Tab to autocomplete · ↑/↓ history)</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button type="button" onClick={onExpandFullScreen} style={{ background: 'transparent', border: 'none', color: '#c9d1d9', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11px' }}>
            <Maximize2 size={13} /> Full Screen
          </button>
          <button type="button" onClick={onClose} aria-label="Close CLI drawer" style={{ background: 'transparent', border: 'none', color: '#c9d1d9', cursor: 'pointer' }}>
            <X size={15} />
          </button>
        </div>
      </div>
      <OpsCliConsole {...consoleProps} fullScreen={false} />
    </div>
  );
}
