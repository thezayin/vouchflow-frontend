export class SchemaExampleExtractor {
    extract(schema) {
        if (!schema || typeof schema !== 'object') {
            return undefined;
        }
        const node = schema;
        if (node.example !== undefined)
            return node.example;
        if (node.default !== undefined)
            return node.default;
        if (node.type === 'object' &&
            node.properties &&
            typeof node.properties === 'object') {
            const result = {};
            for (const [key, prop] of Object.entries(node.properties)) {
                const extracted = this.extract(prop);
                if (extracted !== undefined) {
                    result[key] = extracted;
                }
                else if (prop && typeof prop === 'object') {
                    result[key] = this.primitiveFallback(prop);
                }
            }
            return result;
        }
        if (node.type === 'array' && node.items) {
            const itemExample = this.extract(node.items);
            return itemExample !== undefined ? [itemExample] : [];
        }
        return this.primitiveFallback(node);
    }
    primitiveFallback(node) {
        if (node.type === 'string') {
            return node.format === 'email' ? 'owner@example.com' : 'string';
        }
        if (node.type === 'number' || node.type === 'integer') {
            return 30;
        }
        if (node.type === 'boolean') {
            return false;
        }
        if (node.type === 'array') {
            return [];
        }
        return undefined;
    }
}
