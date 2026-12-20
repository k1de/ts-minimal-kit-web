// One TypeScript watcher. Track outputs across source renames for clean.
import { spawn } from 'node:child_process';
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { relative, sep } from 'node:path';
import { createInterface } from 'node:readline';
import { fingerprint, folders, manifest, readOutputs, root } from './outputs.mjs';

const flags = process.argv.slice(2);
const projects = Object.hasOwn(folders, flags[0]) ? [flags.shift()] : Object.keys(folders);
const configs = projects.map(name => 'tsconfig.' + name + '.json');
// Give tsc the physical project root but preserve symlinks inside output paths for fingerprint().
const compiler = spawn(process.execPath, [
    'node_modules/typescript/bin/tsc', '-b', ...configs, '--listEmittedFiles', '--preserveWatchOutput', ...flags,
], { cwd: root, env: { ...process.env, PWD: root }, stdio: ['inherit', 'pipe', 'inherit'] });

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
    const path = relative(root, line.slice(8)).split(sep).join('/');
    const project = projects.find(name => path.startsWith(folders[name] + '/'));
    if (!project) continue;
    const hash = fingerprint(path);
    if (!hash) continue;
    const file = manifest(project);
    if (!pending.has(file)) pending.set(file, {});
    pending.get(file)[path] = hash;
}
save();
