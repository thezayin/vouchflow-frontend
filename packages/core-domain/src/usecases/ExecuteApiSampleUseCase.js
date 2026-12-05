export class ExecuteApiSampleUseCase {
    docsRepository;
    constructor(docsRepository) {
        this.docsRepository = docsRepository;
    }
    execute(request) {
        if (request.method !== 'GET' && request.body.trim() !== '') {
            JSON.parse(request.body);
        }
        return this.docsRepository.executeSample(request);
    }
}
