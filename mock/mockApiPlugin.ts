import type { Plugin, Connect } from 'vite';
import type { ServerResponse } from 'node:http';
import { mockCredentials } from './credentials.ts';

/**
 * A tiny fake backend that lives inside the Vite server.
 *
 *   GET /api/credentials
 *
 * Pick a scenario with the `X-Mock-Scenario` request header
 * (the app sets it from the page URL, e.g. http://localhost:5173/?scenario=error):
 *   - (none)  -> 200 with the credential list (after ~800 ms)
 *   - empty   -> 200 with []
 *   - error   -> 500 with an error message
 *   - slow    -> 200 after 3 s (to look at the loading state)
 */
function handler(req: Connect.IncomingMessage, res: ServerResponse, next: Connect.NextFunction) {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (url.pathname !== '/api/credentials') return next();

    if (req.method !== 'GET') {
        res.statusCode = 405;
        res.setHeader('Allow', 'GET');
        res.end();
        return;
    }

    const scenario = String(req.headers['x-mock-scenario'] ?? url.searchParams.get('scenario') ?? '');
    const delay = scenario === 'slow' ? 3000 : 800; // slow - To see the loading state

    setTimeout(() => {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-store');

        if(scenario === 'error') {
            res.statusCode = 500;
            res.end(JSON.stringify({ message: 'The credential service is temporarily unavailable.' }));
            return;
        }

        res.statusCode = 200;
        res.end(JSON.stringify(scenario === 'empty' ? [] : mockCredentials));
    }, delay);
}

export function mockApiPlugin(): Plugin {
    return {
        name: 'mock-credentials-api',
        configureServer(server) {
            server.middlewares.use(handler); // `npm run dev`
        },
        configurePreviewServer(server) {
            server.middlewares.use(handler); // `npm run preview` (needed to test the Service Worker)
        },
    };
}