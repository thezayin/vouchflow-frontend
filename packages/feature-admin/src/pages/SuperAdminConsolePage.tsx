import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Command,
  LogOut,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import {
  AccessBlockRuleRow,
  AccessBlockType,
  AdminAuditLogRow,
  AdminBusinessRow,
  AdminDeadLetterRow,
  AdminOverview,
  AdminRepository,
  AuthSession,
} from '@vouchflow/core-domain';
import {
  Card,
  FixedSidebarLayout,
  OutlinePillButton,
  PrimaryPillButton,
  StatusBadge,
} from '@vouchflow/core-ui';
import { DatabaseDataSection } from '../components/DatabaseDataSection';
import {
  AuthTimelineSection,
  MessagingEmailSection,
  RuntimeErrorsSection,
} from '../components/Slice2OpsSections';
import {
  AnalyticsCostSection,
  BullMqQueueSection,
  PlatformFlagsAndTelemetrySection,
} from '../components/Slice3AnalyticsOpsSections';
import {
  ADMIN_NAV_GROUPS,
  AdminDomainId,
  resolveAdminRoute,
} from '../navigation/adminRoutes';
import { CommandPaletteModal } from '../components/CommandPaletteModal';
import { OpsCliConsole, OpsCliDrawer } from '../components/OpsCliDrawer';
import { RedisControlPlane } from '../components/RedisControlPlane';
import { PostgresControlPlane } from '../components/PostgresControlPlane';

export interface SuperAdminConsolePageProps {
  session: AuthSession;
  repository: AdminRepository;
  onSignOut: () => void;
  initialPath?: string;
}

const PLAN_OPTIONS = ['INDIVIDUAL', 'STARTER', 'PRO', 'AGENCY'] as const;
const AUDIT_EVENT_FILTERS = [
  'ALL',
  'OWNER_SIGNUP_INITIATED',
  'OWNER_SESSION_AUTHENTICATED',
  'OWNER_PASSWORD_RESET',
  'BUSINESS_KEYS_ROTATED',
  'USER_ACCOUNT_DELETED',
  'ADMIN_SUBSCRIPTION_UPDATED',
] as const;

function getInitialAdminPath(initialPath?: string): string {
  if (initialPath) return initialPath;
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
    const p = window.location.pathname.replace(/\/+$/, '');
    return p === '/admin' ? '/admin/overview' : p;
  }
  return '/admin/overview';
}

