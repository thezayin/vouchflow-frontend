import { ApiExecutionRequest } from '../entities/ApiExecutionResult';
export type SnippetLanguage = 'curl' | 'fetch';
export declare class BuildCodeSnippetUseCase {
    resolveUrl(baseUrl: string, routePath: string, pathParams: Record<string, string>, queryParams: Record<string, string>): string;
    execute(request: ApiExecutionRequest, language: SnippetLanguage): string;
    private collectHeaders;
    private buildCurl;
    private buildFetch;
}
