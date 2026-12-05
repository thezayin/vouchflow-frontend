import React, { useState } from 'react';
import { Eye, Send } from 'lucide-react';
import {
  DeliveryChannel,
  ManualDispatchInput,
  SandboxTestInput,
  SandboxTestResult,
} from '@vouchflow/core-domain';
import {
  Card,
  OutlinePillButton,
  PrimaryPillButton,
  StatusBadge,
} from '@vouchflow/core-ui';

export interface DispatchSandboxTabProps {
  businessId: string;
  defaultChannel: DeliveryChannel;
  isSubmitting: boolean;
  sandboxResult: SandboxTestResult | null;
  onDispatchLive: (payload: ManualDispatchInput) => Promise<void>;
  onRunSandbox: (payload: SandboxTestInput) => Promise<void>;
}

export function DispatchSandboxTab({
  businessId,
  defaultChannel,
  isSubmitting,
  sandboxResult,
  onDispatchLive,
  onRunSandbox,
}: DispatchSandboxTabProps) {
  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [channel, setChannel] = useState<DeliveryChannel>(defaultChannel);
  const [delayMinutes, setDelayMinutes] = useState(0);

  const handleProductionDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    await onDispatchLive({
      businessId,
      customerName: customerName.trim() || undefined,
      email: email.trim() || undefined,
      phoneNumber: phoneNumber.trim() || undefined,
      channelOverride: channel,
      delayMinutes: delayMinutes > 0 ? delayMinutes : undefined,
    });
    setCustomerName('');
    setEmail('');
    setPhoneNumber('');
  };

  const handleSandboxPreview = async (sendLive: boolean) => {
    await onRunSandbox({
      customerName: customerName.trim() || 'Samira Khan',
      email: email.trim() || undefined,
      phoneNumber: phoneNumber.trim() || undefined,
      channel,
      sendLive,
    });
  };

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
        gap: '20px',
      }}
    >
      <Card>
        <h2 style={{ margin: '0 0 4px', fontSize: '18px', fontWeight: 600 }}>
          Manual Review Dispatch
        </h2>
        <p
          style={{
            margin: '0 0 18px',
            fontSize: '13px',
            color: 'var(--vf-text-muted-surface)',
          }}
        >
          Queue a real customer review request subject to cooldown and opt-out rules.
        </p>

        <form
          onSubmit={handleProductionDispatch}
          style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
        >
          <label className="vf-auth-label">
            <span>Customer name</span>
            <input
              type="text"
              className="vf-auth-input"
              placeholder="Samira Khan"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
            />
          </label>

          <label className="vf-auth-label">
            <span>Customer email</span>
            <input
              type="email"
              className="vf-auth-input"
              placeholder="samira@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label className="vf-auth-label">
            <span>Customer phone (E.164)</span>
            <input
              type="tel"
              className="vf-auth-input"
              placeholder="+447700900123"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
            />
          </label>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '12px',
            }}
          >
            <label className="vf-auth-label">
              <span>Channel</span>
              <select
                className="vf-auth-input"
                value={channel}
                onChange={(e) => setChannel(e.target.value as DeliveryChannel)}
              >
                <option value="EMAIL">EMAIL</option>
                <option value="SMS">SMS</option>
                <option value="BOTH">BOTH</option>
              </select>
            </label>

            <label className="vf-auth-label">
              <span>Delay (minutes)</span>
              <input
                type="number"
                min={0}
                max={10080}
                className="vf-auth-input"
                value={delayMinutes}
                onChange={(e) => setDelayMinutes(Number(e.target.value) || 0)}
              />
            </label>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '10px',
              marginTop: '6px',
            }}
          >
            <PrimaryPillButton type="submit" disabled={isSubmitting}>
              <Send size={14} />
              {isSubmitting ? 'Dispatching...' : 'Send Review Request'}
            </PrimaryPillButton>

            <OutlinePillButton
              type="button"
              disabled={isSubmitting}
              onClick={() => handleSandboxPreview(false)}
            >
              <Eye size={14} />
              Preview Template
            </OutlinePillButton>
          </div>
        </form>
      </Card>

      <Card>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '12px',
          }}
        >
          <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 600 }}>
            Sandbox Message Preview
          </h2>
          <StatusBadge tone="neutral">5 live tests / day</StatusBadge>
        </div>

        <p
          style={{
            margin: '0 0 16px',
            fontSize: '13px',
            color: 'var(--vf-text-muted-surface)',
          }}
        >
          Verify how your template renders with customer placeholders before sending live traffic.
        </p>

        <div
          style={{
            padding: '16px',
            borderRadius: '14px',
            background: 'var(--vf-surface-subtle)',
            border: '1px solid var(--vf-border-strong)',
            fontSize: '13px',
            lineHeight: 1.55,
            minHeight: '110px',
            whiteSpace: 'pre-wrap',
          }}
        >
          {sandboxResult
            ? sandboxResult.renderedMessage
            : 'Click "Preview Template" to render your live review message with your configured review URL.'}
        </div>

        <div style={{ marginTop: '14px' }}>
          <OutlinePillButton
            type="button"
            disabled={isSubmitting || (!email.trim() && !phoneNumber.trim())}
            onClick={() => handleSandboxPreview(true)}
          >
            <Send size={14} />
            Send Live Sandbox Test
          </OutlinePillButton>
        </div>
      </Card>
    </div>
  );
}
