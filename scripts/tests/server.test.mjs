import assert from 'node:assert/strict';
import test from 'node:test';
import { spawn } from 'node:child_process';
import { Readable } from 'node:stream';
import { EventEmitter } from 'node:events';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer, get as httpGet } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { ApiRouter } from '../../.tmp/test/server/static/api.js';
import { getEncoding, varyWithEncoding } from '../../.tmp/test/server/static/compress.js';

function request(chunks, headers = {}) {
    return Object.assign(Readable.from(chunks), { method: 'POST', headers });
}

function response() {
    return Object.assign(new EventEmitter(), {
        writable: true, text: '',
        writeHead(status) { this.statusCode = status; },
        write(text) { this.text += text; },
        end(text = '') { this.text += text; this.writable = false; this.emit('close'); },
    });
}

test('invalid request JSON is 400, large bodies 413, handler errors 500', async () => {
    const api = new ApiRouter();
    api.bodyLimit = 8;
    api.post('/json', async (req, res) => api.json(res, { data: await api.parseBody(req) }));
    api.post('/failure', () => { throw new SyntaxError('application error'); });
    const body = Buffer.from('"пр"');
    for (const [req, status, path = 'json'] of [
        [request([body.subarray(0, 2), body.subarray(2)]), 200],
        [request(['{']), 400],
        [request([Buffer.from([0xff])]), 400],
        [request(['1234', '56789']), 413],
        [request([], { 'content-length': '9' }), 413],
        [request([]), 500, 'failure'],
    ]) {
        const res = response();
        await api.handle(req, res, new URL('http://localhost/' + path));
        assert.equal(res.statusCode, status);
        if (status === 200) assert.deepEqual(JSON.parse(res.text), { data: 'пр' });
    }
    assert.equal(await api.parseBody(request(['12345678'])), 12345678);
    assert.equal(await api.parseBody(request(['123456789']), 9), 123456789);
});

test('writes that browsers send from other sites are 403 unless allowed', async () => {
    const api = new ApiRouter();
    api.post('/save', (_req, res) => api.json(res, { ok: true }));
    api.get('/read', (_req, res) => api.json(res, { ok: true }));
    const status = async (method, path, headers = {}) => {
        const req = Object.assign(request([], { host: 'app.test', ...headers }), { method });
        const res = response();
        await api.handle(req, res, new URL('http://app.test/' + path));
        return res.statusCode;
    };
    assert.equal(await status('POST', 'save', { 'sec-fetch-site': 'cross-site' }), 403);
    assert.equal(await status('POST', 'save', { 'sec-fetch-site': 'same-origin' }), 200);
    assert.equal(await status('POST', 'save', { 'sec-fetch-site': 'same-site' }), 200);
    assert.equal(await status('POST', 'save', { origin: 'https://evil.test' }), 403); // Browsers without Fetch Metadata
    assert.equal(await status('POST', 'save', { origin: 'null' }), 403);
    assert.equal(await status('POST', 'save', { origin: 'http://app.test' }), 200);
    assert.equal(await status('POST', 'save', { origin: 'https://app.test', host: 'app.test:443' }), 200); // Default ports
    assert.equal(await status('POST', 'save', { origin: 'http://App.test', host: 'APP.TEST:80' }), 200);
    assert.equal(await status('POST', 'save'), 200); // curl, server-to-server
    assert.equal(await status('GET', 'read', { 'sec-fetch-site': 'cross-site' }), 200);
    api.allowCrossSite = true;
    assert.equal(await status('POST', 'save', { 'sec-fetch-site': 'cross-site' }), 200);
});

