export type AdminDomainId =
  | 'overview'
  | 'database'
  | 'redis'
  | 'tenants'
  | 'messaging'
  | 'security'
  | 'system';

export interface AdminNavLeaf {
  path: string;
  label: string;
  title: string;
  subtitle: string;
  keywords: string[];
  badge?: string;
}

export interface AdminNavGroup {
  id: AdminDomainId;
  label: string;
  defaultPath: string;
  items: AdminNavLeaf[];
}

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    id: 'overview',
    label: 'Command Overview',
    defaultPath: '/admin/overview',
    items: [
      {
        path: '/admin/overview',
        label: 'Executive Summary',
        title: 'Super-Admin Platform Oversight',
        subtitle:
          'Live tenant KPIs, outbound volume trends, provider burn-rate, and incident readiness.',
        keywords: ['overview', 'kpi', 'mrr', 'cost', 'growth', 'metrics'],
      },
    ],
  },
  {
    id: 'database',
    label: 'Postgres Database',
    defaultPath: '/admin/database/tables',
    items: [
      {
        path: '/admin/database/monitoring',
        label: 'Monitoring',
        title: 'Postgres Compute & Query Monitoring',
        subtitle:
          'Live connection pooler stats, active pg_stat_activity queries, cache hit ratio, and advisors.',
        keywords: ['postgres', 'monitoring', 'cpu', 'ram', 'deadlocks', 'queries', 'neon'],
        badge: 'P2',
      },
      {
        path: '/admin/database/tables',
        label: 'Tables',
        title: 'Postgres Tables & Retention',
        subtitle:
          'Inspect live PostgreSQL records across all 10 Prisma models, customer opt-outs, and retention cleanup.',
        keywords: ['tables', 'prisma', 'records', 'user', 'business', 'customer', 'retention'],
      },
      {
        path: '/admin/database/sql',
        label: 'SQL Editor',
        title: 'Interactive SQL Editor',
        subtitle:
          'Execute audited read-only or unlocked write queries with EXPLAIN ANALYZE plan inspection.',
        keywords: ['sql', 'editor', 'query', 'explain', 'select', 'postgres'],
        badge: 'P2',
      },
      {
        path: '/admin/database/backups',
        label: 'Backup & Restore',
        title: 'Logical Snapshots & Restore',
        subtitle:
          'On-demand schema/table logical exports, snapshot retention windows, and dry-run restore.',
        keywords: ['backup', 'restore', 'snapshot', 'dump', 'export'],
        badge: 'P2',
      },
      {
        path: '/admin/database/computes',
        label: 'Computes',
        title: 'Compute Pools & Maintenance',
        subtitle:
          'Manage connection pool saturation, idle backends, and manual VACUUM ANALYZE runs.',
        keywords: ['compute', 'pooler', 'vacuum', 'connections'],
        badge: 'P2',
      },
      {
        path: '/admin/database/data-api',
        label: 'Data API',
        title: 'Scoped Table Data API',
        subtitle:
          'Configure REST data access tokens and endpoint exposure per PostgreSQL table.',
        keywords: ['data api', 'rest', 'token', 'endpoints'],
        badge: 'P2',
      },
      {
        path: '/admin/database/roles',
        label: 'Roles',
        title: 'Database Roles & RBAC Grants',
        subtitle:
          'Inspect PostgreSQL pg_roles privileges alongside VouchFlow SUPER_ADMIN, OWNER, and STAFF bindings.',
        keywords: ['roles', 'permissions', 'grants', 'rbac', 'pg_roles'],
        badge: 'P2',
      },
      {
        path: '/admin/database/schemas',
        label: 'Databases & Schemas',
        title: 'Databases, Storage & Migrations',
        subtitle:
          'Inspect neondb disk footprint, index ratios, and _prisma_migrations history.',
        keywords: ['databases', 'schemas', 'migrations', 'storage', 'neondb'],
        badge: 'P2',
      },
      {
        path: '/admin/database/masking',
        label: 'Data Masking',
        title: 'Column-Level PII Data Masking',
        subtitle:
          'Enforce automatic redaction rules for emails, phone numbers, password hashes, and API keys.',
        keywords: ['masking', 'pii', 'redaction', 'gdpr', 'privacy'],
        badge: 'P2',
      },
    ],
  },
  {
    id: 'redis',
    label: 'Redis & Queues',
    defaultPath: '/admin/redis/queues',
    items: [
      {
        path: '/admin/redis/overview',
        label: 'Overview & Config',
        title: 'Redis Cloud Instance & Configuration',
        subtitle:
          'Dataset memory gauges, ops/sec throughput, p95 latency, and maxmemory-policy eviction controls.',
        keywords: ['redis', 'configuration', 'eviction', 'noeviction', 'memory', 'volatile-lru'],
        badge: 'P3',
      },
      {
        path: '/admin/redis/metrics',
        label: 'Metrics',
        title: 'Redis Time-Series Telemetry',
        subtitle:
          'Historical ops/sec, memory growth, p95 latency, and cache hit/miss ratios.',
        keywords: ['redis', 'metrics', 'throughput', 'latency', 'hit rate'],
        badge: 'P3',
      },
      {
        path: '/admin/redis/slowlog',
        label: 'Slowlog',
        title: 'Redis Slowlog Inspector',
        subtitle:
          'Inspect slow Redis commands (> threshold µs), client origins, and reset slowlog buffers.',
        keywords: ['slowlog', 'redis', 'latency', 'commands'],
        badge: 'P3',
      },
      {
        path: '/admin/redis/alerts',
        label: 'Alerts',
        title: 'Redis Thresholds & Alerts',
        subtitle:
          'Memory capacity warnings, eviction policy guardrails, and failed queue depth alerts.',
        keywords: ['alerts', 'thresholds', 'redis', 'guardrails'],
        badge: 'P3',
      },
      {
        path: '/admin/redis/browser',
        label: 'Data Browser & CLI',
        title: 'Redis Insight Key Browser & CLI',
        subtitle:
          'Prefix-filtered SCAN explorer (bull:*, rl:*, otp:*), TTL editor, and interactive redis-cli console.',
        keywords: ['browser', 'insight', 'keys', 'ttl', 'scan', 'redis-cli'],
        badge: 'P3',
      },
      {
        path: '/admin/redis/queues',
        label: 'BullMQ Workers',
        title: 'BullMQ Queues & Worker Controls',
        subtitle:
          'Monitor review-dispatch-queue depth and pause, resume, retry, or clean failed worker jobs.',
        keywords: ['bullmq', 'queues', 'workers', 'jobs', 'failed', 'waiting'],
      },
      {
        path: '/admin/redis/security',
        label: 'Access & ACL',
        title: 'Redis ACL & Client Connections',
        subtitle:
          'Inspect active Redis ACL users, connected clients, TLS status, and CIDR allowlist rules.',
        keywords: ['acl', 'security', 'clients', 'cidr', 'tls', 'redis'],
        badge: 'P3',
      },
    ],
  },
  {
    id: 'tenants',
    label: 'Tenants & Billing',
    defaultPath: '/admin/tenants/subscriptions',
    items: [
      {
        path: '/admin/tenants/subscriptions',
        label: 'Plans & Quotas',
        title: 'Tenant Subscriptions & Limit Overrides',
        subtitle:
          'Override subscription tiers and monthly dispatch quotas per business or across selected tenants.',
        keywords: ['tenants', 'subscriptions', 'plans', 'limits', 'quota', 'billing'],
      },
      {
        path: '/admin/tenants/access',
        label: 'Suspension & Forensics',
        title: 'Tenant Access & Owner Login Forensics',
        subtitle:
          'Toggle read-only suspension mode, inspect owner login IPs, and force session logouts.',
        keywords: ['suspend', 'owners', 'forensics', 'impersonate', 'tenant'],
      },
    ],
  },
  {
    id: 'messaging',
    label: 'Messaging & Providers',
    defaultPath: '/admin/messaging/dispatches',
    items: [
      {
        path: '/admin/messaging/dispatches',
        label: 'Dispatch Stream & DLQ',
        title: 'Outbound Dispatches & Dead-Letter Replay',
        subtitle:
          'Inspect SMS/Email delivery logs, replay dead-letter jobs, and preview message templates.',
        keywords: ['dispatches', 'dlq', 'dead-letter', 'replay', 'sms', 'email', 'templates'],
      },
      {
        path: '/admin/messaging/providers',
        label: 'Providers & Kill-Switches',
        title: 'Provider Health & Emergency Channel Controls',
        subtitle:
          'Verify Twilio, Resend, Postgres, and Redis health or engage emergency SMS/Email pauses.',
        keywords: ['providers', 'twilio', 'resend', 'pause', 'health', 'emergency'],
      },
    ],
  },
  {
    id: 'security',
    label: 'Security & Firewall',
    defaultPath: '/admin/security/firewall',
    items: [
      {
        path: '/admin/security/firewall',
        label: 'Geo & IP Firewall',
        title: 'Geo & IP Access Blocklist',
        subtitle:
          'Enforce country (ISO-2), city, and IP address blocks across all VouchFlow endpoints.',
        keywords: ['firewall', 'geo', 'ip', 'blocklist', 'country', 'city'],
      },
      {
        path: '/admin/security/sessions',
        label: 'Auth, OTP & Sessions',
        title: 'Sign-In, OTP & Session Timeline',
        subtitle:
          'Audit OTP verification codes, attempt counters, login geolocation, and JWT token versions.',
        keywords: ['auth', 'otp', 'sessions', 'tokens', 'login', 'jwt'],
      },
      {
        path: '/admin/security/audit',
        label: 'Audit Logs',
        title: 'PII-Scrubbed Security & Audit Logs',
        subtitle:
          'Immutable audit trail of authentication events, key rotations, and Super-Admin mutations.',
        keywords: ['audit', 'logs', 'compliance', 'events', 'pii'],
      },
    ],
  },
  {
    id: 'system',
    label: 'System & Ops CLI',
    defaultPath: '/admin/system/cli',
    items: [
      {
        path: '/admin/system/cli',
        label: 'Ops Terminal (CLI)',
        title: 'VF-OPS Interactive Command Line',
        subtitle:
          'Execute audited operational commands across tenants, queues, database tables, and flags.',
        keywords: ['cli', 'terminal', 'command', 'console', 'ops'],
      },
      {
        path: '/admin/system/errors',
        label: 'Runtime Errors',
        title: 'System & Runtime 5xx Error Stream',
        subtitle:
          'Grouped unhandled runtime exceptions and worker failures with request correlation IDs.',
        keywords: ['errors', '5xx', 'exceptions', 'traces', 'logs'],
      },
      {
        path: '/admin/system/flags',
        label: 'Flags & Telemetry',
        title: 'Feature Flags, Maintenance & Telemetry',
        subtitle:
          'Toggle global signups/channels, broadcast maintenance banners, and check observability sinks.',
        keywords: ['flags', 'maintenance', 'banner', 'sentry', 'posthog', 'otel'],
      },
    ],
  },
];

export const ALL_ADMIN_LEAVES: AdminNavLeaf[] = ADMIN_NAV_GROUPS.flatMap((g) => g.items);

export function resolveAdminRoute(rawPath: string): {
  group: AdminNavGroup;
  leaf: AdminNavLeaf;
} {
  const normalized = rawPath.replace(/\/+$/, '');
  for (const group of ADMIN_NAV_GROUPS) {
    const found = group.items.find((item) => item.path === normalized);
    if (found) return { group, leaf: found };
  }
  return { group: ADMIN_NAV_GROUPS[0], leaf: ADMIN_NAV_GROUPS[0].items[0] };
}
