import { ApiExecutionRequest, ApiExecutionResult } from '../entities/ApiExecutionResult';
import { DocsRepository } from '../repositories/DocsRepository';
export declare class ExecuteApiSampleUseCase {
    private readonly docsRepository;
    constructor(docsRepository: DocsRepository);
    execute(request: ApiExecutionRequest): Promise<ApiExecutionResult>;
}
