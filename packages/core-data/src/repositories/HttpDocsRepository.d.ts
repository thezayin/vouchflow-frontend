import { ApiDocsCatalog, ApiExecutionRequest, ApiExecutionResult, BuildCodeSnippetUseCase, DocsRepository } from '@vouchflow/core-domain';
import { FallbackDocsCatalog } from '../openapi/FallbackDocsCatalog';
import { OpenApiSpecParser } from '../openapi/OpenApiSpecParser';
export declare class HttpDocsRepository implements DocsRepository {
    private readonly parser;
    private readonly fallbackCatalog;
    private readonly snippetBuilder;
    constructor(parser?: OpenApiSpecParser, fallbackCatalog?: FallbackDocsCatalog, snippetBuilder?: BuildCodeSnippetUseCase);
    loadCatalog(): Promise<ApiDocsCatalog>;
    executeSample(request: ApiExecutionRequest): Promise<ApiExecutionResult>;
}
