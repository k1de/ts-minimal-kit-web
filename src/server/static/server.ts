// server.ts - Minimal static file server with API support (static file)

import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { promises as fs } from 'node:fs';
import { join, extname, relative, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { api } from './api.js';
import type { Handler } from './api.js';
import { compressors, compressibleTypes, getEncoding, varyWithEncoding } from './compress.js';

// CLI arguments (highest priority)
const { values: args } = parseArgs({
    options: {
        port: { type: 'string', short: 'p' },
        host: { type: 'string', short: 'h' },
        public: { type: 'string', short: 'd' },
        'allowed-hosts': { type: 'string' },
        'follow-symlinks': { type: 'boolean' },
    },
    strict: false,
});

// Configuration: CLI > ENV > defaults
const PORT = Number(args.port) || Number(process.env.PORT) || 3000;
const HOST = (typeof args.host === 'string' && args.host) || process.env.HOST || undefined;
const PUBLIC_DIR = resolve((typeof args.public === 'string' && args.public) || process.env.PUBLIC_DIR || 'public');
const FOLLOW_SYMLINKS = args['follow-symlinks'] === true || process.env.FOLLOW_SYMLINKS === '1';

// DNS rebinding: a loopback-only server answers to loopback names and the listed hosts (e.g. a domain behind a proxy)
const isLoopback = (host: string) => /^(localhost|127(\.\d+){3}|::1|\[::1\])$/.test(host) || host.endsWith('.localhost');
const ALLOWED_HOSTS = ((typeof args['allowed-hosts'] === 'string' && args['allowed-hosts']) || process.env.ALLOWED_HOSTS || '')
    .split(',').map((host) => host.trim().toLowerCase()).filter(Boolean);
const CHECK_HOST = (HOST !== undefined && isLoopback(HOST)) || ALLOWED_HOSTS.length > 0;
const hostAllowed = (url: URL) => !CHECK_HOST || isLoopback(url.hostname) || ALLOWED_HOSTS.includes(url.hostname);

const hooks = {
    before: [] as Handler[], // Pre-processing hooks
    after: [] as Handler[], // Post-processing hooks
};

// MIME types
const mimeTypes: Record<string, string> = {
    // Text
    '.html': 'text/html',
    '.htm': 'text/html',
    '.css': 'text/css',
    '.js': 'application/javascript',
    '.mjs': 'application/javascript',
    '.cjs': 'application/javascript',
    '.json': 'application/json',
    '.map': 'application/json',
    '.webmanifest': 'application/manifest+json',
    // Plain-text formats can't declare their own charset (unlike HTML/CSS), so declare UTF-8
    '.txt': 'text/plain; charset=utf-8',
    '.md': 'text/markdown; charset=utf-8',
    '.csv': 'text/csv; charset=utf-8',
    '.xml': 'application/xml',
    '.yaml': 'application/yaml',
    '.yml': 'application/yaml',
    // Images
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.webp': 'image/webp',
    '.avif': 'image/avif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    // Fonts
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    // Media
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.ogg': 'audio/ogg',
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    // Other
    '.wasm': 'application/wasm',
};

// Chars the URL parser percent-encodes in a path (WHATWG path percent-encode set):
// controls, space, " # < > ? ^ ` { }, DEL and every non-ASCII byte
const PATH_ENCODED = /[\x00-\x20"#<>?^`{}\x7F-\xFF]/;

// Decode %-escapes for the file lookup only if the parser itself could have produced them (uppercase hex,
// chars from PATH_ENCODED): then every file has a single spelling, the one before hooks see in url.pathname;
// any other escape (`%61dmin`, `%2F`, `%2B`, lowercase `%d0`...) or a stray '%' (`100%.txt`) keeps the path as is
function decodePath(pathname: string): string {
    const escapes = pathname.match(/%[0-9A-Fa-f]{2}/g) ?? [];
    const canonical = escapes.every(
        (escape) => escape === escape.toUpperCase() && PATH_ENCODED.test(String.fromCharCode(parseInt(escape.slice(1), 16)))
    );
    if (!canonical) {
        return pathname;
    }
    try {
        return decodeURIComponent(pathname);
    } catch {
        return pathname;
    }
}

// A path with a dot-named segment, URL or file system separators
const isHidden = (path: string) => path.split(/[\\/]/).some((part) => part.startsWith('.') && part !== '.well-known');

// Physical path of a file whose address spells every name as its folder does. macOS and Windows would also open
// `secret` as `Secret` or `ſecret`, past the hooks. Accents and `й` may be stored decomposed, that is the same name
async function exactPath(root: string, path: string): Promise<string> {
    let real = root;
    for (const name of path.split(sep)) {
        const next = await fs.realpath(join(real, name));
        // A symlink leads elsewhere, another spelling does too: only the folder tells them apart
        if (
            next !== join(real, name) &&
            !(await fs.readdir(real)).some((entry) => entry === name || entry.normalize() === name)
        ) {
            throw new Error('Not public');
        }
        real = next;
    }
    return real;
}

// Serve static files
async function serveStatic(req: IncomingMessage, res: ServerResponse, url: URL): Promise<void> {
    try {
        let pathname = decodePath(url.pathname);

        // Serve index.html for directory roots
        if (pathname.endsWith('/')) {
            pathname += 'index.html';
        }

        const filePath = join(PUBLIC_DIR, pathname);

        // Security: prevent directory traversal (require separator so siblings like `public-secret` don't match)
        if (filePath !== PUBLIC_DIR && !filePath.startsWith(PUBLIC_DIR + sep)) {
            res.writeHead(403, { 'Content-Type': 'text/plain' });
            res.end('403 Forbidden');
            return;
        }

        // Hidden files stay private (except .well-known) by the requested and the physical path,
        // so a symlink can lead neither into a hidden folder of the public directory nor, unless allowed, outside it
        const root = await fs.realpath(PUBLIC_DIR);
        const real = await exactPath(root, relative(PUBLIC_DIR, filePath));
        const inside = real.startsWith(root + sep);
        if (isHidden(pathname) || (inside ? isHidden(relative(root, real)) : !FOLLOW_SYMLINKS)) {
            throw new Error('Not public'); // Same 404 as a missing file
        }

        const ext = extname(filePath).toLowerCase(); // `PHOTO.JPG` is a .jpg too
        const contentType = mimeTypes[ext] || 'application/octet-stream';
        let content: Buffer = await fs.readFile(real);

        // Compress if supported (body then depends on Accept-Encoding, so caches must key on it)
        const compressible = compressibleTypes.has(ext);
        const encoding = compressible ? getEncoding(req) : null;
        const headers: Record<string, string> = { 'Content-Type': contentType };
        if (compressible) {
            headers['Vary'] = varyWithEncoding(res.getHeader('Vary'));
        }
        if (encoding) {
            content = await compressors[encoding](content);
            headers['Content-Encoding'] = encoding;
        }
        res.writeHead(200, headers);
        res.end(content);
    } catch {
        // Return proper 404 for missing (or unreadable) files
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('404 Not Found');
    }
}

// API request: `/api`, `/api/*` or a registered route under the `/api` prefix (e.g. `/apiv2/x`);
// unregistered paths like `/apix.html` stay static
function isApiPath(pathname: string): boolean {
    return pathname === '/api' || pathname.startsWith('/api/') || (pathname.startsWith('/api') && api.has(pathname));
}

// Run hooks safely (never throws)
// stopOnError: a throwing hook stops the chain and false is returned
async function runHooks(
    hooks: Handler[],
    req: IncomingMessage,
    res: ServerResponse,
    url: URL,
    stopOnError: boolean = false
): Promise<boolean> {
    for (const hook of hooks) {
        try {
            await hook(req, res, url);
        } catch (err) {
            console.error('Hook error:', err);
            if (stopOnError) {
                return false;
            }
        }
    }
    return true;
}

// Respond 500 (JSON for API, text otherwise); a response already underway can't change its status,
// so it is aborted for the client to see the failure (after hooks see statusCode 500)
function sendServerError(res: ServerResponse, isApi: boolean): void {
    if (res.writableEnded) {
        return;
    }
    if (!res.headersSent) {
        try {
            if (isApi) {
                api.json(res, { error: 'INTERNAL SERVER ERROR' }, 500);
            } else {
                res.writeHead(500, { 'Content-Type': 'text/plain' });
                res.end('500 Internal Server Error');
            }
            return;
        } catch {
            // e.g. an invalid statusMessage left by a hook: abort below
        }
    }
    res.statusCode = 500;
    res.destroy();
}

// Create HTTP server
const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
    // Unparsable URL (e.g. malformed Host header): 400 before any hook
    let url: URL;
    try {
        // Joined, not resolved: "//localhost/x" would otherwise bring a host of its own past the check below
        url = new URL(`http://${req.headers.host}${req.url}`);
        // Hooks see the same path as the file lookup, "/.//admin" is "/admin"
        url.pathname = url.pathname.replace(/\/{2,}/g, '/');
    } catch {
        res.writeHead(400, { 'Content-Type': 'text/plain' });
        res.end('400 Bad Request');
        return;
    }

    try {
        if (!hostAllowed(url)) {
            // DNS rebinding: another domain resolving to this loopback-only server
            res.writeHead(403, { 'Content-Type': 'text/plain' });
            res.end('403 Forbidden');
        } else if (!(await runHooks(hooks.before, req, res, url, true))) {
            // Before hooks: a throwing hook fails the request with 500, never lets it through
            sendServerError(res, isApiPath(url.pathname));
        } else if (res.writable && !res.headersSent) {
            // Main logic (routed after hooks, which may rewrite url.pathname)
            if (isApiPath(url.pathname)) {
                await api.handle(req, res, url);
            } else {
                await serveStatic(req, res, url);
            }
        }
    } catch (err) {
        console.error('Server error:', err);
        sendServerError(res, isApiPath(url.pathname));
    }

    // After hooks (always run once the URL is parsed, for logging/metrics)
    await runHooks(hooks.after, req, res, url);
});

