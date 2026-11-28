import type { Credential } from "../types";

export const CREDENTIALS_ENDPOINT = '/api/credentials';

/** Where the data came from: the live API, or the Service Worker's offline cache. */
export type DataSource = 'network' | 'cache';

export interface CredentialsResponse {
    credentials: Credential[];
    source: DataSource;
    /** ISO timestamp of when the cached copy was saved (only set when source === 'cache'). */
    cachedAt: string | null;
}

export class ApiError extends Error {
    readonly status: number;

    constructor(message: string, status: number) {
        super(message);
        this.name = 'ApiError';
        this.status = status; // 0 = network failure, otherwise the HTTP status code
    }
}

/** Reads ?scenario=error|empty|slow from the page URL so i can demo every UI state. */
function getMockScenario(): string | null {
    if (typeof window === 'undefined') return null;
    return new URLSearchParams(window.location.search).get('scenario');
}

export async function fetchCredentials(signal?: AbortSignal): Promise<CredentialsResponse> {
    const headers: Record<string, string> = { Accept: 'application/json' };
    const scenario = getMockScenario();
    if (scenario) headers['X-Mock-Scenario'] = scenario;

    let response: Response;
    try {
        response = await fetch(CREDENTIALS_ENDPOINT, { headers, signal });
    } catch {
        // fetch() only rejects on network failure (offline, DNS, CORS...).
        throw new ApiError('Unable to reach the server. Check your connection and try again.', 0);
    }

    if (!response.ok) {
        let message = `Request failed with status ${response.status}.`;
        try {
            const body = (await response.json()) as { message?: string};
            if (body?.message) message = body.message;
        } catch {
            /* body was not JSON - keep the generic message */    
        }
        throw new ApiError(message, response.status);
    }

    const data: unknown = await response.json();
    if (!Array.isArray(data)) {
        throw new ApiError('The server returned an unexpected response.', response.status);
    }

    const fromCache = response.headers.get('X-Served-From') === 'sw-cache';
    return {
        credentials: data as Credential[],
        source: fromCache ? 'cache' : 'network',
        cachedAt: fromCache ? response.headers.get('X-Cached-At') : null,
    };
}