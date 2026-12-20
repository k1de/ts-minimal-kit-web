import { lstatSync, rmSync } from 'node:fs';
import { fingerprint, folders, manifest, readOutputs } from './outputs.mjs';

if (lstatSync('.tmp', { throwIfNoEntry: false })?.isSymbolicLink()) throw new Error('Expected a local .tmp directory');

for (const project of Object.keys(folders)) {
    const record = manifest(project);
    for (const [file, hash] of Object.entries(readOutputs(record))) {
        if (!file.startsWith(folders[project] + '/')) continue;
        const current = fingerprint(file);
        if (current && current === hash) rmSync(file);
        else if (current) console.log('Kept modified file:', file);
    }
    rmSync(record, { force: true });
    rmSync('.tmp/' + project + '.tsbuildinfo', { force: true });
}
rmSync('.tmp/showcase.tsbuildinfo', { force: true });
for (const dir of ['.tmp/test', '.tmp/showcase']) rmSync(dir, { recursive: true, force: true });
