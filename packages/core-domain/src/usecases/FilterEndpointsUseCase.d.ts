import { ApiEndpointDoc } from '../entities/ApiEndpointDoc';
export declare class FilterEndpointsUseCase {
    execute(endpoints: readonly ApiEndpointDoc[], query: string, selectedTag: string | null): readonly ApiEndpointDoc[];
}
