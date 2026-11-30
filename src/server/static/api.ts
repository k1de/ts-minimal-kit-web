// api.ts - Minimal API Router (static file)

import { IncomingMessage, ServerResponse } from 'node:http';
import { compressors, getEncoding, varyWithEncoding } from './compress.js';

type Handler = (req: IncomingMessage, res: ServerResponse, url: URL) => void | Promise<void>;

interface Route {
    method: string;
    path: string;
    handler: Handler;
}

/**
 * Rate Limiter
 */
class RateLimiter {
    private attempts = new Map<string, { count: number; resetAt: number; timerId: NodeJS.Timeout }>();

    check(id: string, maxAttempts: number = 5, windowMs: number = 60000): boolean {
        const now = Date.now();
        const record = this.attempts.get(id);

        if (!record || now > record.resetAt) {
            if (record) clearTimeout(record.timerId);
            const timerId = setTimeout(() => this.attempts.delete(id), windowMs);
            this.attempts.set(id, { count: 1, resetAt: now + windowMs, timerId });
            return true;
        }

        if (record.count >= maxAttempts) return false;

        record.count++;
        return true;
    }

    reset(id: string): void {
        const record = this.attempts.get(id);
        if (record) {
            clearTimeout(record.timerId);
            this.attempts.delete(id);
        }
    }
}

/**
 * Minimal API Router
 */
export class ApiRouter {
    private routes: Route[] = [];
    private streams = new Set<ServerResponse>(); // Open SSE responses
    public limiter = new RateLimiter();

    /**
     * Add route
     */
    private add(method: string, path: string, handler: Handler): void {
        this.routes.push({ method, path, handler });
    }

    /**
     *  Process Data to string
     */
    private normalizeData(data?: object | string): string | undefined {
        return typeof data === 'string' || data === undefined ? data : JSON.stringify(data)
    }

    /**
     * Route methods
     */
    get(path: string, handler: Handler): void {
        this.add('GET', path, handler);
    }

    post(path: string, handler: Handler): void {
        this.add('POST', path, handler);
    }

    put(path: string, handler: Handler): void {
        this.add('PUT', path, handler);
    }

    delete(path: string, handler: Handler): void {
        this.add('DELETE', path, handler);
    }

    options(path: string, handler: Handler): void {
        this.add('OPTIONS', path, handler);
    }

    /**
     * Check if a route is registered for path (any method)
     */
    has(path: string): boolean {
        return this.routes.some((route) => route.path === path);
    }

