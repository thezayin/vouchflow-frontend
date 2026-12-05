import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ApiEndpointDoc,
  ApiExecutionRequest,
  BuildCodeSnippetUseCase,
  ExecuteApiSampleUseCase,
  FilterEndpointsUseCase,
  LoadApiDocsUseCase,
  SnippetLanguage,
} from '@vouchflow/core-domain';
import { DocsIntent, DocsState } from './DocsContract';

export interface DocsUseCases {
  readonly loadApiDocs: LoadApiDocsUseCase;
  readonly filterEndpoints: FilterEndpointsUseCase;
  readonly buildCodeSnippet: BuildCodeSnippetUseCase;
  readonly executeApiSample: ExecuteApiSampleUseCase;
}

function initializeEndpointInputs(endpoint: ApiEndpointDoc | undefined): {
  pathParams: Record<string, string>;
  queryParams: Record<string, string>;
  headerParams: Record<string, string>;
  requestBody: string;
} {
  const pathParams: Record<string, string> = {};
  const queryParams: Record<string, string> = {};
  const headerParams: Record<string, string> = {};

  if (endpoint) {
    for (const param of endpoint.params) {
      const initialValue = param.example ?? '';
      if (param.location === 'path') pathParams[param.name] = initialValue;
      if (param.location === 'query') queryParams[param.name] = initialValue;
      if (param.location === 'header') headerParams[param.name] = initialValue;
    }
  }

  return {
    pathParams,
    queryParams,
    headerParams,
    requestBody: endpoint?.requestBodyExample ?? '',
  };
}