test('static files: allowed hosts on loopback, hidden files and symlinks out of public', async t => {
    const dir = mkdtempSync(join(tmpdir(), 'kit-static-'));
    const link = (target, path) => symlinkSync(target, path, process.platform === 'win32' ? 'junction' : 'dir');
    for (const folder of ['public/.well-known', 'public/.private', 'public/sub', 'outside']) mkdirSync(join(dir, folder), { recursive: true });
    writeFileSync(join(dir, 'public/.private/key.txt'), 'secret');
    link(join(dir, 'public/.private'), join(dir, 'public/conf')); // Ordinary name, hidden target
    writeFileSync(join(dir, 'public/index.html'), 'home');
    writeFileSync(join(dir, 'public/.env'), 'secret');
    writeFileSync(join(dir, 'public/.well-known/security.txt'), 'contact');
    writeFileSync(join(dir, 'public/sub/page.txt'), 'page');
    writeFileSync(join(dir, 'outside/secret.txt'), 'secret');
    link(join(dir, 'outside'), join(dir, 'public/linked'));
    link(join(dir, 'public/sub'), join(dir, 'public/alias'));

    const port = await new Promise(done => {
        const probe = createServer().listen(0, '127.0.0.1', () => {
            const { port } = probe.address();
            probe.close(() => done(port));
        });
    });
    const app = fileURLToPath(new URL('../../.tmp/test/server/app.js', import.meta.url));
    const server = spawn(process.execPath, [app, '--port', String(port), '--host', '127.0.0.1',
        '--public', join(dir, 'public'), '--allowed-hosts', 'App.test'], { stdio: 'ignore' });
    t.after(() => { server.kill(); rmSync(dir, { force: true, recursive: true }); });

    const get = (path, host = '127.0.0.1:' + port) => new Promise((done, fail) => {
        httpGet({ host: '127.0.0.1', port, path, headers: { host } }, res => {
            let body = '';
            res.on('data', chunk => body += chunk).on('end', () => done([res.statusCode, body]));
        }).on('error', fail);
    });
    for (let i = 0; i < 50 && !(await get('/').catch(() => null)); i++) await new Promise(done => setTimeout(done, 100));

    assert.deepEqual(await get('/'), [200, 'home']);
    assert.deepEqual(await get('/', 'localhost:' + port), [200, 'home']);
    assert.deepEqual(await get('/', 'app.test'), [200, 'home']);
    assert.equal((await get('/', 'evil.test:' + port))[0], 403); // DNS rebinding
    assert.equal((await get('/api/health', 'evil.test'))[0], 403);
    assert.equal((await get('/.env'))[0], 404);
    assert.deepEqual(await get('/.well-known/security.txt'), [200, 'contact']);
    assert.equal((await get('/linked/secret.txt'))[0], 404);
    assert.equal((await get('/conf/key.txt'))[0], 404);
    assert.deepEqual(await get('/alias/page.txt'), [200, 'page']);
});

test('compression honors q, case, explicit exclusion, wildcard and Vary', () => {
    const choose = encodings => getEncoding(request([], { 'accept-encoding': encodings }));
    assert.equal(choose('br;q=0, gzip;q=1'), 'gzip');
    assert.equal(choose('gzip, br'), 'br');
    assert.equal(choose('GZIP; q=0.1, deflate;q=0.9'), 'deflate');
    assert.equal(choose('br;q=0, *;q=1'), 'gzip');
    assert.equal(choose('deflate;q=0.8, identity;q=1'), null);
    assert.equal(choose('zebra, gzip;q=0'), null);
    assert.equal(varyWithEncoding('Origin', 'origin, User-Agent'), 'Origin, User-Agent, Accept-Encoding');
});

test('JSON and compressed JSON share payloads and keep Vary from hooks', async () => {
    const api = new ApiRouter();
    const req = request([], { 'accept-encoding': 'gzip' });
    for (const data of [{ message: 'Привет' }, [1, 2], '{"ok":false}']) {
        const plain = response();
        api.json(plain, data);
        assert.deepEqual(JSON.parse(plain.text), typeof data === 'string' ? { ok: false } : data);
        const zipped = {
            getHeader: name => name === 'Vary' ? 'Origin' : undefined,
            writeHead(status, headers) {
                assert.equal(status, 201);
                assert.equal(headers['Content-Encoding'], 'gzip');
                assert.equal(headers.Vary, 'Origin, User-Agent, Accept-Encoding');
            },
            end(body) { this.body = body; },
        };
        await api.jsonZip(req, zipped, data, 201, { vary: 'User-Agent' });
        assert.equal(gunzipSync(zipped.body).toString(), plain.text);
    }
});

test('SSE emits one data field per line and checks metadata before writing', () => {
    const res = response();
    const stream = new ApiRouter().sse(res);
    assert.throws(() => stream.send('bad\nevent', 'X'), TypeError);
    assert.throws(() => stream.send('note', 'X', 'bad\rid'), TypeError);
    stream.send('note', 'a\r\nb\rc\n', '42');
    stream.close();
    assert.equal(res.text, 'id: 42\nevent: note\ndata: a\ndata: b\ndata: c\ndata: \n\n');
});