// Start server
server.listen(PORT, HOST, () => {
    const host = !HOST ? 'localhost' : HOST.includes(':') && !HOST.startsWith('[') ? `[${HOST}]` : HOST;
    const dim = '\x1b[90m';
    const cyan = '\x1b[36m';
    const reset = '\x1b[0m';
    // Without --host the server is reachable from the network too, not only via localhost
    const notes = HOST ? [] : ['all network interfaces'];
    // Other hosts get a bare 403, so the allowed ones are named here
    if (CHECK_HOST) {
        const hosts = [...new Set(['localhost', ...ALLOWED_HOSTS])].join(', ');
        notes.push(`hosts: ${hosts}${ALLOWED_HOSTS.length ? '' : ', add others with --allowed-hosts'}`);
    }
    const scope = notes.length ? `  ${dim}(${notes.join('; ')})${reset}` : '';
    console.log(`
  ${dim}ts-minimal-kit-web${reset}

  ${cyan}➜${reset}  http://${host}:${PORT}${scope}
    `);
});

// Handle errors
server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`\n❌ Port ${PORT} is already in use.`);
        console.log('Try using a different port: PORT=3001 npm start\n');
    } else {
        console.error('Server error:', err);
    }
    process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('\nShutting down server...');
    server.close(() => {
        console.log('Server closed');
        process.exit(0);
    });
    // SSE streams never end by themselves and would keep close() waiting forever
    api.closeStreams();
});

export { server, hooks };