export function useDocsStore(useCases: DocsUseCases): {
  state: DocsState;
  activeEndpoint: ApiEndpointDoc | undefined;
  dispatch: (intent: DocsIntent) => void;
} {
  const [state, setState] = useState<DocsState>(() => ({
    isLoading: true,
    source: 'fallback',
    allEndpoints: [],
    filteredEndpoints: [],
    availableTags: [],
    selectedTag: null,
    searchQuery: '',
    selectedEndpointId: '',
    baseUrl: typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000',
    authSecret: '',
    pathParams: {},
    queryParams: {},
    headerParams: {},
    requestBody: '',
    snippetLanguage: 'curl',
    generatedSnippet: '',
    copiedSnippet: false,
    isExecuting: false,
    executionResult: null,
    executionError: null,
  }));

  const buildRequest = useCallback(
    (current: DocsState, endpoint: ApiEndpointDoc): ApiExecutionRequest => ({
      baseUrl: current.baseUrl,
      method: endpoint.method,
      routePath: endpoint.path,
      authType: endpoint.authType,
      authSecret: current.authSecret,
      pathParams: current.pathParams,
      queryParams: current.queryParams,
      headerParams: current.headerParams,
      body: current.requestBody,
    }),
    []
  );

  const recomputeSnippet = useCallback(
    (
      current: DocsState,
      endpoint: ApiEndpointDoc | undefined,
      language: SnippetLanguage = current.snippetLanguage
    ): string => {
      if (!endpoint) return '';
      return useCases.buildCodeSnippet.execute(
        buildRequest(current, endpoint),
        language
      );
    },
    [buildRequest, useCases.buildCodeSnippet]
  );

  useEffect(() => {
    let cancelled = false;
    useCases.loadApiDocs.execute().then((catalog) => {
      if (cancelled) return;
      const first = catalog.endpoints[0];
      const inputs = initializeEndpointInputs(first);
      const tags = Array.from(new Set(catalog.endpoints.map((e) => e.tag)));

      setState((prev) => {
        const next: DocsState = {
          ...prev,
          isLoading: false,
          source: catalog.source,
          allEndpoints: catalog.endpoints,
          filteredEndpoints: catalog.endpoints,
          availableTags: tags,
          selectedEndpointId: first?.id ?? '',
          ...inputs,
        };
        return {
          ...next,
          generatedSnippet: recomputeSnippet(next, first),
        };
      });
    });

    return () => {
      cancelled = true;
    };
  }, [recomputeSnippet, useCases.loadApiDocs]);

  const activeEndpoint = useMemo(
    () =>
      state.allEndpoints.find((ep) => ep.id === state.selectedEndpointId) ??
      state.filteredEndpoints[0],
    [state.allEndpoints, state.filteredEndpoints, state.selectedEndpointId]
  );

  const dispatch = useCallback(
    (intent: DocsIntent) => {
      if (intent.type === 'COPY_SNIPPET') {
        if (state.generatedSnippet) {
          void navigator.clipboard?.writeText(state.generatedSnippet);
          setState((prev) => ({ ...prev, copiedSnippet: true }));
          window.setTimeout(() => {
            setState((prev) => ({ ...prev, copiedSnippet: false }));
          }, 1800);
        }
        return;
      }

      if (intent.type === 'EXECUTE_SAMPLE_REQUEST') {
        if (!activeEndpoint) return;
        setState((prev) => ({
          ...prev,
          isExecuting: true,
          executionError: null,
        }));

        const request = buildRequest(state, activeEndpoint);
        useCases.executeApiSample
          .execute(request)
          .then((result) => {
            setState((prev) => ({
              ...prev,
              isExecuting: false,
              executionResult: result,
            }));
          })
          .catch((err: unknown) => {
            const message =
              err instanceof Error ? err.message : 'Sample request failed';
            setState((prev) => ({
              ...prev,
              isExecuting: false,
              executionError: message,
            }));
          });
        return;
      }

      setState((prev) => {
        switch (intent.type) {
          case 'SELECT_ENDPOINT': {
            const nextEndpoint = prev.allEndpoints.find(
              (ep) => ep.id === intent.endpointId
            );
            const inputs = initializeEndpointInputs(nextEndpoint);
            const next: DocsState = {
              ...prev,
              selectedEndpointId: intent.endpointId,
              executionResult: null,
              executionError: null,
              ...inputs,
            };
            return {
              ...next,
              generatedSnippet: recomputeSnippet(next, nextEndpoint),
            };
          }

          case 'CHANGE_SEARCH_QUERY': {
            const filtered = useCases.filterEndpoints.execute(
              prev.allEndpoints,
              intent.query,
              prev.selectedTag
            );
            return {
              ...prev,
              searchQuery: intent.query,
              filteredEndpoints: filtered,
            };
          }

          case 'SELECT_TAG': {
            const filtered = useCases.filterEndpoints.execute(
              prev.allEndpoints,
              prev.searchQuery,
              intent.tag
            );
            return {
              ...prev,
              selectedTag: intent.tag,
              filteredEndpoints: filtered,
            };
          }

          case 'CHANGE_BASE_URL': {
            const next = { ...prev, baseUrl: intent.baseUrl };
            return {
              ...next,
              generatedSnippet: recomputeSnippet(next, activeEndpoint),
            };
          }

          case 'CHANGE_AUTH_SECRET': {
            const next = { ...prev, authSecret: intent.secret };
            return {
              ...next,
              generatedSnippet: recomputeSnippet(next, activeEndpoint),
            };
          }

          case 'CHANGE_PATH_PARAM': {
            const next = {
              ...prev,
              pathParams: {
                ...prev.pathParams,
                [intent.name]: intent.value,
              },
            };
            return {
              ...next,
              generatedSnippet: recomputeSnippet(next, activeEndpoint),
            };
          }

          case 'CHANGE_QUERY_PARAM': {
            const next = {
              ...prev,
              queryParams: {
                ...prev.queryParams,
                [intent.name]: intent.value,
              },
            };
            return {
              ...next,
              generatedSnippet: recomputeSnippet(next, activeEndpoint),
            };
          }

          case 'CHANGE_HEADER_PARAM': {
            const next = {
              ...prev,
              headerParams: {
                ...prev.headerParams,
                [intent.name]: intent.value,
              },
            };
            return {
              ...next,
              generatedSnippet: recomputeSnippet(next, activeEndpoint),
            };
          }

          case 'CHANGE_REQUEST_BODY': {
            const next = { ...prev, requestBody: intent.body };
            return {
              ...next,
              generatedSnippet: recomputeSnippet(next, activeEndpoint),
            };
          }

          case 'SWITCH_SNIPPET_LANGUAGE': {
            return {
              ...prev,
              snippetLanguage: intent.language,
              generatedSnippet: recomputeSnippet(
                prev,
                activeEndpoint,
                intent.language
              ),
            };
          }
        }
      });
    },
    [
      activeEndpoint,
      buildRequest,
      recomputeSnippet,
      state,
      useCases.executeApiSample,
      useCases.filterEndpoints,
    ]
  );

  return { state, activeEndpoint, dispatch };
}
