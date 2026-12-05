import { Play } from 'lucide-react';
import { ApiExecutionResult } from '@vouchflow/core-domain';
import { Card, PrimaryPillButton, StatusBadge } from '@vouchflow/core-ui';

export interface TryRunnerCardProps {
  isExecuting: boolean;
  result: ApiExecutionResult | null;
  error: string | null;
  onExecute: () => void;
}

export function TryRunnerCard({
  isExecuting,
  result,
  error,
  onExecute,
}: TryRunnerCardProps) {
  return (
    <Card>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 600 }}>
            Live API Sandbox
          </h3>
          <p
            style={{
              margin: '2px 0 0',
              fontSize: '12px',
              color: 'var(--vf-text-muted-surface)',
            }}
          >
            Send this request directly against your configured backend URL
          </p>
        </div>

        <PrimaryPillButton
          type="button"
          onClick={onExecute}
          disabled={isExecuting}
        >
          <Play size={14} />
          {isExecuting ? 'Sending...' : 'Send Request'}
        </PrimaryPillButton>
      </div>

      {error ? (
        <div
          role="alert"
          style={{
            marginTop: '14px',
            padding: '12px 14px',
            borderRadius: '14px',
            background: 'var(--vf-err-bg)',
            border: '1px solid var(--vf-err-border)',
            color: 'var(--vf-err-text)',
            fontSize: '13px',
          }}
        >
          {error}
        </div>
      ) : null}

      {result ? (
        <div style={{ marginTop: '16px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              marginBottom: '10px',
              flexWrap: 'wrap',
            }}
          >
            <StatusBadge
              tone={
                result.statusCode >= 200 && result.statusCode < 300
                  ? 'ok'
                  : result.statusCode >= 400 && result.statusCode < 500
                    ? 'warn'
                    : 'err'
              }
            >
              HTTP {result.statusCode} {result.statusText}
            </StatusBadge>
            <span style={{ fontSize: '12px', color: 'var(--vf-text-muted-surface)' }}>
              {result.durationMs} ms · {result.resolvedUrl}
            </span>
          </div>

          <pre
            style={{
              margin: 0,
              padding: '16px',
              borderRadius: '16px',
              background: 'var(--vf-surface-subtle)',
              border: '1px solid var(--vf-border)',
              fontSize: '12px',
              lineHeight: 1.55,
              overflowX: 'auto',
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              color: 'var(--vf-text)',
            }}
          >
            <code>{result.responseBody}</code>
          </pre>
        </div>
      ) : null}
    </Card>
  );
}
