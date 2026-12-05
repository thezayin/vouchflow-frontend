import { EndpointAuthType, HttpMethod } from './ApiEndpointDoc';
export interface ApiExecutionRequest {
    readonly baseUrl: string;
    readonly method: HttpMethod;
    readonly routePath: string;
    readonly authType: EndpointAuthType;
    readonly authSecret: string;
    readonly pathParams: Record<string, string>;
    readonly queryParams: Record<string, string>;
    readonly headerParams: Record<string, string>;
    readonly body: string;
}
export interface ApiExecutionResult {
    readonly statusCode: number;
    readonly statusText: string;
    readonly durationMs: number;
    readonly resolvedUrl: string;
    readonly responseBody: string;
}
