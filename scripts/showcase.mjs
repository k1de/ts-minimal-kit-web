// Independent SHOWCASE build and a portable, offline copy.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => readFileSync(root + file, 'utf8');
const out = '.tmp/showcase/';
execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', '-p', 'tsconfig.showcase.json'], {
    cwd: root, stdio: 'inherit',
});

const html = read('public/index.html').replace('src="index.js"', 'src="SHOWCASE.js"');
writeFileSync(root + out + 'index.html', html);
let offline = html;
for (const file of ['styles.css', 'utils.css']) {
    const css = read('public/' + file);
    writeFileSync(root + out + file, css);
    offline = offline.replace(`<link rel="stylesheet" href="${file}">`, () => `<style id="${file}">${css}</style>`);
}

// The demo uses these three local modules only. Fail if an unhandled import remains.
const script = ['static/client', 'static/sound', 'SHOWCASE'].map(file => read(out + file + '.js')
    .replace(/^import \{.*?\} from '\.\/static\/(client|sound)\.js';$/gm, '')
    .replace(/^export \{[^}]*\};?$/gm, '')).join('\n');
new Script(script);
offline = offline.replace('<script type="module" src="SHOWCASE.js"></script>',
    () => '<script type="module">' + script.replaceAll('</script', '<\\/script') + '</script>');
writeFileSync(root + out + 'offline.html', offline);
console.log('SHOWCASE → .tmp/showcase/ (offline.html for standalone use)');