export function SuperAdminConsolePage({
  session,
  repository,
  onSignOut,
  initialPath,
}: SuperAdminConsolePageProps) {
  const [activePath, setActivePath] = useState<string>(() =>
    getInitialAdminPath(initialPath)
  );
  const [expandedGroups, setExpandedGroups] = useState<Record<AdminDomainId, boolean>>({
    overview: true,
    database: true,
    redis: true,
    tenants: true,
    messaging: true,
    security: true,
    system: true,
  });
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [cliDrawerOpen, setCliDrawerOpen] = useState(false);
  const [queuedCliCommand, setQueuedCliCommand] = useState<string | null>(null);

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [businesses, setBusinesses] = useState<AdminBusinessRow[]>([]);
  const [deadLetters, setDeadLetters] = useState<AdminDeadLetterRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogRow[]>([]);
  const [accessRules, setAccessRules] = useState<AccessBlockRuleRow[]>([]);
  const [ruleType, setRuleType] = useState<AccessBlockType>('COUNTRY');
  const [ruleValue, setRuleValue] = useState('');
  const [ruleCountryCode, setRuleCountryCode] = useState('');
  const [ruleReason, setRuleReason] = useState('');
  const [auditEventFilter, setAuditEventFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const [selectedDeadIds, setSelectedDeadIds] = useState<string[]>([]);
  const [replayingId, setReplayingId] = useState<string | null>(null);
  const [isBulkReplaying, setIsBulkReplaying] = useState(false);

  const [draftPlans, setDraftPlans] = useState<Record<string, string>>({});
  const [draftLimits, setDraftLimits] = useState<Record<string, string>>({});
  const [selectedBusinessIds, setSelectedBusinessIds] = useState<string[]>([]);
  const [bulkLimitValue, setBulkLimitValue] = useState('2500');
  const [savingBusinessId, setSavingBusinessId] = useState<string | null>(null);
  const [isBulkUpdatingLimit, setIsBulkUpdatingLimit] = useState(false);

  const navigateAdmin = useCallback((nextPath: string) => {
    const resolved = resolveAdminRoute(nextPath);
    setActivePath(resolved.leaf.path);
    setExpandedGroups((prev) => ({ ...prev, [resolved.group.id]: true }));
    if (
      typeof window !== 'undefined' &&
      window.location.pathname.startsWith('/admin') &&
      window.location.pathname !== resolved.leaf.path
    ) {
      window.history.pushState(null, '', resolved.leaf.path);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.location.pathname === '/admin') {
      window.history.replaceState(null, '', '/admin/overview');
    }
    const onPopState = () => {
      if (window.location.pathname.startsWith('/admin')) {
        const p = window.location.pathname.replace(/\/+$/, '');
        setActivePath(p === '/admin' ? '/admin/overview' : p);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.key === '`') {
        e.preventDefault();
        setCliDrawerOpen((prev) => !prev);
      }
    };
    window.addEventListener('popstate', onPopState);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [ov, bizList, dlList, logsList, rulesList] = await Promise.all([
        repository.getOverview(),
        repository.listBusinesses(),
        repository.listDeadLetters(),
        repository.listAuditLogs
          ? repository.listAuditLogs({
              eventType: auditEventFilter === 'ALL' ? undefined : auditEventFilter,
              limit: 25,
            })
          : Promise.resolve([]),
        repository.listAccessRules ? repository.listAccessRules() : Promise.resolve([]),
      ]);
      setOverview(ov);
      setBusinesses(bizList);
      setDeadLetters(dlList);
      setAuditLogs(logsList);
      setAccessRules(rulesList);

      const nextPlans: Record<string, string> = {};
      const nextLimits: Record<string, string> = {};
      for (const b of bizList) {
        nextPlans[b.id] = b.plan;
        nextLimits[b.id] = String(b.monthlyLimit);
      }
      setDraftPlans(nextPlans);
      setDraftLimits(nextLimits);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to load admin console data'
      );
    } finally {
      setLoading(false);
    }
  }, [repository, auditEventFilter]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const toggleDeadLetterSelection = (id: string) => {
    setSelectedDeadIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleReplaySingle = async (requestId: string) => {
    setReplayingId(requestId);
    setErrorMsg(null);
    setStatusNotice(null);
    try {
      await repository.replayDeadLetter(requestId);
      setDeadLetters((prev) => prev.filter((row) => row.id !== requestId));
      setSelectedDeadIds((prev) => prev.filter((id) => id !== requestId));
      setStatusNotice(`Replayed dead-letter request ${requestId} to queue.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to replay dead-letter request'
      );
    } finally {
      setReplayingId(null);
    }
  };

  const handleBulkReplay = async () => {
    if (selectedDeadIds.length === 0) return;
    setIsBulkReplaying(true);
    setErrorMsg(null);
    setStatusNotice(null);
    try {
      const result = await repository.replayDeadLettersBulk(selectedDeadIds);
      const replayedSet = new Set(selectedDeadIds);
      setDeadLetters((prev) => prev.filter((row) => !replayedSet.has(row.id)));
      setSelectedDeadIds([]);
      setStatusNotice(
        `Replayed ${result.replayedCount} dead-letter request(s) to queue.`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Bulk dead-letter replay failed'
      );
    } finally {
      setIsBulkReplaying(false);
    }
  };

  const handleSaveSubscriptionOverride = async (businessId: string) => {
    const plan = draftPlans[businessId] || 'STARTER';
    const monthlyLimit = Math.max(1, Number(draftLimits[businessId] || '500'));
    setSavingBusinessId(businessId);
    setErrorMsg(null);
    setStatusNotice(null);
    try {
      const updated = await repository.updateBusinessSubscription({
        businessId,
        plan,
        monthlyLimit,
        isCustomLimit: true,
      });
      setBusinesses((prev) =>
        prev.map((row) =>
          row.id === businessId
            ? {
                ...row,
                plan: updated.plan ?? plan,
                monthlyLimit: updated.monthlyLimit ?? monthlyLimit,
                isCustomLimit: true,
              }
            : row
        )
      );
      setStatusNotice(
        `Updated subscription for ${businessId} (${plan}, limit ${monthlyLimit}/mo).`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to update subscription override'
      );
    } finally {
      setSavingBusinessId(null);
    }
  };

  const toggleBusinessSelection = (id: string) => {
    setSelectedBusinessIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkLimitUpdate = async () => {
    const parsedLimit = Math.max(1, Number(bulkLimitValue || '500'));
    if (selectedBusinessIds.length === 0) return;
    setIsBulkUpdatingLimit(true);
    setErrorMsg(null);
    setStatusNotice(null);
    try {
      const res = await repository.bulkUpdateBusinessLimits({
        businessIds: selectedBusinessIds,
        monthlyLimit: parsedLimit,
      });
      const idSet = new Set(selectedBusinessIds);
      setBusinesses((prev) =>
        prev.map((row) =>
          idSet.has(row.id)
            ? { ...row, monthlyLimit: parsedLimit, isCustomLimit: true }
            : row
        )
      );
      setDraftLimits((prev) => {
        const copy = { ...prev };
        for (const id of idSet) {
          copy[id] = String(parsedLimit);
        }
        return copy;
      });
      setStatusNotice(
        `Applied monthly limit ${parsedLimit} to ${res.updatedCount} tenant(s).`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Bulk limit override failed'
      );
    } finally {
      setIsBulkUpdatingLimit(false);
    }
  };

  const handleCreateAccessRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repository.upsertAccessRule || !ruleValue.trim()) return;
    setErrorMsg(null);
    setStatusNotice(null);
    try {
      const created = await repository.upsertAccessRule({
        type: ruleType,
        value: ruleValue.trim(),
        ...(ruleType === 'CITY' && ruleCountryCode.trim()
          ? { countryCode: ruleCountryCode.trim().toUpperCase() }
          : {}),
        ...(ruleReason.trim() ? { reason: ruleReason.trim() } : {}),
      });
      setAccessRules((prev) => [
        created,
        ...prev.filter((r) => r.id !== created.id),
      ]);
      setRuleValue('');
      setRuleCountryCode('');
      setRuleReason('');
      setStatusNotice(`Added ${created.type} block rule for "${created.value}".`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save access rule');
    }
  };

  const handleDeleteAccessRule = async (ruleId: string) => {
    if (!repository.deleteAccessRule) return;
    setErrorMsg(null);
    setStatusNotice(null);
    try {
      await repository.deleteAccessRule(ruleId);
      setAccessRules((prev) => prev.filter((r) => r.id !== ruleId));
      setStatusNotice('Access block rule removed.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete access rule');
    }
  };

  const handleUserSuspensionAction = async (
    businessId: string,
    user: { id: string; email: string; isSuspended?: boolean },
    options: { isSuspended: boolean; revokeSessions?: boolean }
  ) => {
    if (!repository.updateUserSuspension) return;
    setErrorMsg(null);
    setStatusNotice(null);
    try {
      const updated = await repository.updateUserSuspension(user.id, {
        isSuspended: options.isSuspended,
        revokeSessions: options.revokeSessions,
        reason: options.isSuspended
          ? 'Suspended in read-only mode by Super-Admin'
          : undefined,
      });
      setBusinesses((prev) =>
        prev.map((row) =>
          row.id === businessId
            ? {
                ...row,
                users: (row.users ?? []).map((u) =>
                  u.id === user.id
                    ? {
                        ...u,
                        isSuspended: updated.isSuspended,
                        suspendedReason: updated.suspendedReason,
                      }
                    : u
                ),
              }
            : row
        )
      );
      setStatusNotice(
        options.revokeSessions && !options.isSuspended
          ? `Forced session logout for ${user.email}.`
          : options.isSuspended
            ? `Suspended user ${user.email} and revoked active sessions.`
            : `Restored active access for user ${user.email}.`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to update user access'
      );
    }
  };

  const handleToggleBusinessSuspension = async (biz: AdminBusinessRow) => {
    if (!repository.updateBusinessSuspension) return;
    const nextSuspended = !biz.isSuspended;
    setErrorMsg(null);
    setStatusNotice(null);
    try {
      const updated = await repository.updateBusinessSuspension(biz.id, {
        isSuspended: nextSuspended,
        reason: nextSuspended
          ? 'Suspended in read-only mode by Super-Admin'
          : undefined,
      });
      setBusinesses((prev) =>
        prev.map((row) =>
          row.id === biz.id
            ? {
                ...row,
                isSuspended: updated.isSuspended,
                suspendedReason: updated.suspendedReason,
              }
            : row
        )
      );
      setStatusNotice(
        nextSuspended
          ? `Suspended "${biz.name}" in read-only mode.`
          : `Restored full access for "${biz.name}".`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Failed to update suspension status'
      );
    }
  };

  const { group: currentGroup, leaf: currentLeaf } = resolveAdminRoute(activePath);

  const openCliWithCommand = (cmd: string) => {
    setQueuedCliCommand(cmd);
    if (currentLeaf.path !== '/admin/system/cli') {
      setCliDrawerOpen(true);
    }
  };

  const renderDeadLetterCard = () => (
    <Card>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '12px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: '16px' }}>
            Dead-Letter Queue &amp; Replay
          </h2>
          <p style={{ margin: '2px 0 0', fontSize: '12px', opacity: 0.75 }}>
            Retry failed or dead-lettered review requests individually or in bulk
          </p>
        </div>
        <PrimaryPillButton
          type="button"
          disabled={selectedDeadIds.length === 0 || isBulkReplaying}
          onClick={() => void handleBulkReplay()}
        >
          <RotateCcw size={14} />
          {isBulkReplaying
            ? 'Replaying...'
            : `Bulk Replay (${selectedDeadIds.length})`}
        </PrimaryPillButton>
      </div>

      {deadLetters.length === 0 ? (
        <p style={{ margin: 0, fontSize: '13px' }}>
          No dead-letter requests pending replay.
        </p>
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
              <tr style={{ textAlign: 'left' }}>
                <th style={{ padding: '8px' }}>Select</th>
                <th style={{ padding: '8px' }}>Request ID</th>
                <th style={{ padding: '8px' }}>Tenant</th>
                <th style={{ padding: '8px' }}>Channel</th>
                <th style={{ padding: '8px' }}>Error</th>
                <th style={{ padding: '8px' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {deadLetters.map((item) => (
                <tr
                  key={item.id}
                  style={{ borderTop: '1px solid var(--vf-border)' }}
                >
                  <td style={{ padding: '8px' }}>
                    <input
                      type="checkbox"
                      aria-label={`Select dead-letter ${item.id}`}
                      checked={selectedDeadIds.includes(item.id)}
                      onChange={() => toggleDeadLetterSelection(item.id)}
                    />
                  </td>
                  <td style={{ padding: '8px' }}>
                    <code>{item.id}</code>
                  </td>
                  <td style={{ padding: '8px' }}>{item.businessName}</td>
                  <td style={{ padding: '8px' }}>
                    <StatusBadge tone="warn">{item.channel}</StatusBadge>
                  </td>
                  <td style={{ padding: '8px' }}>
                    {item.lastError || 'Delivery failed'}
                  </td>
                  <td style={{ padding: '8px' }}>
                    <OutlinePillButton
                      type="button"
                      disabled={replayingId === item.id}
                      onClick={() => void handleReplaySingle(item.id)}
                    >
                      <RotateCcw size={13} />
                      {replayingId === item.id ? 'Replaying...' : 'Replay'}
                    </OutlinePillButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );

  const renderTenantSubscriptionsCard = () => (
    <Card>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '12px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: '16px' }}>
            Tenant Subscriptions &amp; Limit Overrides
          </h2>
          <p style={{ margin: '2px 0 0', fontSize: '12px', opacity: 0.75 }}>
            Override plan tiers and monthly dispatch quotas per business or across selected tenants
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <input
            type="number"
            min={1}
            aria-label="Bulk monthly limit"
            className="vf-auth-input"
            style={{ width: '110px' }}
            value={bulkLimitValue}
            onChange={(e) => setBulkLimitValue(e.target.value)}
          />
          <PrimaryPillButton
            type="button"
            disabled={selectedBusinessIds.length === 0 || isBulkUpdatingLimit}
            onClick={() => void handleBulkLimitUpdate()}
          >
            <Building2 size={14} />
            {isBulkUpdatingLimit
              ? 'Updating...'
              : `Bulk Limit (${selectedBusinessIds.length})`}
          </PrimaryPillButton>
        </div>
      </div>

      {businesses.length === 0 ? (
        <p style={{ margin: 0, fontSize: '13px' }}>No tenants found.</p>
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
              <tr style={{ textAlign: 'left' }}>
                <th style={{ padding: '8px' }}>Select</th>
                <th style={{ padding: '8px' }}>Business</th>
                <th style={{ padding: '8px' }}>Usage</th>
                <th style={{ padding: '8px' }}>Plan</th>
                <th style={{ padding: '8px' }}>Monthly Limit</th>
                <th style={{ padding: '8px' }}>Override</th>
              </tr>
            </thead>
            <tbody>
              {businesses.map((biz) => (
                <tr
                  key={biz.id}
                  style={{ borderTop: '1px solid var(--vf-border)' }}
                >
                  <td style={{ padding: '8px' }}>
                    <input
                      type="checkbox"
                      aria-label={`Select tenant ${biz.name}`}
                      checked={selectedBusinessIds.includes(biz.id)}
                      onChange={() => toggleBusinessSelection(biz.id)}
                    />
                  </td>
                  <td style={{ padding: '8px' }}>
                    <div>
                      <strong>{biz.name}</strong>
                    </div>
                    <div
                      style={{
                        fontSize: '12px',
                        color: 'var(--vf-text-muted-surface)',
                      }}
                    >
                      {biz.ownerEmail}
                    </div>
                  </td>
                  <td style={{ padding: '8px' }}>
                    {biz.usedThisPeriod} / {biz.monthlyLimit}
                  </td>
                  <td style={{ padding: '8px' }}>
                    <select
                      aria-label={`Plan for ${biz.name}`}
                      className="vf-auth-input"
                      value={draftPlans[biz.id] ?? biz.plan}
                      onChange={(e) =>
                        setDraftPlans((prev) => ({
                          ...prev,
                          [biz.id]: e.target.value,
                        }))
                      }
                    >
                      {PLAN_OPTIONS.map((plan) => (
                        <option key={plan} value={plan}>
                          {plan}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td style={{ padding: '8px' }}>
                    <input
                      type="number"
                      min={1}
                      aria-label={`Monthly limit for ${biz.name}`}
                      className="vf-auth-input"
                      style={{ width: '110px' }}
                      value={draftLimits[biz.id] ?? String(biz.monthlyLimit)}
                      onChange={(e) =>
                        setDraftLimits((prev) => ({
                          ...prev,
                          [biz.id]: e.target.value,
                        }))
                      }
                    />
                  </td>
                  <td style={{ padding: '8px' }}>
                    <OutlinePillButton
                      type="button"
                      disabled={savingBusinessId === biz.id}
                      onClick={() => void handleSaveSubscriptionOverride(biz.id)}
                    >
                      {savingBusinessId === biz.id ? 'Saving...' : 'Save Override'}
                    </OutlinePillButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );

  const renderActiveRouteContent = () => {
    const path = currentLeaf.path;

    if (path === '/admin/overview') {
      return (
        <>
          {loading && !overview ? (
            <Card>
              <h2 style={{ margin: '0 0 6px', fontSize: '15px' }}>
                Loading Platform Metrics
              </h2>
              <p style={{ margin: 0, fontSize: '13px' }}>
                Fetching overview, tenants, and dead-letter queue...
              </p>
            </Card>
          ) : overview ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                gap: '12px',
              }}
            >
              <Card>
                <div style={{ fontSize: '12px', opacity: 0.75 }}>Tenants</div>
                <strong style={{ fontSize: '22px' }}>
                  {overview.totalBusinesses}
                </strong>
              </Card>
              <Card>
                <div style={{ fontSize: '12px', opacity: 0.75 }}>
                  Active Subscriptions
                </div>
                <strong style={{ fontSize: '22px' }}>
                  {overview.activeSubscriptions}
                </strong>
              </Card>
              <Card>
                <div style={{ fontSize: '12px', opacity: 0.75 }}>
                  Dispatched Requests
                </div>
                <strong style={{ fontSize: '22px' }}>
                  {overview.totalRequests}
                </strong>
              </Card>
              <Card>
                <div style={{ fontSize: '12px', opacity: 0.75 }}>Dead Letters</div>
                <strong style={{ fontSize: '22px' }}>
                  {deadLetters.length}
                </strong>
              </Card>
            </div>
          ) : null}

          <AnalyticsCostSection
            repository={repository}
            onStatus={(msg) => setStatusNotice(msg)}
            onError={(msg) => setErrorMsg(msg)}
          />

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
            <Card>
              <div style={{ fontSize: '12px', opacity: 0.75 }}>Postgres Control Plane</div>
              <strong style={{ fontSize: '15px', display: 'block', margin: '4px 0 8px' }}>
                Tables, Monitoring &amp; SQL
              </strong>
              <OutlinePillButton type="button" onClick={() => navigateAdmin('/admin/database/tables')}>
                Open Postgres Suite
              </OutlinePillButton>
            </Card>
            <Card>
              <div style={{ fontSize: '12px', opacity: 0.75 }}>Redis &amp; BullMQ Engine</div>
              <strong style={{ fontSize: '15px', display: 'block', margin: '4px 0 8px' }}>
                Workers, Memory &amp; Keyspace
              </strong>
              <OutlinePillButton type="button" onClick={() => navigateAdmin('/admin/redis/queues')}>
                Open Redis Suite
              </OutlinePillButton>
            </Card>
            <Card>
              <div style={{ fontSize: '12px', opacity: 0.75 }}>Tenants &amp; Dead Letters</div>
              <strong style={{ fontSize: '15px', display: 'block', margin: '4px 0 8px' }}>
                Quotas, Suspensions &amp; DLQ
              </strong>
              <OutlinePillButton type="button" onClick={() => navigateAdmin('/admin/tenants/subscriptions')}>
                Manage Tenants
              </OutlinePillButton>
            </Card>
          </div>
        </>
      );
    }

    if (path === '/admin/database/tables') {
      return (
        <DatabaseDataSection
          repository={repository}
          onStatus={(msg) => setStatusNotice(msg)}
          onError={(msg) => setErrorMsg(msg)}
        />
      );
    }

    if (path.startsWith('/admin/database/')) {
      return (
        <PostgresControlPlane
          subRoute={path}
          repository={repository}
          onStatus={(msg) => setStatusNotice(msg)}
          onError={(msg) => setErrorMsg(msg)}
          onOpenCli={(cmd) => openCliWithCommand(cmd)}
        />
      );
    }

    if (path === '/admin/redis/queues') {
      return (
        <BullMqQueueSection
          repository={repository}
          onStatus={(msg) => setStatusNotice(msg)}
          onError={(msg) => setErrorMsg(msg)}
        />
      );
    }

    if (path.startsWith('/admin/redis/')) {
      return (
        <RedisControlPlane
          subRoute={path}
          repository={repository}
          onStatus={(msg) => setStatusNotice(msg)}
          onError={(msg) => setErrorMsg(msg)}
          onOpenCli={(cmd) => openCliWithCommand(cmd)}
        />
      );
    }

    if (path === '/admin/tenants/subscriptions') {
      return renderTenantSubscriptionsCard();
    }

    if (path === '/admin/tenants/access') {
      return (
        <Card>
          <h2 style={{ margin: '0 0 4px', fontSize: '16px', fontWeight: 600 }}>
            Tenant Suspension &amp; Login Forensics
          </h2>
          <p
            style={{
              margin: '0 0 12px',
              fontSize: '12px',
              color: 'var(--vf-text-muted-surface)',
            }}
          >
            Place tenants into read-only suspension mode, inspect owner login IPs, and revoke active sessions.
          </p>
          {businesses.length === 0 ? (
            <p style={{ margin: 0, fontSize: '13px' }}>No tenants found.</p>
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
                      borderBottom: '1px solid var(--vf-border-subtle)',
                      color: 'var(--vf-text-muted-surface)',
                    }}
                  >
                    <th style={{ padding: '8px' }}>Tenant</th>
                    <th style={{ padding: '8px' }}>Owners &amp; Last Login</th>
                    <th style={{ padding: '8px' }}>Access Mode</th>
                    <th style={{ padding: '8px' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {businesses.map((biz) => (
                    <tr
                      key={biz.id}
                      style={{
                        borderBottom: '1px solid var(--vf-border-subtle)',
                      }}
                    >
                      <td style={{ padding: '8px', fontWeight: 500 }}>
                        {biz.name}
                      </td>
                      <td style={{ padding: '8px', fontSize: '12px' }}>
                        {(biz.users ?? []).map((u) => (
                          <div
                            key={u.id}
                            style={{
                              display: 'flex',
                              flexWrap: 'wrap',
                              alignItems: 'center',
                              gap: '6px',
                              marginBottom: '4px',
                            }}
                          >
                            <span>
                              <strong>{u.email}</strong>
                              {u.lastLoginIp
                                ? ` · IP ${u.lastLoginIp}${u.lastLoginCity || u.lastLoginCountry ? ` (${[u.lastLoginCity, u.lastLoginCountry].filter(Boolean).join(', ')})` : ''}`
                                : ' · No login recorded yet'}
                            </span>
                            <button
                              type="button"
                              className="vf-btn-outline"
                              style={{ padding: '2px 8px', fontSize: '11px' }}
                              onClick={() =>
                                void handleUserSuspensionAction(biz.id, u, {
                                  isSuspended: !u.isSuspended,
                                  revokeSessions: true,
                                })
                              }
                            >
                              {u.isSuspended ? 'Unsuspend User' : 'Suspend User'}
                            </button>
                            <button
                              type="button"
                              className="vf-btn-outline"
                              style={{ padding: '2px 8px', fontSize: '11px' }}
                              onClick={() =>
                                void handleUserSuspensionAction(biz.id, u, {
                                  isSuspended: Boolean(u.isSuspended),
                                  revokeSessions: true,
                                })
                              }
                            >
                              Force Logout
                            </button>
                          </div>
                        ))}
                      </td>
                      <td style={{ padding: '8px' }}>
                        <StatusBadge tone={biz.isSuspended ? 'warn' : 'ok'}>
                          {biz.isSuspended ? 'SUSPENDED (READ-ONLY)' : 'ACTIVE'}
                        </StatusBadge>
                      </td>
                      <td style={{ padding: '8px' }}>
                        <button
                          type="button"
                          className="vf-btn-outline"
                          onClick={() => handleToggleBusinessSuspension(biz)}
                        >
                          {biz.isSuspended ? 'Unsuspend' : 'Suspend (Read-Only)'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      );
    }

    if (path === '/admin/messaging/dispatches') {
      return (
        <>
          {renderDeadLetterCard()}
          <MessagingEmailSection
            repository={repository}
            onStatus={(msg) => setStatusNotice(msg)}
            onError={(msg) => setErrorMsg(msg)}
          />
        </>
      );
    }

    if (path === '/admin/messaging/providers') {
      return (
        <MessagingEmailSection
          repository={repository}
          onStatus={(msg) => setStatusNotice(msg)}
          onError={(msg) => setErrorMsg(msg)}
        />
      );
    }

    if (path === '/admin/security/firewall') {
      return (
        <Card>
          <h2 style={{ margin: '0 0 4px', fontSize: '16px', fontWeight: 600 }}>
            Geo &amp; IP Access Blocklist
          </h2>
          <p
            style={{
              margin: '0 0 12px',
              fontSize: '12px',
              color: 'var(--vf-text-muted-surface)',
            }}
          >
            Block specific countries (ISO-2 code e.g. RU), cities (e.g. London), or IP addresses from accessing VouchFlow.
          </p>

          <form
            onSubmit={handleCreateAccessRule}
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '8px',
              marginBottom: '14px',
            }}
          >
            <select
              aria-label="Block rule type"
              className="vf-auth-input"
              value={ruleType}
              onChange={(e) => setRuleType(e.target.value as AccessBlockType)}
            >
              <option value="COUNTRY">COUNTRY (ISO-2)</option>
              <option value="CITY">CITY</option>
              <option value="IP">IP ADDRESS</option>
            </select>
            <input
              type="text"
              className="vf-auth-input"
              placeholder={
                ruleType === 'COUNTRY'
                  ? 'Country code (e.g. GB)'
                  : ruleType === 'CITY'
                    ? 'City name (e.g. London)'
                    : 'IP address (e.g. 203.0.113.42)'
              }
              value={ruleValue}
              onChange={(e) => setRuleValue(e.target.value)}
            />
            {ruleType === 'CITY' ? (
              <input
                type="text"
                className="vf-auth-input"
                placeholder="Country ISO-2 (optional)"
                maxLength={2}
                value={ruleCountryCode}
                onChange={(e) => setRuleCountryCode(e.target.value)}
              />
            ) : null}
            <input
              type="text"
              className="vf-auth-input"
              placeholder="Reason (optional)"
              value={ruleReason}
              onChange={(e) => setRuleReason(e.target.value)}
            />
            <button type="submit" className="vf-btn-primary">
              Add Block Rule
            </button>
          </form>

          {accessRules.length === 0 ? (
            <p
              style={{
                margin: 0,
                fontSize: '13px',
                color: 'var(--vf-text-muted-surface)',
              }}
            >
              No active Country, City, or IP block rules configured.
            </p>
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
                      borderBottom: '1px solid var(--vf-border-subtle)',
                      color: 'var(--vf-text-muted-surface)',
                    }}
                  >
                    <th style={{ padding: '8px' }}>Type</th>
                    <th style={{ padding: '8px' }}>Target</th>
                    <th style={{ padding: '8px' }}>Reason</th>
                    <th style={{ padding: '8px' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {accessRules.map((rule) => (
                    <tr
                      key={rule.id}
                      style={{
                        borderBottom: '1px solid var(--vf-border-subtle)',
                      }}
                    >
                      <td style={{ padding: '8px' }}>
                        <StatusBadge tone="err">{rule.type}</StatusBadge>
                      </td>
                      <td style={{ padding: '8px', fontWeight: 500 }}>
                        {rule.value}
                        {rule.countryCode ? ` (${rule.countryCode})` : ''}
                      </td>
                      <td style={{ padding: '8px' }}>
                        {rule.reason || 'Platform restriction'}
                      </td>
                      <td style={{ padding: '8px' }}>
                        <button
                          type="button"
                          className="vf-btn-outline"
                          onClick={() => handleDeleteAccessRule(rule.id)}
                        >
                          Lift Ban
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      );
    }

    if (path === '/admin/security/sessions') {
      return (
        <AuthTimelineSection
          repository={repository}
          onStatus={(msg) => setStatusNotice(msg)}
          onError={(msg) => setErrorMsg(msg)}
        />
      );
    }

    if (path === '/admin/security/audit') {
      return (
        <Card>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              marginBottom: '12px',
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 600 }}>
                Security &amp; Audit Logs
              </h2>
              <p
                style={{
                  margin: '2px 0 0',
                  fontSize: '12px',
                  color: 'var(--vf-text-muted-surface)',
                }}
              >
                PII-scrubbed authentication, key rotation, and admin mutation events.
              </p>
            </div>
            <select
              aria-label="Filter audit events"
              className="vf-auth-input"
              value={auditEventFilter}
              onChange={(e) => setAuditEventFilter(e.target.value)}
            >
              {AUDIT_EVENT_FILTERS.map((evt) => (
                <option key={evt} value={evt}>
                  {evt === 'ALL' ? 'All Security Events' : evt}
                </option>
              ))}
            </select>
          </div>

          {auditLogs.length === 0 ? (
            <p
              style={{
                margin: 0,
                fontSize: '13px',
                color: 'var(--vf-text-muted-surface)',
              }}
            >
              No audit log entries recorded for the selected filter.
            </p>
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
                      borderBottom: '1px solid var(--vf-border-subtle)',
                      color: 'var(--vf-text-muted-surface)',
                    }}
                  >
                    <th style={{ padding: '8px' }}>Timestamp</th>
                    <th style={{ padding: '8px' }}>Event</th>
                    <th style={{ padding: '8px' }}>Tenant</th>
                    <th style={{ padding: '8px' }}>Scrubbed Metadata</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((log) => (
                    <tr
                      key={log.id}
                      style={{
                        borderBottom: '1px solid var(--vf-border-subtle)',
                      }}
                    >
                      <td style={{ padding: '8px', whiteSpace: 'nowrap' }}>
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td style={{ padding: '8px' }}>
                        <StatusBadge tone="neutral">{log.eventType}</StatusBadge>
                      </td>
                      <td style={{ padding: '8px' }}>{log.businessName}</td>
                      <td
                        style={{
                          padding: '8px',
                          fontFamily: 'var(--vf-font-mono)',
                          fontSize: '11px',
                        }}
                      >
                        {JSON.stringify(log.payload)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      );
    }

    if (path === '/admin/system/cli') {
      return (
        <OpsCliConsole
          repository={repository}
          businesses={businesses}
          onRefreshConsole={loadAll}
          onNavigate={navigateAdmin}
          queuedCommand={queuedCliCommand}
          onConsumeQueuedCommand={() => setQueuedCliCommand(null)}
          fullScreen
        />
      );
    }

    if (path === '/admin/system/errors') {
      return (
        <RuntimeErrorsSection
          repository={repository}
          onStatus={(msg) => setStatusNotice(msg)}
          onError={(msg) => setErrorMsg(msg)}
        />
      );
    }

    return (
      <PlatformFlagsAndTelemetrySection
        repository={repository}
        onStatus={(msg) => setStatusNotice(msg)}
        onError={(msg) => setErrorMsg(msg)}
      />
    );
  };

  return (
    <>
      <FixedSidebarLayout
        brandTitle="VouchFlow"
        brandSubtitle="Ops Control Plane"
        sidebarTopExtra={
          <div
            style={{
              padding: '10px 12px',
              borderRadius: '12px',
              background: 'var(--vf-surface-subtle)',
              border: '1px solid var(--vf-border)',
              marginTop: '6px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                <ShieldCheck size={14} />
                <strong style={{ fontSize: '12px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {session.user.name}
                </strong>
              </div>
              <StatusBadge tone="ok">{session.user.role}</StatusBadge>
            </div>
            <div
              style={{
                fontSize: '11px',
                color: 'var(--vf-text-muted-canvas)',
                marginTop: '2px',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {session.user.email}
            </div>
          </div>
        }
        navigation={
          <nav aria-label="Super-Admin Navigation Tree" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {ADMIN_NAV_GROUPS.map((grp) => {
              const isExpanded = expandedGroups[grp.id];
              const isGroupActive = currentGroup.id === grp.id;
              return (
                <div key={grp.id}>
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedGroups((prev) => ({
                        ...prev,
                        [grp.id]: !prev[grp.id],
                      }))
                    }
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '6px 8px',
                      border: 'none',
                      background: 'transparent',
                      color: isGroupActive ? 'var(--vf-text)' : 'var(--vf-text-muted-canvas)',
                      fontSize: '11px',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      cursor: 'pointer',
                    }}
                  >
                    <span>{grp.label}</span>
                    {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                  </button>

                  {isExpanded ? (
                    <div className="vf-nav-list" style={{ marginTop: '2px' }}>
                      {grp.items.map((item) => {
                        const active = currentLeaf.path === item.path;
                        return (
                          <button
                            key={item.path}
                            type="button"
                            onClick={() => navigateAdmin(item.path)}
                            className={`vf-nav-item${active ? ' is-active' : ''}`}
                            style={{ padding: '8px 12px', fontSize: '13px' }}
                          >
                            <span>{item.label}</span>
                            {item.badge ? (
                              <span
                                style={{
                                  fontSize: '10px',
                                  padding: '1px 6px',
                                  borderRadius: '6px',
                                  background: 'var(--vf-track)',
                                  color: 'var(--vf-text-muted-surface)',
                                }}
                              >
                                {item.badge}
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </nav>
        }
        sidebarFooter={
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <OutlinePillButton type="button" onClick={() => void loadAll()}>
              <RefreshCw size={14} />
              Refresh Console
            </OutlinePillButton>
            <OutlinePillButton type="button" onClick={onSignOut}>
              <LogOut size={14} />
              Sign Out
            </OutlinePillButton>
          </div>
        }
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '18px',
            paddingBottom: cliDrawerOpen ? '270px' : '24px',
          }}
        >
          {/* Top Control Bar with Breadcrumbs, Cmd+K & CLI Drawer Toggle */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div
                style={{
                  fontSize: '12px',
                  color: 'var(--vf-text-muted-canvas)',
                  marginBottom: '4px',
                }}
              >
                Admin / {currentGroup.label} / <strong>{currentLeaf.label}</strong>
              </div>
              <h1 style={{ margin: 0, fontSize: '23px', fontWeight: 700 }}>
                {currentLeaf.title}
              </h1>
              <p
                style={{
                  margin: '4px 0 0',
                  fontSize: '13px',
                  color: 'var(--vf-text-muted-canvas)',
                }}
              >
                {currentLeaf.subtitle}
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <OutlinePillButton
                type="button"
                onClick={() => setPaletteOpen(true)}
              >
                <Command size={14} />
                Quick Jump (Cmd+K)
              </OutlinePillButton>
              <PrimaryPillButton
                type="button"
                onClick={() => setCliDrawerOpen((prev) => !prev)}
              >
                <Terminal size={14} />
                {cliDrawerOpen ? 'Hide CLI' : 'VF-OPS CLI'}
              </PrimaryPillButton>
            </div>
          </div>

          {errorMsg ? (
            <div
              role="alert"
              style={{
                padding: '12px 14px',
                borderRadius: '12px',
                background: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid rgba(239, 68, 68, 0.35)',
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <AlertTriangle size={15} />
              <span>{errorMsg}</span>
            </div>
          ) : null}

          {statusNotice ? (
            <div
              role="status"
              style={{
                padding: '12px 14px',
                borderRadius: '12px',
                background: 'rgba(16, 185, 129, 0.12)',
                border: '1px solid rgba(16, 185, 129, 0.35)',
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <CheckCircle2 size={15} />
              <span>{statusNotice}</span>
            </div>
          ) : null}

          {renderActiveRouteContent()}
        </div>
      </FixedSidebarLayout>

      <CommandPaletteModal
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigate={navigateAdmin}
        onOpenCliWithCommand={openCliWithCommand}
        businesses={businesses}
      />

      {currentLeaf.path !== '/admin/system/cli' ? (
        <OpsCliDrawer
          open={cliDrawerOpen}
          onClose={() => setCliDrawerOpen(false)}
          onExpandFullScreen={() => {
            setCliDrawerOpen(false);
            navigateAdmin('/admin/system/cli');
          }}
          repository={repository}
          businesses={businesses}
          onRefreshConsole={loadAll}
          onNavigate={navigateAdmin}
          queuedCommand={queuedCliCommand}
          onConsumeQueuedCommand={() => setQueuedCliCommand(null)}
        />
      ) : null}
    </>
  );
}
