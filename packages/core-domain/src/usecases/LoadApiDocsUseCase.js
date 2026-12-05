export class LoadApiDocsUseCase {
    docsRepository;
    constructor(docsRepository) {
        this.docsRepository = docsRepository;
    }
    execute() {
        return this.docsRepository.loadCatalog();
    }
}
