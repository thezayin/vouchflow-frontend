import {
  ApiEndpointDoc,
  ApiExecutionResult,
  SnippetLanguage,
} from '@vouchflow/core-domain';

export interface DocsState {
  readonly isLoading: boolean;
  readonly source: 'live' | 'fallback';
  readonly allEndpoints: readonly ApiEndpointDoc[];
  readonly filteredEndpoints: readonly ApiEndpointDoc[];
  readonly availableTags: readonly string[];
  readonly selectedTag: string | null;
  readonly searchQuery: string;
  readonly selectedEndpointId: string;

  readonly baseUrl: string;
  readonly authSecret: string;
  readonly pathParams: Record<string, string>;
  readonly queryParams: Record<string, string>;
  readonly headerParams: Record<string, string>;
  readonly requestBody: string;

  readonly snippetLanguage: SnippetLanguage;
  readonly generatedSnippet: string;
  readonly copiedSnippet: boolean;

  readonly isExecuting: boolean;
  readonly executionResult: ApiExecutionResult | null;
  readonly executionError: string | null;
}

export type DocsIntent =
  | { readonly type: 'SELECT_ENDPOINT'; readonly endpointId: string }
  | { readonly type: 'CHANGE_SEARCH_QUERY'; readonly query: string }
  | { readonly type: 'SELECT_TAG'; readonly tag: string | null }
  | { readonly type: 'CHANGE_BASE_URL'; readonly baseUrl: string }
  | { readonly type: 'CHANGE_AUTH_SECRET'; readonly secret: string }
  | { readonly type: 'CHANGE_PATH_PARAM'; readonly name: string; readonly value: string }
  | { readonly type: 'CHANGE_QUERY_PARAM'; readonly name: string; readonly value: string }
  | { readonly type: 'CHANGE_HEADER_PARAM'; readonly name: string; readonly value: string }
  | { readonly type: 'CHANGE_REQUEST_BODY'; readonly body: string }
  | { readonly type: 'SWITCH_SNIPPET_LANGUAGE'; readonly language: SnippetLanguage }
  | { readonly type: 'COPY_SNIPPET' }
  | { readonly type: 'EXECUTE_SAMPLE_REQUEST' };
