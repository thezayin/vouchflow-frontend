import { ApiDocsCatalog } from '../entities/ApiEndpointDoc';
import { DocsRepository } from '../repositories/DocsRepository';

export class LoadApiDocsUseCase {
  constructor(private readonly docsRepository: DocsRepository) {}

  execute(): Promise<ApiDocsCatalog> {
    return this.docsRepository.loadCatalog();
  }
}
