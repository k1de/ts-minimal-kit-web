import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

test('clean removes recorded outputs and keeps manual files and edits', t => {
    const cwd = mkdtempSync(join(tmpdir(), 'kit-clean-'));
    t.after(() => rmSync(cwd, { force: true, recursive: true }));
    const write = (file, data) => writeFileSync(join(cwd, file), data);
    for (const dir of ['public', 'dist', '.tmp/showcase', '.tmp/test']) mkdirSync(join(cwd, dir), { recursive: true });

    const hash = createHash('sha256').update('compiled').digest('hex');
    write('.tmp/client.outputs.json', JSON.stringify({ 'public/old.js': hash, 'public/edited.js': hash }));
    write('.tmp/server.outputs.json', JSON.stringify({ 'dist/old.d.ts.map': hash }));
    write('public/old.js', 'compiled');
    write('dist/old.d.ts.map', 'compiled');
    write('public/edited.js', 'edited');
    write('public/manual.js', 'compiled');
    write('.tmp/other', 'keep');

    const script = fileURLToPath(new URL('../clean.mjs', import.meta.url));
    for (let i = 0; i < 2; i++) execFileSync(process.execPath, [script], { cwd });
    for (const file of ['public/old.js', 'dist/old.d.ts.map', '.tmp/showcase', '.tmp/test']) {
        assert.equal(existsSync(join(cwd, file)), false, file);
    }
    assert.equal(readFileSync(join(cwd, 'public/edited.js'), 'utf8'), 'edited');
    assert.equal(readFileSync(join(cwd, 'public/manual.js'), 'utf8'), 'compiled');
    assert.equal(readFileSync(join(cwd, '.tmp/other'), 'utf8'), 'keep');
});
