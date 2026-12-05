import { ApiExecutionRequest } from '../entities/ApiExecutionResult';

export type SnippetLanguage = 'curl' | 'fetch';

export class BuildCodeSnippetUseCase {
  resolveUrl(
    baseUrl: string,
    routePath: string,
    pathParams: Record<string, string>,
    queryParams: Record<string, string>
  ): string {
    const cleanBase = baseUrl.trim().replace(/\/+$/, '');
    let resolvedPath = routePath;

    for (const [key, value] of Object.entries(pathParams)) {
      const encoded = encodeURIComponent(value.trim() || `{${key}}`);
      resolvedPath = resolvedPath
        .replace(`{${key}}`, encoded)
        .replace(`:${key}`, encoded);
    }

    const searchParams = new URLSearchParams();
    for (const [key, value] of Object.entries(queryParams)) {
      if (value.trim() !== '') {
        searchParams.set(key, value.trim());
      }
    }

    const queryString = searchParams.toString();
    return `${cleanBase}${resolvedPath}${queryString ? `?${queryString}` : ''}`;
  }

  execute(request: ApiExecutionRequest, language: SnippetLanguage): string {
    const url = this.resolveUrl(
      request.baseUrl,
      request.routePath,
      request.pathParams,
      request.queryParams
    );

    const headers = this.collectHeaders(request);
    return language === 'curl'
      ? this.buildCurl(request.method, url, headers, request.body)
      : this.buildFetch(request.method, url, headers, request.body);
  }

  private collectHeaders(request: ApiExecutionRequest): Record<string, string> {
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

    return headers;
  }

  private buildCurl(
    method: string,
    url: string,
    headers: Record<string, string>,
    body: string
  ): string {
    const lines: string[] = [`curl -X ${method} "${url}"`];
    for (const [key, value] of Object.entries(headers)) {
      lines.push(`  -H "${key}: ${value}"`);
    }
    if (method !== 'GET' && body.trim() !== '') {
      lines.push(`  -d '${body.trim()}'`);
    }
    return lines.join(' \\\n');
  }

  private buildFetch(
    method: string,
    url: string,
    headers: Record<string, string>,
    body: string
  ): string {
    const options: string[] = [`  method: "${method}"`];
    if (Object.keys(headers).length > 0) {
      const formattedHeaders = JSON.stringify(headers, null, 4).replace(
        /\n/g,
        '\n  '
      );
      options.push(`  headers: ${formattedHeaders}`);
    }
    if (method !== 'GET' && body.trim() !== '') {
      options.push(`  body: JSON.stringify(${body.trim()})`);
    }
    return `const response = await fetch("${url}", {\n${options.join(',\n')}\n});\nconst data = await response.json();`;
  }
}
