export declare class ApiHttpError extends Error {
    readonly statusCode: number;
    readonly code: string;
    constructor(statusCode: number, code: string, message: string);
}
type UnauthorizedListener = () => void;
export declare function subscribeUnauthorized(listener: UnauthorizedListener): () => void;
export declare function parseApiError(response: Response): Promise<ApiHttpError>;
export {};
