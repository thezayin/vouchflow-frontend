import { Check, Copy } from 'lucide-react';
import { SnippetLanguage } from '@vouchflow/core-domain';
import { Card, OutlinePillButton } from '@vouchflow/core-ui';

export interface SnippetViewerCardProps {
  language: SnippetLanguage;
  snippet: string;
  copied: boolean;
  onSwitchLanguage: (language: SnippetLanguage) => void;
  onCopy: () => void;
}

export function SnippetViewerCard({
  language,
  snippet,
  copied,
  onSwitchLanguage,
  onCopy,
}: SnippetViewerCardProps) {
  return (
    <Card>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
          marginBottom: '12px',
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 600 }}>
            Request Snippet
          </h3>
          <p
            style={{
              margin: '2px 0 0',
              fontSize: '12px',
              color: 'var(--vf-text-muted-surface)',
            }}
          >
            Updates live as you edit parameters or payload
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <OutlinePillButton
            type="button"
            onClick={() => onSwitchLanguage('curl')}
            aria-pressed={language === 'curl'}
            style={
              language === 'curl'
                ? { background: 'var(--vf-action)', color: '#FFFFFF', borderColor: 'var(--vf-action)' }
                : undefined
            }
          >
            cURL
          </OutlinePillButton>
          <OutlinePillButton
            type="button"
            onClick={() => onSwitchLanguage('fetch')}
            aria-pressed={language === 'fetch'}
            style={
              language === 'fetch'
                ? { background: 'var(--vf-action)', color: '#FFFFFF', borderColor: 'var(--vf-action)' }
                : undefined
            }
          >
            JavaScript fetch
          </OutlinePillButton>
          <OutlinePillButton type="button" onClick={onCopy}>
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? 'Copied' : 'Copy'}
          </OutlinePillButton>
        </div>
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
        <code>{snippet}</code>
      </pre>
    </Card>
  );
}
