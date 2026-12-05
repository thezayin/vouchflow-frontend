import {
  ApiEndpointDoc,
  EndpointAuthType,
  EndpointParam,
  HttpMethod,
} from '@vouchflow/core-domain';
import { SchemaExampleExtractor } from './SchemaExampleExtractor';

const SUPPORTED_METHODS: readonly HttpMethod[] = [
  'GET',
  'POST',
  'PATCH',
  'PUT',
  'DELETE',
];

export class OpenApiSpecParser {
  constructor(
    private readonly exampleExtractor: SchemaExampleExtractor = new SchemaExampleExtractor()
  ) {}

  parse(rawSpec: unknown): ApiEndpointDoc[] {
    if (!rawSpec || typeof rawSpec !== 'object') {
      return [];
    }

    const spec = rawSpec as Record<string, unknown>;
    const paths =
      spec.paths && typeof spec.paths === 'object'
        ? (spec.paths as Record<string, Record<string, unknown>>)
        : {};

    const endpoints: ApiEndpointDoc[] = [];

    for (const [routePath, operations] of Object.entries(paths)) {
      if (!operations || typeof operations !== 'object') continue;

      for (const [methodKey, rawOperation] of Object.entries(operations)) {
        const method = methodKey.toUpperCase() as HttpMethod;
        if (!SUPPORTED_METHODS.includes(method)) continue;
        if (!rawOperation || typeof rawOperation !== 'object') continue;

        const op = rawOperation as Record<string, unknown>;
        endpoints.push({
          id: `${method}:${routePath}`,
          method,
          path: routePath,
          summary: this.resolveSummary(op, method, routePath),
          description:
            typeof op.description === 'string'
              ? op.description.trim()
              : undefined,
          tag: this.resolveTag(op),
          authType: this.resolveAuthType(op),
          params: this.resolveParams(op),
          requestBodyExample: this.resolveBodyExample(op),
        });
      }
    }

    return endpoints;
  }

  private resolveSummary(
    op: Record<string, unknown>,
    method: HttpMethod,
    routePath: string
  ): string {
    return typeof op.summary === 'string' && op.summary.trim() !== ''
      ? op.summary.trim()
      : `${method} ${routePath}`;
  }

  private resolveTag(op: Record<string, unknown>): string {
    if (Array.isArray(op.tags) && typeof op.tags[0] === 'string') {
      return op.tags[0];
    }
    return 'General';
  }

  private resolveAuthType(op: Record<string, unknown>): EndpointAuthType {
    const security = Array.isArray(op.security) ? op.security : [];
    for (const item of security) {
      if (!item || typeof item !== 'object') continue;
      const keys = Object.keys(item as Record<string, unknown>);
      if (
        keys.some(
          (k) =>
            k.toLowerCase().includes('bearer') || k.toLowerCase().includes('jwt')
        )
      ) {
        return 'Bearer JWT';
      }
      if (
        keys.some(
          (k) =>
            k.toLowerCase().includes('api') || k.toLowerCase().includes('key')
        )
      ) {
        return 'x-api-key';
      }
      if (
        keys.some(
          (k) =>
            k.toLowerCase().includes('webhook') ||
            k.toLowerCase().includes('secret')
        )
      ) {
        return 'x-webhook-secret';
      }
    }
    return 'None';
  }

  private resolveParams(op: Record<string, unknown>): EndpointParam[] {
    if (!Array.isArray(op.parameters)) return [];

    const params: EndpointParam[] = [];
    for (const rawParam of op.parameters) {
      if (!rawParam || typeof rawParam !== 'object') continue;
      const param = rawParam as Record<string, unknown>;
      const location = param.in;
      if (
        location !== 'path' &&
        location !== 'query' &&
        location !== 'header'
      ) {
        continue;
      }

      const schema =
        param.schema && typeof param.schema === 'object'
          ? (param.schema as Record<string, unknown>)
          : undefined;

      params.push({
        name: String(param.name ?? ''),
        location,
        required: Boolean(param.required) || location === 'path',
        description:
          typeof param.description === 'string' ? param.description : undefined,
        type: typeof schema?.type === 'string' ? schema.type : 'string',
        example:
          param.example !== undefined
            ? String(param.example)
            : schema?.example !== undefined
              ? String(schema.example)
              : undefined,
      });
    }

    return params;
  }

  private resolveBodyExample(op: Record<string, unknown>): string | undefined {
    const requestBody =
      op.requestBody && typeof op.requestBody === 'object'
        ? (op.requestBody as Record<string, unknown>)
        : undefined;
    const content =
      requestBody?.content && typeof requestBody.content === 'object'
        ? (requestBody.content as Record<string, Record<string, unknown>>)
        : undefined;
    const jsonMedia = content?.['application/json'];
    if (!jsonMedia) return undefined;

    if (jsonMedia.example !== undefined) {
      return JSON.stringify(jsonMedia.example, null, 2);
    }

    if (jsonMedia.examples && typeof jsonMedia.examples === 'object') {
      const firstExample = Object.values(
        jsonMedia.examples as Record<string, Record<string, unknown>>
      )[0];
      if (firstExample?.value !== undefined) {
        return JSON.stringify(firstExample.value, null, 2);
      }
    }

    if (jsonMedia.schema) {
      const derived = this.exampleExtractor.extract(jsonMedia.schema);
      if (derived !== undefined) {
        return JSON.stringify(derived, null, 2);
      }
    }

    return undefined;
  }
}
