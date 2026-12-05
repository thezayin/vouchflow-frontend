import { ApiDocsCatalog } from '../entities/ApiEndpointDoc';
import {
  ApiExecutionRequest,
  ApiExecutionResult,
} from '../entities/ApiExecutionResult';

export interface DocsRepository {
  loadCatalog(): Promise<ApiDocsCatalog>;
  executeSample(request: ApiExecutionRequest): Promise<ApiExecutionResult>;
}
