// compress.ts - Compression utilities (static file)

import type { IncomingMessage } from 'node:http';
import { promisify } from 'node:util';
import { gzip, deflate, brotliCompress, constants } from 'node:zlib';

const gzipAsync = promisify(gzip);
const deflateAsync = promisify(deflate);
const brotliAsync = promisify(brotliCompress);

/** On-the-fly compression levels; tune from app code, e.g. compression.brotli = 9 */
export const compression = {
    /** Brotli quality 0-11 (q5+ ~2x slower for little gain on real data; 11 only suits pre-compressed static) */
    brotli: 4,
    /** Gzip level 1-9 */
    gzip: 4,
    /** Deflate level 1-9 */
    deflate: 4,
};

export const compressors = {
    br: (buf: Buffer): Promise<Buffer> =>
        brotliAsync(buf, {
            params: {
                [constants.BROTLI_PARAM_QUALITY]: compression.brotli,
                [constants.BROTLI_PARAM_SIZE_HINT]: buf.length,
            },
        }),
    gzip: (buf: Buffer): Promise<Buffer> => gzipAsync(buf, { level: compression.gzip }),
    deflate: (buf: Buffer): Promise<Buffer> => deflateAsync(buf, { level: compression.deflate }),
};

export const compressibleTypes = new Set([
    '.html', '.htm', '.css',
    '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.json', '.map', '.webmanifest',
    '.svg', '.xml', '.md', '.csv', '.yaml', '.yml',
    '.txt', '.ini', '.conf', '.cfg',
]);

export function getEncoding(req: IncomingMessage): keyof typeof compressors | null {
    const weights = new Map<string, number>();
    for (const entry of (req.headers['accept-encoding'] ?? '').toLowerCase().split(',')) {
        const [name, ...params] = entry.split(';').map((part) => part.trim());
        if (!name) continue;
        const q = /^q\s*=\s*(0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/.exec(params.join(';'));
        weights.set(name, params.length ? Number(q?.[1] ?? 0) : 1);
    }
    let best: keyof typeof compressors | null = null;
    let score = 0;
    for (const name of ['br', 'gzip', 'deflate'] as const) {
        const q = weights.get(name) ?? weights.get('*') ?? 0;
        if (q > score) {
            best = name;
            score = q;
        }
    }
    return (weights.get('identity') ?? 0) > score ? null : best;
}

/** Vary for a compressible response: merges values already set (e.g. `Origin` from a hook), adds Accept-Encoding; `*` wins */
export function varyWithEncoding(...values: (number | string | string[] | undefined)[]): string {
    const names = new Map<string, string>(); // lowercase -> as given (header names are case-insensitive)
    for (const value of values.flat()) {
        for (const token of String(value ?? '').split(',')) {
            const name = token.trim();
            if (name && !names.has(name.toLowerCase())) names.set(name.toLowerCase(), name);
        }
    }
    if (names.has('*')) return '*';
    if (!names.has('accept-encoding')) names.set('accept-encoding', 'Accept-Encoding');
    return [...names.values()].join(', ');
}
