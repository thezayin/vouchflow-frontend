export class FilterEndpointsUseCase {
    execute(endpoints, query, selectedTag) {
        const normalizedQuery = query.trim().toLowerCase();
        return endpoints.filter((endpoint) => {
            if (selectedTag && endpoint.tag !== selectedTag) {
                return false;
            }
            if (!normalizedQuery) {
                return true;
            }
            return (endpoint.path.toLowerCase().includes(normalizedQuery) ||
                endpoint.summary.toLowerCase().includes(normalizedQuery) ||
                endpoint.tag.toLowerCase().includes(normalizedQuery) ||
                endpoint.method.toLowerCase().includes(normalizedQuery));
        });
    }
}
