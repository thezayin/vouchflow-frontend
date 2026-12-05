import { useEffect, useMemo, useState } from 'react';
import { Check, Code2, Copy, Play, X } from 'lucide-react';
import {
  OutlinePillButton,
  PrimaryPillButton,
  StatusBadge,
} from '@vouchflow/core-ui';

export type SnippetLanguage = 'curl' | 'nodejs' | 'python';
export type SnippetEndpointMode = 'dispatch' | 'webhook';

export interface LiveRunnerResponse {
  statusCode: number;
  ok: boolean;
  durationMs: number;
  body: string;
}

export interface IntegrationSnippetsModalProps {
  isOpen: boolean;
  businessId: string;
  apiKeyHint: string;
  webhookSecretHint: string;
  unmaskedApiKey?: string;
  unmaskedWebhookSecret?: string;
  onClose: () => void;
}

export function buildIntegrationSnippet(params: {
  businessId: string;
  language: SnippetLanguage;
  mode: SnippetEndpointMode;
  baseUrl?: string;
  customerName?: string;
  email?: string;
  phoneNumber?: string;
}): string {
  const baseUrl = (params.baseUrl || 'http://localhost:3000').replace(/\/+$/, '');
  const isWebhook = params.mode === 'webhook';
  const url = isWebhook
    ? `${baseUrl}/api/webhooks/${params.businessId}`
    : `${baseUrl}/api/reviews/dispatch`;

  const customerName = params.customerName?.trim() || 'Samira Khan';
  const phoneNumber = params.phoneNumber?.trim() || '+447700900123';
  const email = params.email?.trim() || 'samira@example.com';

  const payload = isWebhook
    ? {
        customerName,
        phoneNumber,
        email,
      }
    : {
        businessId: params.businessId,
        customerName,
        phoneNumber,
        email,
        channelOverride: 'SMS',
      };

  const jsonBody = JSON.stringify(payload, null, 2);

  if (params.language === 'curl') {
    const authHeader = isWebhook
      ? 'x-webhook-secret: YOUR_VF_WHSEC_SECRET'
      : 'x-api-key: YOUR_VF_LIVE_API_KEY';

    return [
      `curl -X POST "${url}" \\`,
      `  -H "Content-Type: application/json" \\`,
      `  -H "${authHeader}" \\`,
      `  -d '${jsonBody}'`,
    ].join('\n');
  }

  if (params.language === 'nodejs') {
    const headerLine = isWebhook
      ? `    'x-webhook-secret': process.env.VOUCHFLOW_WEBHOOK_SECRET,`
      : `    'x-api-key': process.env.VOUCHFLOW_API_KEY,`;

    return [
      `const response = await fetch('${url}', {`,
      `  method: 'POST',`,
      `  headers: {`,
      `    'Content-Type': 'application/json',`,
      headerLine,
      `  },`,
      `  body: JSON.stringify(${jsonBody}),`,
      `});`,
      ``,
      `const data = await response.json();`,
      `console.log(response.status, data);`,
    ].join('\n');
  }

  const pyHeaderLine = isWebhook
    ? `        "x-webhook-secret": "YOUR_VF_WHSEC_SECRET",`
    : `        "x-api-key": "YOUR_VF_LIVE_API_KEY",`;

  return [
    `import requests`,
    ``,
    `response = requests.post(`,
    `    "${url}",`,
    `    headers={`,
    `        "Content-Type": "application/json",`,
    pyHeaderLine,
    `    },`,
    `    json=${jsonBody},`,
    `    timeout=10,`,
    `)`,
    `print(response.status_code, response.json())`,
  ].join('\n');
}

