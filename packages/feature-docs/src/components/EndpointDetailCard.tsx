import React from 'react';
import { ApiEndpointDoc } from '@vouchflow/core-domain';
import { Card, StatusBadge } from '@vouchflow/core-ui';
import { MethodBadge } from './MethodBadge';

export interface EndpointDetailCardProps {
  endpoint: ApiEndpointDoc;
  baseUrl: string;
  authSecret: string;
  pathParams: Record<string, string>;
  queryParams: Record<string, string>;
  headerParams: Record<string, string>;
  requestBody: string;
  onBaseUrlChange: (value: string) => void;
  onAuthSecretChange: (value: string) => void;
  onPathParamChange: (name: string, value: string) => void;
  onQueryParamChange: (name: string, value: string) => void;
  onHeaderParamChange: (name: string, value: string) => void;
  onRequestBodyChange: (value: string) => void;
}

const INPUT_STYLE: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: '12px',
  border: '1px solid var(--vf-border-strong)',
  background: 'var(--vf-surface-subtle)',
  color: 'var(--vf-text)',
  fontSize: '13px',
};

export function EndpointDetailCard(props: EndpointDetailCardProps) {
  const { endpoint } = props;

  return (
    <Card>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
          marginBottom: '10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <MethodBadge method={endpoint.method} />
          <code
            style={{
              fontSize: '14px',
              fontWeight: 600,
              color: 'var(--vf-text)',
            }}
          >
            {endpoint.path}
          </code>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <StatusBadge tone="neutral">{endpoint.tag}</StatusBadge>
          <StatusBadge tone={endpoint.authType === 'None' ? 'ok' : 'warn'}>
            Auth: {endpoint.authType}
          </StatusBadge>
        </div>
      </div>

      <h2 style={{ margin: '0 0 4px', fontSize: '16px', fontWeight: 600 }}>
        {endpoint.summary}
      </h2>
      {endpoint.description ? (
        <p
          style={{
            margin: '0 0 18px',
            fontSize: '13px',
            color: 'var(--vf-text-secondary)',
          }}
        >
          {endpoint.description}
        </p>
      ) : null}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '12px',
          marginBottom: '16px',
        }}
      >
        <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span style={{ fontSize: '12px', color: 'var(--vf-text-muted-surface)' }}>
            Base URL
          </span>
          <input
            type="url"
            value={props.baseUrl}
            onChange={(e) => props.onBaseUrlChange(e.target.value)}
            style={INPUT_STYLE}
          />
        </label>

        {endpoint.authType !== 'None' ? (
          <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span style={{ fontSize: '12px', color: 'var(--vf-text-muted-surface)' }}>
              {endpoint.authType} credential (optional)
            </span>
            <input
              type="text"
              value={props.authSecret}
              onChange={(e) => props.onAuthSecretChange(e.target.value)}
              placeholder={`Paste ${endpoint.authType} value`}
              style={INPUT_STYLE}
            />
          </label>
        ) : null}
      </div>

      {endpoint.params.length > 0 ? (
        <div style={{ marginBottom: '16px' }}>
          <div
            style={{
              fontSize: '12px',
              fontWeight: 600,
              color: 'var(--vf-text-secondary)',
              marginBottom: '8px',
            }}
          >
            Parameters
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '12px',
            }}
          >
            {endpoint.params.map((param) => {
              const currentValue =
                param.location === 'path'
                  ? props.pathParams[param.name] ?? ''
                  : param.location === 'query'
                    ? props.queryParams[param.name] ?? ''
                    : props.headerParams[param.name] ?? '';

              const handleChange = (val: string) => {
                if (param.location === 'path') props.onPathParamChange(param.name, val);
                else if (param.location === 'query') props.onQueryParamChange(param.name, val);
                else props.onHeaderParamChange(param.name, val);
              };

              return (
                <label
                  key={`${param.location}:${param.name}`}
                  style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}
                >
                  <span style={{ fontSize: '12px', color: 'var(--vf-text-muted-surface)' }}>
                    {param.name} ({param.location})
                    {param.required ? ' *' : ''}
                  </span>
                  <input
                    type="text"
                    value={currentValue}
                    onChange={(e) => handleChange(e.target.value)}
                    placeholder={param.description ?? param.name}
                    style={INPUT_STYLE}
                  />
                </label>
              );
            })}
          </div>
        </div>
      ) : null}

      {endpoint.method !== 'GET' ? (
        <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span style={{ fontSize: '12px', color: 'var(--vf-text-muted-surface)' }}>
            JSON Request Body
          </span>
          <textarea
            rows={8}
            value={props.requestBody}
            onChange={(e) => props.onRequestBodyChange(e.target.value)}
            style={{
              ...INPUT_STYLE,
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              lineHeight: 1.5,
            }}
          />
        </label>
      ) : null}
    </Card>
  );
}
