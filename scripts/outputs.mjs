import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';

// Separate records let the two independent watchers run concurrently.
export const folders = { client: 'public', server: 'dist' };
export const manifest = project => '.tmp/' + project + '.outputs.json';
export const readOutputs = file => existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
// Physical project path: the cwd or tsc's reported paths may go through a symlink or junction.
export const root = realpathSync('.');

// Skip unrelated files, symlinks and paths outside the output directory.
export function fingerprint(file) {
    if (!/^(public|dist)\/.+\.(?:js|d\.ts)(?:\.map)?$/.test(file) || file.split('/').includes('..') || file.includes('\\')) return;
    if (!lstatSync(file, { throwIfNoEntry: false })?.isFile() || realpathSync(file) !== resolve(root, file)) return;
    return createHash('sha256').update(readFileSync(file)).digest('hex');
}
