export interface NavLinkItem {
  label: string;
  href: string;
}

export interface CapabilityItem {
  num: string;
  title: string;
  description: string;
  footerLeft: string;
  footerRight: string;
}

export type PipelineStageKey = 'ingest' | 'policy' | 'worker' | 'recovery';

export interface PipelineStageData {
  key: PipelineStageKey;
  tabLabel: string;
  badge: string;
  title: string;
  desc: string;
  bullets: string[];
  file: string;
  code: string;
}

export interface TierDefinition {
  code: 'INDIVIDUAL' | 'STARTER' | 'PRO' | 'AGENCY';
  label: string;
  badgeText: string;
  badgeClass: string;
  defaultQuota: number;
  fallbackPriceLabel: string;
  billing: 'permanent' | 'month';
  cooldownLabel: string;
  quotaBadgeClass: string;
  description: string;
}

export const NAV_LINKS: NavLinkItem[] = [
  { label: 'Capabilities', href: '#features' },
  { label: 'Pipeline', href: '#pipeline' },
  { label: 'Channels', href: '#channels' },
  { label: 'Pricing & Quotas', href: '#pricing' },
  { label: 'Observability', href: '#ops-stack' },
];

export const CAPABILITIES: CapabilityItem[] = [
  {
    num: '01',
    title: 'Cooldown & Permanent Quota Rules',
    description:
      'Paid tiers enforce configurable rolling cooldown windows between review requests, while the Free tier uses a permanent lifetime cap controlled centrally via plan policyuration with zero cooldown delay.',
    footerLeft: 'Paid: rolling cooldown',
    footerRight: 'Free: lifetime cap, no cooldown',
  },
  {
    num: '02',
    title: 'Channel Opt-Out Enforcement',
    description:
      'Independent SMS and email suppression flags are checked prior to queue insertion so opted-out recipients never receive unwanted review prompts.',
    footerLeft: 'Per-channel consent flags',
    footerRight: 'Audited state changes',
  },
  {
    num: '03',
    title: 'Dead-Letter Queue & Replay',
    description:
      'Transient carrier or SMTP errors retry with backoff; exhausted jobs move to a dead-letter queue where operators can inspect failure reasons and replay individually or in bulk.',
    footerLeft: 'Exponential backoff',
    footerRight: 'Single & bulk replay',
  },
  {
    num: '04',
    title: 'Signed Webhooks & API Keys',
    description:
      'Trigger dispatches from POS or CRM events using scoped API keys or webhook secrets, and subscribe to HMAC-signed outbound delivery events.',
    footerLeft: 'Key & secret rotation',
    footerRight: 'Outbound event callbacks',
  },
  {
    num: '05',
    title: 'OTP Auth & Session Hardening',
    description:
      'Supports one-time verification codes for signup, sign-in, and password resets, token-version invalidation on password reset, and account suspension controls.',
    footerLeft: '6-digit OTP flows',
    footerRight: 'Session revocation',
  },
  {
    num: '06',
    title: 'Exports, Funnels & Admin Oversight',
    description:
      'Track delivery conversion funnels, export CSV reports or full tenant archives, and manage tenants, audit logs, and quotas from the admin console.',
    footerLeft: 'CSV & JSON exports',
    footerRight: 'Multi-tenant oversight',
  },
];

