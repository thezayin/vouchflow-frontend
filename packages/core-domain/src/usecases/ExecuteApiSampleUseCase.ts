import {
  ApiExecutionRequest,
  ApiExecutionResult,
} from '../entities/ApiExecutionResult';
import { DocsRepository } from '../repositories/DocsRepository';

export class ExecuteApiSampleUseCase {
  constructor(private readonly docsRepository: DocsRepository) {}

  execute(request: ApiExecutionRequest): Promise<ApiExecutionResult> {
    if (request.method !== 'GET' && request.body.trim() !== '') {
      JSON.parse(request.body);
    }
    return this.docsRepository.executeSample(request);
  }
}
