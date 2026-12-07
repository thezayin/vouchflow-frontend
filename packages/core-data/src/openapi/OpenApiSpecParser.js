import { SchemaExampleExtractor } from './SchemaExampleExtractor';
const SUPPORTED_METHODS = [
    'GET',
    'POST',
    'PATCH',
    'PUT',
    'DELETE',
];
export class OpenApiSpecParser {
    exampleExtractor;
    constructor(exampleExtractor = new SchemaExampleExtractor()) {
        this.exampleExtractor = exampleExtractor;
    }
    parse(rawSpec) {
        if (!rawSpec || typeof rawSpec !== 'object') {
            return [];
        }
        const spec = rawSpec;
        const paths = spec.paths && typeof spec.paths === 'object'
            ? spec.paths
            : {};
        const endpoints = [];
        for (const [routePath, operations] of Object.entries(paths)) {
            if (!operations || typeof operations !== 'object')
                continue;
            for (const [methodKey, rawOperation] of Object.entries(operations)) {
                const method = methodKey.toUpperCase();
                if (!SUPPORTED_METHODS.includes(method))
                    continue;
                if (!rawOperation || typeof rawOperation !== 'object')
                    continue;
                const op = rawOperation;
                endpoints.push({
                    id: `${method}:${routePath}`,
                    method,
                    path: routePath,
                    summary: this.resolveSummary(op, method, routePath),
                    description: typeof op.description === 'string'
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
    resolveSummary(op, method, routePath) {
        return typeof op.summary === 'string' && op.summary.trim() !== ''
            ? op.summary.trim()
            : `${method} ${routePath}`;
    }
    resolveTag(op) {
        if (Array.isArray(op.tags) && typeof op.tags[0] === 'string') {
            return op.tags[0];
        }
        return 'General';
    }
    resolveAuthType(op) {
        const security = Array.isArray(op.security) ? op.security : [];
        for (const item of security) {
            if (!item || typeof item !== 'object')
                continue;
            const keys = Object.keys(item);
            if (keys.some((k) => k.toLowerCase().includes('bearer') || k.toLowerCase().includes('jwt'))) {
                return 'Bearer JWT';
            }
            if (keys.some((k) => k.toLowerCase().includes('api') || k.toLowerCase().includes('key'))) {
                return 'x-api-key';
            }
            if (keys.some((k) => k.toLowerCase().includes('webhook') ||
                k.toLowerCase().includes('secret'))) {
                return 'x-webhook-secret';
            }
        }
        return 'None';
    }
    resolveParams(op) {
        if (!Array.isArray(op.parameters))
            return [];
        const params = [];
        for (const rawParam of op.parameters) {
            if (!rawParam || typeof rawParam !== 'object')
                continue;
            const param = rawParam;
            const location = param.in;
            if (location !== 'path' &&
                location !== 'query' &&
                location !== 'header') {
                continue;
            }
            const schema = param.schema && typeof param.schema === 'object'
                ? param.schema
                : undefined;
            params.push({
                name: String(param.name ?? ''),
                location,
                required: Boolean(param.required) || location === 'path',
                description: typeof param.description === 'string' ? param.description : undefined,
                type: typeof schema?.type === 'string' ? schema.type : 'string',
                example: param.example !== undefined
                    ? String(param.example)
                    : schema?.example !== undefined
                        ? String(schema.example)
                        : undefined,
            });
        }
        return params;
    }
    resolveBodyExample(op) {
        const requestBody = op.requestBody && typeof op.requestBody === 'object'
            ? op.requestBody
            : undefined;
        const content = requestBody?.content && typeof requestBody.content === 'object'
            ? requestBody.content
            : undefined;
        const jsonMedia = content?.['application/json'];
        if (!jsonMedia)
            return undefined;
        if (jsonMedia.example !== undefined) {
            return JSON.stringify(jsonMedia.example, null, 2);
        }
        if (jsonMedia.examples && typeof jsonMedia.examples === 'object') {
            const firstExample = Object.values(jsonMedia.examples)[0];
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
