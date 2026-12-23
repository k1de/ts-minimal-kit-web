// api.ts - Minimal API Router (static file)

import type { IncomingMessage, ServerResponse } from 'node:http';
import { compressors, getEncoding, varyWithEncoding } from './compress.js';

export type Handler = (req: IncomingMessage, res: ServerResponse, url: URL) => void | Promise<void>;

class BodyError extends Error {
    constructor(readonly status: 400 | 413, message: string) {
        super(message);
    }
}

interface RouteOptions {
    /** Open the route to pages of other sites: answers CORS, lifts the CSRF check */
    crossSite?: boolean;
}

interface Route extends RouteOptions {
    method: string;
    path: string;
    handler: Handler;
}

/** A write a browser sends from another site (CSRF): Fetch Metadata, or Origin in browsers without it */
function isCrossSiteWrite(req: IncomingMessage): boolean {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method ?? 'GET')) return false;
    const site = req.headers['sec-fetch-site'];
    if (site) return site === 'cross-site';
    const origin = req.headers.origin;
    if (origin === undefined) return false; // Not a browser: curl, server-to-server
    try {
        // Parse Host with the origin's scheme: both drop its default port (:443, :80) and lowercase the name
        const source = new URL(origin);
        return source.host !== new URL(`${source.protocol}//${req.headers.host}`).host;
    } catch {
        return true; // Opaque origin "null": sandboxed frames, local files
    }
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
    public bodyLimit = 1024 * 1024;

    /**
     * Add route
     */
    private add(method: string, path: string, handler: Handler, options?: RouteOptions): void {
        this.routes.push({ ...options, method, path, handler });
    }

    /**
     *  Process Data to string
     */
    private normalizeData(data?: object | string): string | undefined {
        return typeof data === 'string' || data === undefined ? data : JSON.stringify(data);
    }

    /**
     * Route methods
     */
    get(path: string, handler: Handler, options?: RouteOptions): void {
        this.add('GET', path, handler, options);
    }

    post(path: string, handler: Handler, options?: RouteOptions): void {
        this.add('POST', path, handler, options);
    }

    put(path: string, handler: Handler, options?: RouteOptions): void {
        this.add('PUT', path, handler, options);
    }

    delete(path: string, handler: Handler, options?: RouteOptions): void {
        this.add('DELETE', path, handler, options);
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

    /** Limit raw bytes and decode once, even when a UTF-8 character spans chunks. */
    async parseBody<T = unknown>(req: IncomingMessage, limit = this.bodyLimit): Promise<T> {
        if (!Number.isSafeInteger(limit) || limit < 0) throw new RangeError('Invalid body limit');
        if (req.readableEnded) throw new Error('Request body already read');
        if (req.destroyed) throw new BodyError(400, 'Incomplete request body');
        return new Promise<T>((resolve, reject) => {
            const chunks: Buffer[] = [];
            let size = 0;
            const tooLarge = () => {
                chunks.length = 0;
                req.off('data', read);
                req.off('end', finish);
                req.resume();
                reject(new BodyError(413, 'Request body too large'));
            };
            const read = (chunk: Buffer | string) => {
                const bytes = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
                size += bytes.length;
                if (size > limit) return tooLarge();
                chunks.push(bytes);
            };
            const finish = () => {
                try {
                    const body = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks));
                    resolve(body ? JSON.parse(body) : {});
                } catch {
                    reject(new BodyError(400, 'Invalid JSON'));
                }
            };
            req.once('close', () => {
                if (!req.readableEnded) reject(new BodyError(400, 'Incomplete request body'));
            });
            if (Number(req.headers['content-length']) > limit) return tooLarge();
            req.once('end', finish);
            req.on('data', read);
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
        const normalizedData = this.normalizeData(data);
        res.writeHead(status, { 'Content-Type': 'application/json', ...headers });
        res.end(normalizedData);
    }

    /**
     * Send compressed JSON response
     */
    async jsonZip(
        req: IncomingMessage,
        res: ServerResponse,
        data?: object | string,
        status: number = 200,
        headers?: Record<string, string>
    ): Promise<void> {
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
    unauthorized(res: ServerResponse, realm?: string, data?: object | string): void {
        const headers: Record<string, string> = {};

        if (realm) {
            headers['WWW-Authenticate'] = `Basic realm="${realm}"`;
        }

        this.json(res, data ?? { error: 'Unauthorized' }, 401, headers);
    }

    /**
     * Setup SSE connection
     */
    sse(res: ServerResponse): {
        send: (event: string, data: object | string, id?: string) => void;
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

        const open = () => !res.writableEnded && !res.destroyed; // Until close() or the client leaves

        return {
            send: (event: string, data: object | string, id?: string): void => {
                if (!open()) return;

                if (/[\r\n]/.test(event) || /[\r\n\0]/.test(id ?? '')) throw new TypeError('Invalid SSE metadata');
                const lines = (this.normalizeData(data) ?? '').split(/\r\n|\r|\n/);
                if (id !== undefined) res.write(`id: ${id}\n`);
                res.write(`event: ${event}\n`);
                for (const line of lines) res.write(`data: ${line}\n`);
                res.write('\n');
            },
            heartbeat: (): void => {
                if (open()) res.write(':heartbeat\n\n');
            },
            close: (): void => {
                if (open()) res.end();
            },
        };
    }

    /**
     * Close all open SSE connections (streams never end by themselves, so graceful shutdown would wait forever)
     * Closed outright: a client that stopped reading would never let a graceful end finish; EventSource reconnects
     */
    closeStreams(): void {
        for (const res of this.streams) res.destroy();
    }

    /**
     * Answer CORS for any site, unless a before hook has named one
     */
    private allowAnySite(res: ServerResponse): void {
        if (!res.hasHeader('Access-Control-Allow-Origin')) res.setHeader('Access-Control-Allow-Origin', '*');
    }

    /**
     * Handle request
     */
    async handle(req: IncomingMessage, res: ServerResponse, url: URL): Promise<void> {
        const method = req.method || 'GET';
        const find = (method: string) => this.routes.find((route) => route.method === method && route.path === url.pathname);
        const route = find(method);

        if (!route) {
            // Preflight: a browser asks before sending JSON or custom headers to another site
            const asked = method === 'OPTIONS' ? req.headers['access-control-request-method'] : undefined;
            if (asked && find(asked)?.crossSite) {
                this.allowAnySite(res);
                res.writeHead(204, {
                    'Access-Control-Allow-Methods': asked,
                    'Access-Control-Allow-Headers': req.headers['access-control-request-headers'] ?? '',
                });
                res.end();
                return;
            }
            this.json(res, { error: 'Not found' }, 404);
            return;
        }

        if (route.crossSite) {
            this.allowAnySite(res);
        } else if (isCrossSiteWrite(req)) {
            this.json(res, { error: 'Cross-site request blocked' }, 403);
            return;
        }

        try {
            await route.handler(req, res, url);
        } catch (error) {
            // Response already underway: rethrow so the server logs the real error and aborts it
            if (res.headersSent) throw error;
            if (error instanceof BodyError) {
                this.json(res, { error: error.message }, error.status);
                return;
            }
            this.json(res, { error: 'INTERNAL SERVER ERROR' }, 500);
            console.error('Route error:', error);
        }
    }
}

// Create router instance
export const api = new ApiRouter();
