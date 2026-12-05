import { ApiDocsCatalog } from '../entities/ApiEndpointDoc';
import { DocsRepository } from '../repositories/DocsRepository';
export declare class LoadApiDocsUseCase {
    private readonly docsRepository;
    constructor(docsRepository: DocsRepository);
    execute(): Promise<ApiDocsCatalog>;
}
