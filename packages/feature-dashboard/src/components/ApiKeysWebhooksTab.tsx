import React, { useState } from 'react';
import { Check, Code2, Copy, KeyRound, Radio } from 'lucide-react';
import {
  BusinessSettings,
  OutboundWebhookEvent,
  OutboundWebhookTestResult,
  RotatedCredentials,
} from '@vouchflow/core-domain';
import {
  Card,
  OutlinePillButton,
  PrimaryPillButton,
  StatusBadge,
} from '@vouchflow/core-ui';
import { IntegrationSnippetsModal } from './IntegrationSnippetsModal';

export interface ApiKeysWebhooksTabProps {
  settings: BusinessSettings;
  rotatedCredentials: RotatedCredentials | null;
  webhookTestResult: OutboundWebhookTestResult | null;
  isSubmitting: boolean;
  onRotateKeys: (target: 'apiKey' | 'webhookSecret' | 'both') => Promise<void>;
  onSaveWebhook: (
    url: string | null,
    events: OutboundWebhookEvent[]
  ) => Promise<void>;
  onTestWebhook: (event: OutboundWebhookEvent) => Promise<void>;
}

const ALL_EVENTS: OutboundWebhookEvent[] = [
  'review.sent',
  'review.failed',
  'review.dead_letter',
  'customer.opted_out',
];

