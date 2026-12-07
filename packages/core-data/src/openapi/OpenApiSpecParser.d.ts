import { ApiEndpointDoc } from '@vouchflow/core-domain';
import { SchemaExampleExtractor } from './SchemaExampleExtractor';
export declare class OpenApiSpecParser {
    private readonly exampleExtractor;
    constructor(exampleExtractor?: SchemaExampleExtractor);
    parse(rawSpec: unknown): ApiEndpointDoc[];
    private resolveSummary;
    private resolveTag;
    private resolveAuthType;
    private resolveParams;
    private resolveBodyExample;
}