export const PIPELINE_STAGES: PipelineStageData[] = [
  {
    key: 'ingest',
    tabLabel: '1. Event & Quota',
    badge: 'Stage 1 · Ingestion & Quota',
    title: 'Authenticated Event Ingestion & Plan Quota Enforcement',
    desc: 'Review requests enter via dashboard action, REST API, or webhook. Paid tiers verify remaining monthly quota while the Free tier checks its permanent lifetime quota governed via plan policy.',
    bullets: [
      'Validates business API key or webhook secret and target contact details',
      'Paid plans enforce monthly period quotas; Free plan checks permanent lifetime quota',
      'Assigns a trace request ID before policy evaluation runs',
    ],
    file: 'src/application/dispatch/ingestRequest.ts',
    code: `export async function ingestDispatchRequest(input: DispatchInput) {
  const planPolicy = await resolvePlanPolicy(input.businessId);
  // Free plan quota is controlled centrally via plan policy
  if (planPolicy.tier === "FREE") {
    return assertPermanentLifetimeQuota(input.businessId, planPolicy.freeLifetimeLimit);
  }
  return assertMonthlyQuota(input.businessId, planPolicy.monthlyLimit);
}`,
  },
  {
    key: 'policy',
    tabLabel: '2. Cooldown & Consent',
    badge: 'Stage 2 · Cooldown & Consent',
    title: 'Channel Opt-Out & Cooldown Window Guardrails',
    desc: 'Before queuing a message, VouchFlow checks customer opt-out flags per channel. Paid plans apply rolling cooldown windows, whereas the Free plan has no cooldown period.',
    bullets: [
      'Always suppresses channels where the customer has opted out',
      'Free plan (plan policy governed) skips rolling cooldown checks completely',
      'Paid plans skip dispatches that fall inside the configured cooldown window',
    ],
    file: 'src/domain/policies/evaluateDispatchPolicy.ts',
    code: `export function evaluateDispatchPolicy(ctx: PolicyContext): PolicyDecision {
  const allowedChannels = ctx.channels.filter((ch) =>
    ch === "SMS" ? !ctx.customer.smsOptedOut : !ctx.customer.emailOptedOut
  );
  if (allowedChannels.length === 0) {
    return { action: "SUPPRESSED", reason: "CHANNEL_OPTED_OUT" };
  }
  if (ctx.isFreePlan) {
    // Free plan has no cooldown period; only permanent lifetime cap applies
    return { action: "QUEUE", channels: allowedChannels, cooldownDays: null };
  }
  if (ctx.daysSinceLastInvite < ctx.cooldownDays) {
    return { action: "SKIPPED", reason: "COOLDOWN_ACTIVE" };
  }
  return { action: "QUEUE", channels: allowedChannels, cooldownDays: ctx.cooldownDays };
}`,
  },
  {
    key: 'worker',
    tabLabel: '3. Queue & Delivery',
    badge: 'Stage 3 · Queue & Delivery',
    title: 'Delayed Queue Scheduling & Provider Dispatch',
    desc: 'Approved dispatches are enqueued with optional send delays and delivered via SMS or email providers with structured attempt tracking and status transitions.',
    bullets: [
      'Supports immediate or delayed queue execution in minutes',
      'Records provider message IDs, latency, and error diagnostics',
      'Feeds delivery funnel and channel breakdown analytics',
    ],
    file: 'src/infrastructure/queue/reviewDispatchWorker.ts',
    code: `async function processReviewJob(jobId: string) {
  const job = await queueRepo.claim(jobId);
  const result = await providerGateway.send({
    channel: job.channel,
    recipient: job.recipient,
    renderedBody: renderTemplate(job.template, job.reviewUrl),
  });
  return result.ok
    ? queueRepo.markSent(job.id, result.providerMessageId)
    : queueRepo.recordFailure(job.id, result.error);
}`,
  },
  {
    key: 'recovery',
    tabLabel: '4. Replay & Webhooks',
    badge: 'Stage 4 · Replay & Webhooks',
    title: 'Dead-Letter Replay, Outbound Webhooks & Audit Logs',
    desc: 'Jobs exceeding retry limits land in the dead-letter queue for operator inspection and replay, while state transitions emit signed webhooks and audit entries.',
    bullets: [
      'Replay single or multiple dead-letter jobs back into the active queue',
      'Emit signed outbound webhook events on delivery or opt-out',
      'Keep PII-scrubbed audit records for security and compliance reviews',
    ],
    file: 'src/api/controllers/AdminQueueController.ts',
    code: `export async function replayDeadLetterJobs(ids: string[], actorId: string) {
  const replayed = await deadLetterService.requeue(ids);
  await auditLogService.record({
    eventType: "ADMIN_DEAD_LETTER_REPLAYED",
    actorId,
    count: replayed.length,
  });
  return { replayedCount: replayed.length };
}`,
  },
];

export const TIER_DEFINITIONS: TierDefinition[] = [
  {
    code: 'INDIVIDUAL',
    label: 'Individual (Free)',
    badgeText: 'plan policy',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    defaultQuota: 250,
    fallbackPriceLabel: '£0 / permanent',
    billing: 'permanent',
    cooldownLabel: 'No cooldown period',
    quotaBadgeClass: 'text-emerald-700 bg-emerald-50 border-emerald-200/80',
    description:
      'Permanent lifetime quota managed via plan policy with zero cooldown period between invites—ideal for testing and initial evaluation.',
  },
  {
    code: 'STARTER',
    label: 'Starter',
    badgeText: 'Popular',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    defaultQuota: 1500,
    fallbackPriceLabel: 'Stripe fetch required',
    billing: 'month',
    cooldownLabel: '30d rolling cooldown',
    quotaBadgeClass: 'text-slate-700 bg-slate-100 border-transparent',
    description:
      'Built for single-location businesses automating recurring customer review invites with rolling cooldown protection.',
  },
  {
    code: 'PRO',
    label: 'Pro',
    badgeText: 'Growth',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    defaultQuota: 7500,
    fallbackPriceLabel: 'Stripe fetch required',
    billing: 'month',
    cooldownLabel: '30d rolling cooldown',
    quotaBadgeClass: 'text-slate-700 bg-slate-100 border-transparent',
    description:
      'For growing teams running bulk dispatches, signed outbound webhooks, and detailed delivery funnel analytics.',
  },
  {
    code: 'AGENCY',
    label: 'Agency',
    badgeText: 'High Volume',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    defaultQuota: 25000,
    fallbackPriceLabel: 'Stripe fetch required',
    billing: 'month',
    cooldownLabel: '30d rolling cooldown',
    quotaBadgeClass: 'text-slate-700 bg-slate-100 border-transparent',
    description:
      'Tailored for multi-location operators and agencies managing high-volume review outreach and exports.',
  },
];