export function IntegrationSnippetsModal({
  isOpen,
  businessId,
  apiKeyHint,
  webhookSecretHint,
  unmaskedApiKey,
  unmaskedWebhookSecret,
  onClose,
}: IntegrationSnippetsModalProps) {
  const [language, setLanguage] = useState<SnippetLanguage>('curl');
  const [mode, setMode] = useState<SnippetEndpointMode>('dispatch');
  const [copied, setCopied] = useState(false);

  const [apiKeyInput, setApiKeyInput] = useState(unmaskedApiKey ?? '');
  const [webhookSecretInput, setWebhookSecretInput] = useState(
    unmaskedWebhookSecret ?? ''
  );
  const [customerName, setCustomerName] = useState('Samira Khan');
  const [email, setEmail] = useState('samira@example.com');
  const [phoneNumber, setPhoneNumber] = useState('+447700900123');
  const [isRunning, setIsRunning] = useState(false);
  const [liveResult, setLiveResult] = useState<LiveRunnerResponse | null>(null);

  useEffect(() => {
    if (unmaskedApiKey) {
      setApiKeyInput(unmaskedApiKey);
    }
  }, [unmaskedApiKey]);

  useEffect(() => {
    if (unmaskedWebhookSecret) {
      setWebhookSecretInput(unmaskedWebhookSecret);
    }
  }, [unmaskedWebhookSecret]);

  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'http://localhost:3000';

  const snippet = useMemo(
    () =>
      buildIntegrationSnippet({
        businessId,
        language,
        mode,
        baseUrl: origin,
        customerName,
        email,
        phoneNumber,
      }),
    [businessId, language, mode, origin, customerName, email, phoneNumber]
  );

  if (!isOpen) return null;

  const activeSecret =
    mode === 'dispatch' ? apiKeyInput.trim() : webhookSecretInput.trim();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  const handleRunLiveRequest = async () => {
    if (!activeSecret) return;
    setIsRunning(true);
    setLiveResult(null);

    const isWebhook = mode === 'webhook';
    const endpointPath = isWebhook
      ? `/api/webhooks/${encodeURIComponent(businessId)}`
      : '/api/reviews/dispatch';

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(isWebhook
        ? { 'x-webhook-secret': activeSecret }
        : { 'x-api-key': activeSecret }),
    };

    const payload = isWebhook
      ? {
          ...(customerName.trim() ? { customerName: customerName.trim() } : {}),
          ...(phoneNumber.trim() ? { phoneNumber: phoneNumber.trim() } : {}),
          ...(email.trim() ? { email: email.trim() } : {}),
        }
      : {
          businessId,
          ...(customerName.trim() ? { customerName: customerName.trim() } : {}),
          ...(phoneNumber.trim() ? { phoneNumber: phoneNumber.trim() } : {}),
          ...(email.trim() ? { email: email.trim() } : {}),
        };

    const startedAt = performance.now();
    try {
      const response = await fetch(endpointPath, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
      const durationMs = Math.max(1, Math.round(performance.now() - startedAt));
      const rawText = await response.text();
      let formatted = rawText;
      try {
        formatted = JSON.stringify(JSON.parse(rawText), null, 2);
      } catch {
        // Keep plain text response
      }
      setLiveResult({
        statusCode: response.status,
        ok: response.ok,
        durationMs,
        body: formatted || '(empty response body)',
      });
    } catch (err) {
      const durationMs = Math.max(1, Math.round(performance.now() - startedAt));
      setLiveResult({
        statusCode: 0,
        ok: false,
        durationMs,
        body:
          err instanceof Error
            ? err.message
            : 'Network error executing test dispatch',
      });
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="vf-snippet-modal-title"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        background: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(4px)',
        display: 'grid',
        placeItems: 'center',
        padding: '16px',
        overflowY: 'auto',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '720px',
          maxHeight: '90vh',
          overflowY: 'auto',
          borderRadius: '20px',
          background: 'var(--vf-surface)',
          border: '1px solid var(--vf-border-strong)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.25)',
          padding: '22px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Code2 size={18} />
              <h3
                id="vf-snippet-modal-title"
                style={{ margin: 0, fontSize: '18px', fontWeight: 600 }}
              >
                Quick API Integration Snippets &amp; Live Runner
              </h3>
            </div>
            <p
              style={{
                margin: '4px 0 0',
                fontSize: '13px',
                color: 'var(--vf-text-muted-surface)',
              }}
            >
              Pre-populated with Business ID <code>{businessId}</code>.
            </p>
          </div>

          <button
            type="button"
            aria-label="Close snippet modal"
            onClick={onClose}
            className="vf-btn-outline"
            style={{ padding: '6px 10px' }}
          >
            <X size={15} />
          </button>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              type="button"
              onClick={() => {
                setMode('dispatch');
                setLiveResult(null);
              }}
              className={mode === 'dispatch' ? 'vf-btn-primary' : 'vf-btn-outline'}
              style={{ fontSize: '12px', padding: '6px 12px' }}
            >
              API Key Dispatch
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('webhook');
                setLiveResult(null);
              }}
              className={mode === 'webhook' ? 'vf-btn-primary' : 'vf-btn-outline'}
              style={{ fontSize: '12px', padding: '6px 12px' }}
            >
              POS / CRM Webhook
            </button>
          </div>

          <div style={{ display: 'flex', gap: '6px' }}>
            {(
              [
                { id: 'curl', label: 'cURL' },
                { id: 'nodejs', label: 'Node.js' },
                { id: 'python', label: 'Python' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setLanguage(tab.id)}
                className={
                  language === tab.id ? 'vf-btn-primary' : 'vf-btn-outline'
                }
                style={{ fontSize: '12px', padding: '6px 12px' }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            fontSize: '12px',
            color: 'var(--vf-text-secondary)',
          }}
        >
          <span>
            Active credential:{' '}
            <code>{mode === 'dispatch' ? apiKeyHint : webhookSecretHint}</code>
          </span>
          <StatusBadge tone="neutral">
            {mode === 'dispatch'
              ? 'POST /api/reviews/dispatch'
              : `POST /api/webhooks/${businessId}`}
          </StatusBadge>
        </div>

        <pre
          style={{
            margin: 0,
            padding: '14px 16px',
            borderRadius: '14px',
            background: 'var(--vf-surface-subtle)',
            border: '1px solid var(--vf-border-strong)',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            fontSize: '12px',
            lineHeight: 1.55,
            overflowX: 'auto',
            whiteSpace: 'pre',
          }}
        >
          {snippet}
        </pre>

        <div
          style={{
            padding: '14px 16px',
            borderRadius: '14px',
            border: '1px solid var(--vf-border-strong)',
            background: 'var(--vf-surface-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            <strong style={{ fontSize: '13px' }}>Live Endpoint Runner</strong>
            <span
              style={{
                fontSize: '12px',
                color: 'var(--vf-text-muted-surface)',
              }}
            >
              Sends a live POST request using your credential
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '10px',
            }}
          >
            <label className="vf-auth-label">
              <span>
                {mode === 'dispatch' ? 'x-api-key' : 'x-webhook-secret'}
              </span>
              <input
                type="password"
                className="vf-auth-input"
                placeholder={
                  mode === 'dispatch'
                    ? 'vf_live_...'
                    : 'vf_whsec_...'
                }
                value={mode === 'dispatch' ? apiKeyInput : webhookSecretInput}
                onChange={(e) =>
                  mode === 'dispatch'
                    ? setApiKeyInput(e.target.value)
                    : setWebhookSecretInput(e.target.value)
                }
              />
            </label>

            <label className="vf-auth-label">
              <span>Customer name</span>
              <input
                type="text"
                className="vf-auth-input"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </label>

            <label className="vf-auth-label">
              <span>Email</span>
              <input
                type="email"
                className="vf-auth-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>

            <label className="vf-auth-label">
              <span>Phone (E.164)</span>
              <input
                type="tel"
                className="vf-auth-input"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
              />
            </label>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <OutlinePillButton type="button" onClick={() => void handleCopy()}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Copied Snippet' : 'Copy Snippet'}
            </OutlinePillButton>

            <PrimaryPillButton
              type="button"
              disabled={!activeSecret || isRunning}
              onClick={() => void handleRunLiveRequest()}
            >
              <Play size={14} />
              {isRunning ? 'Executing...' : 'Send Live Request'}
            </PrimaryPillButton>
          </div>

          {liveResult ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                paddingTop: '8px',
                borderTop: '1px solid var(--vf-border)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <StatusBadge tone={liveResult.ok ? 'ok' : 'err'}>
                  HTTP {liveResult.statusCode || 'ERR'}
                </StatusBadge>
                <span
                  style={{
                    fontSize: '12px',
                    color: 'var(--vf-text-muted-surface)',
                  }}
                >
                  {liveResult.durationMs} ms
                </span>
              </div>

              <pre
                style={{
                  margin: 0,
                  padding: '10px 12px',
                  borderRadius: '10px',
                  background: 'var(--vf-surface)',
                  border: '1px solid var(--vf-border)',
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                  fontSize: '11px',
                  overflowX: 'auto',
                  whiteSpace: 'pre-wrap',
                }}
              >
                {liveResult.body}
              </pre>
            </div>
          ) : null}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <OutlinePillButton type="button" onClick={onClose}>
            Close
          </OutlinePillButton>
        </div>
      </div>
    </div>
  );
}
