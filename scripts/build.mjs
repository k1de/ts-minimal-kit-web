// One TypeScript watcher. Track outputs across source renames for clean.
import { spawn } from 'node:child_process';
import { mkdirSync, realpathSync, renameSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, sep } from 'node:path';
import { createInterface } from 'node:readline';
import { fingerprint, folders, manifest, readOutputs, root } from './outputs.mjs';

const flags = process.argv.slice(2);
const projects = Object.hasOwn(folders, flags[0]) ? [flags.shift()] : Object.keys(folders);
const configs = projects.map(name => 'tsconfig.' + name + '.json');
const compiler = spawn(process.execPath, [
    'node_modules/typescript/bin/tsc', '-b', ...configs, '--listEmittedFiles', '--preserveWatchOutput', ...flags,
], { stdio: ['inherit', 'pipe', 'inherit'] });

for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => compiler.kill(signal));
compiler.on('close', (code, signal) => { process.exitCode = code ?? (signal === 'SIGINT' ? 130 : 1); });

const pending = new Map();
function save() {
    for (const [file, changes] of pending) {
        const temp = file + '.' + process.pid;
        mkdirSync('.tmp', { recursive: true });
        writeFileSync(temp, JSON.stringify({ ...readOutputs(file), ...changes }));
        renameSync(temp, file);
    }
    pending.clear();
}

for await (const line of createInterface({ input: compiler.stdout })) {
    if (!line.startsWith('TSFILE: ')) {
        save();
        console.log(line);
        continue;
    }
    // Resolve the folder only: fingerprint() must still see a symlinked file as one
    const emitted = line.slice(8);
    let path;
    try {
        path = relative(root, join(realpathSync(dirname(emitted)), basename(emitted))).split(sep).join('/');
    } catch {
        continue;
    }
    const project = projects.find(name => path.startsWith(folders[name] + '/'));
    if (!project) continue;
    const hash = fingerprint(path);
    if (!hash) continue;
    const file = manifest(project);
    if (!pending.has(file)) pending.set(file, {});
    pending.get(file)[path] = hash;
}
save();
