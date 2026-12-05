import React from 'react';
import { FixedSidebarLayout } from '@vouchflow/core-ui';
import { DocsUseCases, useDocsStore } from '../mvi/useDocsStore';
import {
  DocsSidebarNav,
  DocsSidebarSearch,
} from '../components/DocsSidebarNav';
import { EndpointDetailCard } from '../components/EndpointDetailCard';
import { SnippetViewerCard } from '../components/SnippetViewerCard';
import { TryRunnerCard } from '../components/TryRunnerCard';

export interface DocsPageProps {
  useCases: DocsUseCases;
  headerActions?: React.ReactNode;
  sidebarFooter?: React.ReactNode;
}

export function DocsPage({
  useCases,
  headerActions,
  sidebarFooter,
}: DocsPageProps) {
  const { state, activeEndpoint, dispatch } = useDocsStore(useCases);

  return (
    <FixedSidebarLayout
      brandTitle="VouchFlow"
      brandSubtitle="Public API Reference"
      sidebarTopExtra={
        <DocsSidebarSearch
          searchQuery={state.searchQuery}
          onSearchChange={(query) =>
            dispatch({ type: 'CHANGE_SEARCH_QUERY', query })
          }
        />
      }
      navigation={
        <DocsSidebarNav
          endpoints={state.filteredEndpoints}
          selectedId={activeEndpoint?.id ?? ''}
          onSelectEndpoint={(endpointId) =>
            dispatch({ type: 'SELECT_ENDPOINT', endpointId })
          }
        />
      }
      sidebarFooter={sidebarFooter}
    >
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 600 }}>
            API Documentation
          </h1>
          <p
            style={{
              margin: '2px 0 0',
              fontSize: '12px',
              color: 'var(--vf-text-muted-canvas)',
            }}
          >
            Public reference · No login or subscription required ·{' '}
            {state.source === 'live'
              ? 'Synced from /api/docs.json'
              : 'Showing standard endpoint catalog'}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span
            role="status"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 14px',
              borderRadius: '9999px',
              background: 'var(--vf-surface)',
              color: 'var(--vf-text-secondary)',
              fontSize: '12px',
              fontWeight: 500,
              boxShadow: 'var(--vf-shadow-card)',
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '9999px',
                background: 'var(--vf-green)',
              }}
            />
            {state.allEndpoints.length} endpoints
          </span>
          {headerActions}
        </div>
      </header>

      {state.availableTags.length > 0 ? (
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => dispatch({ type: 'SELECT_TAG', tag: null })}
            className="vf-btn-outline"
            style={
              state.selectedTag === null
                ? {
                    background: 'var(--vf-action)',
                    color: '#FFFFFF',
                    borderColor: 'var(--vf-action)',
                  }
                : undefined
            }
          >
            All ({state.allEndpoints.length})
          </button>
          {state.availableTags.map((tag) => {
            const active = state.selectedTag === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => dispatch({ type: 'SELECT_TAG', tag })}
                className="vf-btn-outline"
                style={
                  active
                    ? {
                        background: 'var(--vf-action)',
                        color: '#FFFFFF',
                        borderColor: 'var(--vf-action)',
                      }
                    : undefined
                }
              >
                {tag}
              </button>
            );
          })}
        </div>
      ) : null}

      {activeEndpoint ? (
        <>
          <EndpointDetailCard
            endpoint={activeEndpoint}
            baseUrl={state.baseUrl}
            authSecret={state.authSecret}
            pathParams={state.pathParams}
            queryParams={state.queryParams}
            headerParams={state.headerParams}
            requestBody={state.requestBody}
            onBaseUrlChange={(baseUrl) =>
              dispatch({ type: 'CHANGE_BASE_URL', baseUrl })
            }
            onAuthSecretChange={(secret) =>
              dispatch({ type: 'CHANGE_AUTH_SECRET', secret })
            }
            onPathParamChange={(name, value) =>
              dispatch({ type: 'CHANGE_PATH_PARAM', name, value })
            }
            onQueryParamChange={(name, value) =>
              dispatch({ type: 'CHANGE_QUERY_PARAM', name, value })
            }
            onHeaderParamChange={(name, value) =>
              dispatch({ type: 'CHANGE_HEADER_PARAM', name, value })
            }
            onRequestBodyChange={(body) =>
              dispatch({ type: 'CHANGE_REQUEST_BODY', body })
            }
          />

          <SnippetViewerCard
            language={state.snippetLanguage}
            snippet={state.generatedSnippet}
            copied={state.copiedSnippet}
            onSwitchLanguage={(language) =>
              dispatch({ type: 'SWITCH_SNIPPET_LANGUAGE', language })
            }
            onCopy={() => dispatch({ type: 'COPY_SNIPPET' })}
          />

          <TryRunnerCard
            isExecuting={state.isExecuting}
            result={state.executionResult}
            error={state.executionError}
            onExecute={() => dispatch({ type: 'EXECUTE_SAMPLE_REQUEST' })}
          />
        </>
      ) : null}
    </FixedSidebarLayout>
  );
}
