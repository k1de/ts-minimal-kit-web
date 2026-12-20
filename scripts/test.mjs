import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';

function run(...args) {
    execFileSync(process.execPath, args, { stdio: 'inherit' });
}

const tsc = 'node_modules/typescript/bin/tsc';
for (const project of ['client', 'server']) {
    run(tsc, '-p', 'tsconfig.' + project + '.json', '--outDir', '.tmp/test/' + project);
}
const tests = 'scripts/tests/';
run(tsc, '-p', tests + 'tsconfig.json');
run('--test', ...readdirSync(tests).filter(file => file.endsWith('.test.mjs')).map(file => tests + file));
