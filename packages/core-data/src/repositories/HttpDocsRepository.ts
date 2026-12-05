import {
  ApiDocsCatalog,
  ApiExecutionRequest,
  ApiExecutionResult,
  BuildCodeSnippetUseCase,
  DocsRepository,
} from '@vouchflow/core-domain';
import { FallbackDocsCatalog } from '../openapi/FallbackDocsCatalog';
import { OpenApiSpecParser } from '../openapi/OpenApiSpecParser';

export class HttpDocsRepository implements DocsRepository {
  constructor(
    private readonly parser: OpenApiSpecParser = new OpenApiSpecParser(),
    private readonly fallbackCatalog: FallbackDocsCatalog = new FallbackDocsCatalog(),
    private readonly snippetBuilder: BuildCodeSnippetUseCase = new BuildCodeSnippetUseCase()
  ) {}

  async loadCatalog(): Promise<ApiDocsCatalog> {
    try {
      const response = await fetch('/api/docs.json');
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const spec: unknown = await response.json();
      const parsed = this.parser.parse(spec);
      if (parsed.length > 0) {
        return { endpoints: parsed, source: 'live' };
      }
    } catch {
      // Fall back to local endpoint catalog when backend spec is unreachable
    }

    return {
      endpoints: this.fallbackCatalog.getEndpoints(),
      source: 'fallback',
    };
  }

  async executeSample(
    request: ApiExecutionRequest
  ): Promise<ApiExecutionResult> {
    const resolvedUrl = this.snippetBuilder.resolveUrl(
      request.baseUrl,
      request.routePath,
      request.pathParams,
      request.queryParams
    );

    const headers: Record<string, string> = {};
    if (request.method !== 'GET' && request.body.trim() !== '') {
      headers['Content-Type'] = 'application/json';
    }

    const secret = request.authSecret.trim();
    if (secret !== '') {
      if (request.authType === 'Bearer JWT') {
        headers['Authorization'] = `Bearer ${secret}`;
      } else if (request.authType === 'x-api-key') {
        headers['x-api-key'] = secret;
      } else if (request.authType === 'x-webhook-secret') {
        headers['x-webhook-secret'] = secret;
      }
    }

    for (const [key, value] of Object.entries(request.headerParams)) {
      if (value.trim() !== '') {
        headers[key] = value.trim();
      }
    }

    const startedAt = performance.now();
    const response = await fetch(resolvedUrl, {
      method: request.method,
      headers,
      body:
        request.method !== 'GET' && request.body.trim() !== ''
          ? request.body
          : undefined,
    });
    const durationMs = Math.round(performance.now() - startedAt);
    const rawText = await response.text();

    let formattedBody = rawText;
    try {
      formattedBody = JSON.stringify(JSON.parse(rawText), null, 2);
    } catch {
      // Keep plain text when response is not JSON
    }

    return {
      statusCode: response.status,
      statusText: response.statusText,
      durationMs,
      resolvedUrl,
      responseBody: formattedBody || '(empty response body)',
    };
  }
}