export function ApiKeysWebhooksTab({
  settings,
  rotatedCredentials,
  webhookTestResult,
  isSubmitting,
  onRotateKeys,
  onSaveWebhook,
  onTestWebhook,
}: ApiKeysWebhooksTabProps) {
  const [webhookUrl, setWebhookUrl] = useState(
    settings.outboundWebhookUrl ?? ''
  );
  const [selectedEvents, setSelectedEvents] = useState<OutboundWebhookEvent[]>(
    settings.outboundWebhookEvents?.length
      ? settings.outboundWebhookEvents
      : ['review.sent']
  );
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isSnippetModalOpen, setIsSnippetModalOpen] = useState(false);

  const copySecret = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const toggleEvent = (event: OutboundWebhookEvent) => {
    setSelectedEvents((prev) =>
      prev.includes(event)
        ? prev.length > 1
          ? prev.filter((item) => item !== event)
          : prev
        : [...prev, event]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveWebhook(webhookUrl.trim() || null, selectedEvents);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <Card>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '12px',
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 600 }}>
              API Credentials &amp; Inbound Webhook Secret
            </h2>
            <p
              style={{
                margin: '4px 0 0',
                fontSize: '13px',
                color: 'var(--vf-text-muted-surface)',
              }}
            >
              Business ID: <code>{settings.id}</code>
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <OutlinePillButton
              type="button"
              onClick={() => setIsSnippetModalOpen(true)}
            >
              <Code2 size={13} />
              Code Snippets
            </OutlinePillButton>
            <OutlinePillButton
              type="button"
              onClick={() => copySecret('businessId', settings.id)}
            >
              {copiedField === 'businessId' ? <Check size={13} /> : <Copy size={13} />}
              {copiedField === 'businessId' ? 'Copied ID' : 'Copy Business ID'}
            </OutlinePillButton>
          </div>
        </div>

        {rotatedCredentials ? (
          <div
            style={{
              padding: '14px',
              borderRadius: '14px',
              background: 'var(--vf-ok-bg)',
              border: '1px solid var(--vf-ok-border)',
              color: 'var(--vf-ok-text)',
              fontSize: '13px',
              marginBottom: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <strong>{rotatedCredentials.message}</strong>
            {rotatedCredentials.apiKey ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <code>{rotatedCredentials.apiKey}</code>
                <OutlinePillButton
                  type="button"
                  onClick={() =>
                    copySecret('apiKey', rotatedCredentials.apiKey!)
                  }
                >
                  {copiedField === 'apiKey' ? 'Copied' : 'Copy API Key'}
                </OutlinePillButton>
              </div>
            ) : null}
            {rotatedCredentials.webhookSecret ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <code>{rotatedCredentials.webhookSecret}</code>
                <OutlinePillButton
                  type="button"
                  onClick={() =>
                    copySecret(
                      'webhookSecret',
                      rotatedCredentials.webhookSecret!
                    )
                  }
                >
                  {copiedField === 'webhookSecret'
                    ? 'Copied'
                    : 'Copy Webhook Secret'}
                </OutlinePillButton>
              </div>
            ) : null}
          </div>
        ) : null}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '16px',
          }}
        >
          <div
            style={{
              padding: '14px',
              borderRadius: '14px',
              border: '1px solid var(--vf-border-strong)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <div>
              <div style={{ fontSize: '12px', color: 'var(--vf-text-muted-surface)' }}>
                x-api-key
              </div>
              <code style={{ fontSize: '14px', fontWeight: 600 }}>
                {settings.apiKeyMasked}
              </code>
            </div>
            <OutlinePillButton
              type="button"
              disabled={isSubmitting}
              onClick={() => onRotateKeys('apiKey')}
            >
              <KeyRound size={13} />
              Rotate Key
            </OutlinePillButton>
          </div>

          <div
            style={{
              padding: '14px',
              borderRadius: '14px',
              border: '1px solid var(--vf-border-strong)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <div>
              <div style={{ fontSize: '12px', color: 'var(--vf-text-muted-surface)' }}>
                x-webhook-secret
              </div>
              <code style={{ fontSize: '14px', fontWeight: 600 }}>
                {settings.webhookSecretMasked}
              </code>
            </div>
            <OutlinePillButton
              type="button"
              disabled={isSubmitting}
              onClick={() => onRotateKeys('webhookSecret')}
            >
              <KeyRound size={13} />
              Rotate Secret
            </OutlinePillButton>
          </div>
        </div>
      </Card>

      <Card>
        <h2 style={{ margin: '0 0 4px', fontSize: '18px', fontWeight: 600 }}>
          Outbound Event Webhooks
        </h2>
        <p
          style={{
            margin: '0 0 16px',
            fontSize: '13px',
            color: 'var(--vf-text-muted-surface)',
          }}
        >
          Receive HMAC-SHA256 signed delivery callbacks at your HTTPS endpoint.
        </p>

        <form
          onSubmit={handleSave}
          style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
        >
          <label className="vf-auth-label">
            <span>HTTPS Endpoint URL</span>
            <input
              type="url"
              className="vf-auth-input"
              placeholder="https://api.yourbusiness.com/webhooks/vouchflow"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
            />
          </label>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            {ALL_EVENTS.map((event) => {
              const active = selectedEvents.includes(event);
              return (
                <button
                  key={event}
                  type="button"
                  onClick={() => toggleEvent(event)}
                  className={active ? 'vf-btn-primary' : 'vf-btn-outline'}
                  style={{ fontSize: '12px', padding: '6px 12px' }}
                >
                  {event}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <PrimaryPillButton type="submit" disabled={isSubmitting}>
              Save Webhook Configuration
            </PrimaryPillButton>
            <OutlinePillButton
              type="button"
              disabled={isSubmitting || !webhookUrl.trim()}
              onClick={() => onTestWebhook(selectedEvents[0] ?? 'review.sent')}
            >
              <Radio size={14} />
              Send Verification Ping
            </OutlinePillButton>
          </div>

          {webhookTestResult ? (
            <div>
              <StatusBadge tone={webhookTestResult.delivered ? 'ok' : 'err'}>
                {webhookTestResult.delivered
                  ? `Delivered (HTTP ${webhookTestResult.statusCode ?? 200})`
                  : `Failed (HTTP ${webhookTestResult.statusCode ?? 'Network Error'})`}
              </StatusBadge>
            </div>
          ) : null}
        </form>
      </Card>

      <IntegrationSnippetsModal
        isOpen={isSnippetModalOpen}
        businessId={settings.id}
        apiKeyHint={rotatedCredentials?.apiKey || settings.apiKeyMasked}
        webhookSecretHint={
          rotatedCredentials?.webhookSecret || settings.webhookSecretMasked
        }
        unmaskedApiKey={rotatedCredentials?.apiKey}
        unmaskedWebhookSecret={rotatedCredentials?.webhookSecret}
        onClose={() => setIsSnippetModalOpen(false)}
      />
    </div>
  );
}
