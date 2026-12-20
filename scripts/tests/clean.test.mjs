import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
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

test('build tracks a linked project but clean never follows links inside public', t => {
    const dir = mkdtempSync(join(tmpdir(), 'kit-linked-'));
    t.after(() => rmSync(dir, { force: true, recursive: true }));
    const root = join(dir, 'project');
    const cwd = join(dir, 'alias');
    const link = (target, path) => symlinkSync(target, path, process.platform === 'win32' ? 'junction' : 'dir');
    const run = (name, ...args) => execFileSync(process.execPath, [
        fileURLToPath(new URL('../' + name + '.mjs', import.meta.url)), ...args,
    ], { cwd, env: { ...process.env, PWD: cwd } });

    mkdirSync(join(root, 'src/linked'), { recursive: true });
    mkdirSync(join(root, 'public/local'), { recursive: true });
    link(root, cwd);
    link(fileURLToPath(new URL('../../node_modules', import.meta.url)), join(root, 'node_modules'));
    link(join(root, 'public/local'), join(root, 'public/linked'));
    writeFileSync(join(root, 'tsconfig.client.json'), JSON.stringify({
        compilerOptions: {
            rootDir: 'src', outDir: 'public', tsBuildInfoFile: '.tmp/client.tsbuildinfo', types: [], skipLibCheck: true,
        },
        include: ['src/**/*.ts'],
    }));
    writeFileSync(join(root, 'src/index.ts'), 'export const a = 1;');
    writeFileSync(join(root, 'src/linked/keep.ts'), 'export const b = 2;');
    run('build', 'client');
    const outputs = JSON.parse(readFileSync(join(root, '.tmp/client.outputs.json'), 'utf8'));
    assert.deepEqual(Object.keys(outputs), ['public/index.js']);
    run('clean');
    assert.ok(!existsSync(join(root, 'public/index.js')));
    assert.ok(existsSync(join(root, 'public/local/keep.js')));
});