    /**
     * Parse JSON body
     */
    async parseBody<T = unknown>(req: IncomingMessage): Promise<T> {
        return new Promise<T>((resolve, reject) => {
            // Body already read (by a hook or a previous call): 'end' won't fire again
            if (req.readableEnded) {
                reject(new Error('Request body already consumed'));
                return;
            }
            // Collect raw bytes and decode once: multi-byte chars may be split across chunks
            const chunks: Buffer[] = [];
            req.on('data', (chunk: Buffer | string) => chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk));
            req.on('error', reject); // aborted request: settle instead of hanging
            req.on('end', () => {
                try {
                    const body = Buffer.concat(chunks).toString('utf8');
                    resolve(body ? JSON.parse(body) : {});
                } catch (error) {
                    reject(error);
                }
            });
        });
    }

    /**
     * Required query parameters; if any missing — respond 400 {error:'<names> required'} and return null
     * Handler side: const q = api.requireQuery(res, url, 'a', 'b'); if (!q) return; // q.a, q.b
     */
    requireQuery<K extends string>(res: ServerResponse, url: URL, ...names: K[]): Record<K, string> | null {
        const missing = names.filter((n) => !url.searchParams.get(n));
        if (missing.length) {
            this.json(res, { error: `${missing.join(', ')} required` }, 400);
            return null;
        }
        return Object.fromEntries(names.map((n) => [n, url.searchParams.get(n)!])) as Record<K, string>;
    }

    /**
     * Send JSON response
     */
    json(res: ServerResponse, data?: object | string, status: number = 200, headers?: Record<string, string>): void {
        res.writeHead(status, { 'Content-Type': 'application/json', ...headers });
        const normalizedData = this.normalizeData(data)
        res.end(normalizedData);
    }

    /**
     * Send compressed JSON response
     */
    async jsonZip(req: IncomingMessage, res: ServerResponse, data?: object | string, status: number = 200, headers?: Record<string, string>): Promise<void> {
        const normalizedData = this.normalizeData(data);
        const encoding = normalizedData ? getEncoding(req) : null;
        const body = encoding && normalizedData ? await compressors[encoding](Buffer.from(normalizedData)) : normalizedData;

        const responseHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
        if (encoding) responseHeaders['Content-Encoding'] = encoding;
        // Caller headers override the defaults, except Vary (any case): body depends on Accept-Encoding,
        // so Vary merges it with the caller's and a hook's values
        let callerVary: string | undefined;
        for (const [name, value] of Object.entries(headers ?? {})) {
            if (name.toLowerCase() === 'vary') callerVary = value;
            else responseHeaders[name] = value;
        }
        responseHeaders['Vary'] = varyWithEncoding(res.getHeader('Vary'), callerVary);

        res.writeHead(status, responseHeaders);
        res.end(body);
    }

    /**
     * Get Basic Auth credentials
     */
    basicAuth(req: IncomingMessage): { user: string; password: string } | null {
        const auth = req.headers.authorization;
        if (!auth || !auth.startsWith('Basic ')) return null;

        const credentials = Buffer.from(auth.slice(6), 'base64').toString();
        // Split at the first colon only: the password may contain ':' (RFC 7617)
        const colon = credentials.indexOf(':');
        const user = colon === -1 ? credentials : credentials.slice(0, colon);
        const password = colon === -1 ? '' : credentials.slice(colon + 1);

        return { user, password };
    }

    /**
     * Get Bearer token
     */
    bearerAuth(req: IncomingMessage): string | null {
        const auth = req.headers.authorization;
        if (!auth || !auth.startsWith('Bearer ')) return null;

        return auth.slice(7);
    }

    /**
     * Send 401 Unauthorized
     */
    unauthorized(res: ServerResponse, realm?: string, data?: any): void {
        const headers: Record<string, string> = {}

        if (realm) {
            headers['WWW-Authenticate'] = `Basic realm="${realm}"`;
        }

        this.json(res, data ?? { error: 'Unauthorized' }, 401, headers)
    }

    /**
     * Setup SSE connection
     */
    sse(res: ServerResponse): {
        send: (event: string, data: any, id?: string) => void;
        heartbeat: () => void;
        close: () => void;
    } {
        res.writeHead(200, {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            'Connection': 'keep-alive',
        });

        // Track while open, so shutdown can close it (see closeStreams)
        this.streams.add(res);
        res.on('close', () => this.streams.delete(res));

        return {
            send: (event: string, data: object | string, id?: string): void => {
                if (!res.writable) return;

                if (id) res.write(`id: ${id}\n`);
                res.write(`event: ${event}\n`);
                const normalizedData = this.normalizeData(data)
                res.write(`data: ${normalizedData}\n\n`);
            },
            heartbeat: (): void => {
                if (res.writable) res.write(':heartbeat\n\n');
            },
            close: (): void => {
                if (res.writable) res.end();
            }
        }
    }

    /**
     * Close all open SSE connections (streams never end by themselves, so graceful shutdown would wait forever)
     * Closed outright: a client that stopped reading would never let a graceful end finish; EventSource reconnects
     */
    closeStreams(): void {
        for (const res of this.streams) res.destroy();
    }

    /**
     * Handle request
     */
    async handle(req: IncomingMessage, res: ServerResponse, url: URL): Promise<void> {
        const method = req.method || 'GET';
        const path = url.pathname;

        // Find matching route
        for (const route of this.routes) {
            if (route.method === method && route.path === path) {
                // Route found
                try {
                    await route.handler(req, res, url);
                } catch (error) {
                    // Response already underway: rethrow so the server logs the real error and aborts it
                    if (res.headersSent) throw error;
                    this.json(res, { error: 'INTERNAL SERVER ERROR' }, 500);
                    if (process.env.DEBUG) {
                        console.error('Route error:', error);
                    }
                }
                return;
            }
        }
        // Route not found
        this.json(res, { error: 'Not found' }, 404)
    }
}

// Create router instance
export const api = new ApiRouter();
