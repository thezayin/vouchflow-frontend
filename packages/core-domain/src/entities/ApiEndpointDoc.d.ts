export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
export type EndpointAuthType = 'None' | 'Bearer JWT' | 'x-api-key' | 'x-webhook-secret';
export interface EndpointParam {
    readonly name: string;
    readonly location: 'path' | 'query' | 'header';
    readonly required: boolean;
    readonly description?: string;
    readonly type?: string;
    readonly example?: string;
}
export interface ApiEndpointDoc {
    readonly id: string;
    readonly method: HttpMethod;
    readonly path: string;
    readonly summary: string;
    readonly description?: string;
    readonly tag: string;
    readonly authType: EndpointAuthType;
    readonly params: readonly EndpointParam[];
    readonly requestBodyExample?: string;
}
export interface ApiDocsCatalog {
    readonly endpoints: readonly ApiEndpointDoc[];
    readonly source: 'live' | 'fallback';
}
