import assert from 'node:assert/strict';
import test from 'node:test';
import { spawn } from 'node:child_process';
import { Readable } from 'node:stream';
import { EventEmitter } from 'node:events';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer, get as httpGet } from 'node:http';
import { connect } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliDecompressSync, gunzipSync, inflateSync } from 'node:zlib';
import { ApiRouter } from '../../.tmp/test/server/static/api.js';
import { getEncoding, varyWithEncoding } from '../../.tmp/test/server/static/compress.js';

function request(chunks, headers = {}) {
    return Object.assign(Readable.from(chunks), { method: 'POST', headers });
}

function response() {
    return Object.assign(new EventEmitter(), {
        writable: true, text: '', headers: {},
        setHeader(name, value) { this.headers[name] = value; },
        getHeader(name) { return this.headers[name]; },
        hasHeader(name) { return name in this.headers; },
        writeHead(status, headers) { this.statusCode = status; Object.assign(this.headers, headers); },
        write(text) { this.text += text; },
        end(text = '') { this.text += text; this.writable = false; this.emit('close'); },
    });
}

const compiled = path => new URL('../../.tmp/test/server/' + path, import.meta.url);

/** A real server process on a free port */
async function launch(t, file, ...flags) {
    const port = await new Promise(done => {
        const probe = createServer().listen(0, '127.0.0.1', () => {
            const { port } = probe.address();
            probe.close(() => done(port));
        });
    });
    const server = spawn(process.execPath, [file, '--port', String(port), '--host', '127.0.0.1', ...flags], { stdio: ['ignore', 'pipe', 'pipe'] });
    const output = [];
    const errors = [];
    server.stdout.on('data', chunk => output.push(chunk));
    server.stderr.on('data', chunk => errors.push(chunk));
    const stop = () => server.exitCode ?? new Promise(done => server.once('exit', done).kill());
    t.after(() => server.kill('SIGKILL'));
    const get = (path, host = '127.0.0.1:' + port) => new Promise((done, fail) => {
        httpGet({ host: '127.0.0.1', port, path, headers: { host } }, res => {
            let body = '';
            res.on('data', chunk => body += chunk).on('end', () => done([res.statusCode, body]));
        }).on('error', fail);
    });
    for (let i = 0; i < 50 && !(await get('/').catch(() => null)); i++) await new Promise(done => setTimeout(done, 100));
    return { get, stop, port, output, errors, url: 'http://127.0.0.1:' + port };
}

test('invalid request JSON is 400, large bodies 413, handler errors 500 and go to the console', async t => {
    const log = t.mock.method(console, 'error', () => {});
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
    assert.deepEqual(log.mock.calls.map(({ arguments: [, error] }) => error.message), ['application error']);
    assert.equal(await api.parseBody(request(['12345678'])), 12345678);
    assert.equal(await api.parseBody(request(['123456789']), 9), 123456789);
});

test('an upload the client breaks off is not a server error', async t => {
    const log = t.mock.method(console, 'error', () => {});
    const api = new ApiRouter();
    api.post('/json', async (req, res) => api.json(res, { data: await api.parseBody(req) }));
    api.post('/later', async (req, res) => {
        await new Promise(resolve => req.once('close', resolve)); // The client is gone before the body is read
        api.json(res, { data: await api.parseBody(req) });
    });
    for (const path of ['/json', '/later']) await t.test(path, async t => assert.equal(await new Promise(resolve => {
        const server = createServer((req, res) => {
            socket.destroy();
            api.handle(req, res, new URL('http://localhost' + path)).then(() => resolve(res.statusCode));
        });
        t.after(() => server.close());
        let socket;
        server.listen(0, '127.0.0.1', () => {
            socket = connect(server.address().port, '127.0.0.1');
            socket.write(`POST ${path} HTTP/1.1\r\nHost: localhost\r\nContent-Length: 100\r\n\r\npart`);
        });
    }), 400));
    assert.equal(log.mock.callCount(), 0);
});

test('every method: a write from another site needs a crossSite route', async () => {
    const api = new ApiRouter();
    const methods = ['GET', 'POST', 'PUT', 'DELETE'];
    for (const method of methods) {
        const add = api[method.toLowerCase()].bind(api);
        add('/own', (_req, res) => api.json(res, { method }));
        add('/open', (_req, res) => api.json(res, { method }), { crossSite: true });
    }
    const send = async (method, path, headers = {}, hook = {}) => {
        const req = Object.assign(request([], { host: 'app.test', ...headers }), { method });
        const res = Object.assign(response(), { headers: { ...hook } });
        await api.handle(req, res, new URL('http://app.test/' + path));
        return res;
    };
    const cors = 'Access-Control-Allow-Origin';
    const partner = { [cors]: 'https://partner.test' }; // Named by a before hook
    for (const method of methods) {
        for (const [foreign, headers] of [
            [false, {}], // curl, server-to-server
            [false, { 'sec-fetch-site': 'same-origin' }],
            [false, { 'sec-fetch-site': 'same-site' }],
            [true, { 'sec-fetch-site': 'cross-site' }],
            [false, { origin: 'http://app.test' }], // Browsers without Fetch Metadata
            [false, { origin: 'https://app.test', host: 'app.test:443' }], // Default ports
            [false, { origin: 'http://App.test', host: 'APP.TEST:80' }],
            [true, { origin: 'https://evil.test' }],
            [true, { origin: 'null' }],
        ]) {
            const own = await send(method, 'own', headers);
            assert.equal(own.statusCode, foreign && method !== 'GET' ? 403 : 200, method + JSON.stringify(headers));
            assert.equal(own.headers[cors], undefined);
            const open = await send(method, 'open', headers);
            assert.deepEqual([open.statusCode, open.headers[cors], JSON.parse(open.text)], [200, '*', { method }]);
        }
        assert.equal((await send(method, 'open', {}, partner)).headers[cors], partner[cors]);

        const asked = { 'access-control-request-method': method, 'access-control-request-headers': 'content-type' };
        const preflight = await send('OPTIONS', 'open', asked);
        assert.equal(preflight.statusCode, 204);
        assert.deepEqual(preflight.headers, {
            [cors]: '*', 'Access-Control-Allow-Methods': method, 'Access-Control-Allow-Headers': 'content-type',
        });
        assert.equal((await send('OPTIONS', 'open', asked, partner)).headers[cors], partner[cors]);
        assert.equal((await send('OPTIONS', 'own', asked)).statusCode, 404);
        assert.equal((await send(method, 'missing')).statusCode, 404);
    }
    assert.equal((await send('OPTIONS', 'open')).statusCode, 404);
});

test('request helpers', t => {
    const api = new ApiRouter();
    const auth = authorization => request([], { authorization });
    const basic = text => auth('Basic ' + Buffer.from(text).toString('base64'));
    assert.deepEqual(api.basicAuth(basic('имя:a:b')), { user: 'имя', password: 'a:b' });
    assert.deepEqual(api.basicAuth(basic('user')), { user: 'user', password: '' });
    assert.equal(api.bearerAuth(auth('Bearer token')), 'token');
    for (const value of [undefined, '', 'Digest x']) assert.deepEqual([api.basicAuth(auth(value)), api.bearerAuth(auth(value))], [null, null]);

    const denied = response();
    api.unauthorized(denied, 'Admin');
    assert.deepEqual([denied.statusCode, denied.headers['WWW-Authenticate']], [401, 'Basic realm="Admin"']);

    const res = response();
    assert.deepEqual({ ...api.requireQuery(res, new URL('http://a/?a=1&b=2&c=3'), 'a', 'b') }, { a: '1', b: '2' });
    assert.equal(api.requireQuery(res, new URL('http://a/?a=1&b='), 'a', 'b', 'c'), null);
    assert.deepEqual([res.statusCode, JSON.parse(res.text)], [400, { error: 'b, c required' }]);

    t.mock.timers.enable({ apis: ['Date', 'setTimeout'] });
    const check = key => api.limiter.check(key, 2, 1000);
    assert.deepEqual([check('a'), check('a'), check('a'), check('b')], [true, true, false, true]);
    api.limiter.reset('a');
    assert.deepEqual([check('a'), check('a'), check('a')], [true, true, false]);
    t.mock.timers.tick(1000);
    assert.equal(check('a'), true);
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
    const letter = '\u0439.txt'; // й, macOS may keep it as и + a mark
    writeFileSync(join(dir, 'public', letter.normalize('NFD')), 'letter');
    writeFileSync(join(dir, 'outside/secret.txt'), 'secret');
    writeFileSync(join(dir, 'outside/.env'), 'secret');
    link(join(dir, 'outside'), join(dir, 'public/linked'));
    link(join(dir, 'public/sub'), join(dir, 'public/alias'));

    const start = (...flags) => launch(t, fileURLToPath(compiled('app.js')), '--public', join(dir, 'public'), ...flags);
    t.after(() => rmSync(dir, { force: true, recursive: true }));
    const { get, port, output } = await start('--allowed-hosts', 'App.test');

    assert.deepEqual(await get('/'), [200, 'home']);
    assert.deepEqual(await get('/', 'localhost:' + port), [200, 'home']);
    assert.deepEqual(await get('/', 'app.test'), [200, 'home']);
    assert.deepEqual(await get('/', 'evil.test:' + port), [403, '403 Forbidden']); // DNS rebinding
    assert.match(output.join(''), /\(hosts: localhost, app\.test\)/);
    for (const path of ['/api/health', '//localhost/api/health', '/\\localhost/api/health', 'http://localhost/api/health']) {
        assert.ok([400, 403].includes((await get(path, 'evil.test'))[0]), path);
    }
    assert.equal((await get('/.env'))[0], 404);
    assert.deepEqual(await get('/.well-known/security.txt'), [200, 'contact']);
    assert.deepEqual(await get('/alias/page.txt'), [200, 'page']);
    assert.deepEqual(await get('/' + encodeURIComponent(letter.normalize('NFD'))), [200, 'letter']);
    if (process.platform === 'darwin') assert.deepEqual(await get('/' + encodeURIComponent(letter)), [200, 'letter']);
    // Exact names on every system, or a hook that guards /sub misses the rest
    for (const path of ['/Sub/page.txt', '/%C5%BFub/page.txt', '/sub/PAGE.txt', '/Alias/page.txt', '/INDEX.html']) {
        assert.equal((await get(path))[0], 404, path);
    }
    for (const path of [
        '/linked/secret.txt', '/conf/key.txt', '/.private/key.txt', '/sub/../.env', '/%2eenv', '/.ENV', '//.env',
        '/../outside/secret.txt', '/%2e%2e/outside/secret.txt', '/..%2foutside/secret.txt', '/..\\outside\\secret.txt',
        '/sub/../../outside/secret.txt', '/linked%2fsecret.txt', '/sub/%00', '/%',
    ]) {
        const [status, body] = await get(path);
        assert.ok(status >= 400 && !body.includes('secret'), path + ' → ' + status);
    }

    const open = await start('--follow-symlinks');
    assert.deepEqual(await open.get('/linked/secret.txt'), [200, 'secret']);
    assert.match(open.output.join(''), /\(hosts: localhost, add others with --allowed-hosts\)/);
    assert.equal((await open.get('/linked/.env'))[0], 404);
    assert.equal((await open.get('/conf/key.txt'))[0], 404);
});

test('requests end to end: static files, routes, hooks, errors, streams and shutdown', async t => {
    const dir = mkdtempSync(join(tmpdir(), 'kit-server-'));
    t.after(() => rmSync(dir, { force: true, recursive: true }));
    mkdirSync(join(dir, 'public/docs'), { recursive: true });
    for (const [file, text] of Object.entries({
        'index.html': 'home', 'docs/index.html': 'docs', 'a b.txt': 'Привет', 'PHOTO.JPG': 'jpg', 'data.bin': 'bin', 'apix.html': 'page',
    })) writeFileSync(join(dir, 'public', file), text);
    writeFileSync(join(dir, 'app.mjs'), `
        import { hooks } from ${JSON.stringify(compiled('static/server.js').href)};
        import { api } from ${JSON.stringify(compiled('static/api.js').href)};
        const seen = [];
        hooks.before.push((_req, res, url) => {
            if (url.pathname === '/ping') res.end('pong');
            if (url.pathname.startsWith('/old/')) url.pathname = url.pathname.slice(4);
            if (url.pathname.endsWith('/hook-error')) throw new Error('hook');
        });
        hooks.after.push(() => { throw new Error('ignored'); }, (_req, res, url) => { seen.push(url.pathname + ' ' + res.statusCode); });
        api.get('/api/seen', (_req, res) => api.json(res, seen.slice(-1)));
        api.get('/apiv2', (_req, res) => api.json(res, { v: 2 }));
        api.post('/api/echo', async (req, res) => api.jsonZip(req, res, await api.parseBody(req), 201, { 'X-Kit': '1' }));
        api.options('/api/echo', (_req, res) => api.json(res, { own: true }));
        api.get('/api/error', () => { throw new Error('route'); });
        api.get('/api/late', (_req, res) => { res.write('part'); throw new Error('late'); });
        api.get('/api/note', (_req, res) => { const stream = api.sse(res); stream.send('note', { a: 1 }); stream.heartbeat(); stream.close(); });
        api.get('/api/open', (_req, res) => { api.sse(res).heartbeat(); });
    `);
    const { url, stop, errors } = await launch(t, join(dir, 'app.mjs'), '--public', join(dir, 'public'));
    const failure = '{"error":"INTERNAL SERVER ERROR"}';
    for (const [path, status, type, body, options] of [
        ['/', 200, 'text/html', 'home'],
        ['/docs/', 200, 'text/html', 'docs'],
        ['/a%20b.txt', 200, 'text/plain; charset=utf-8', 'Привет'],
        ['/PHOTO.JPG', 200, 'image/jpeg', 'jpg'],
        ['/data.bin', 200, 'application/octet-stream', 'bin'],
        ['/apix.html', 200, 'text/html', 'page'],
        ['/missing', 404, 'text/plain', '404 Not Found'],
        ['/api/missing', 404, 'application/json', '{"error":"Not found"}'],
        ['/apiv2', 200, 'application/json', '{"v":2}'],
        ['/ping', 200, null, 'pong'],
        ['//ping', 200, null, 'pong'], // Hooks cannot be passed by with another spelling
        ['/old/apiv2', 200, 'application/json', '{"v":2}'],
        ['/hook-error', 500, 'text/plain', '500 Internal Server Error'],
        ['/api/hook-error', 500, 'application/json', failure],
        ['/api/error', 500, 'application/json', failure],
        ['/api/seen', 200, 'application/json', '["/api/error 500"]'],
        ['/api/echo', 201, 'application/json', '{"a":"я"}', { method: 'POST', body: '{"a":"я"}' }],
        ['/api/echo', 400, 'application/json', '{"error":"Invalid JSON"}', { method: 'POST', body: '{' }],
        ['/api/echo', 413, 'application/json', '{"error":"Request body too large"}', { method: 'POST', body: 'x'.repeat(1024 * 1024 + 1) }],
        ['/api/echo', 200, 'application/json', '{"own":true}', { method: 'OPTIONS' }],
        ['/api/note', 200, 'text/event-stream', 'event: note\ndata: {"a":1}\n\n:heartbeat\n\n'],
    ]) {
        const res = await fetch(url + path, options);
        assert.deepEqual([path, res.status, res.headers.get('content-type'), await res.text()], [path, status, type, body]);
    }
    for (const [path, encoding, vary] of [['/', 'br', 'Accept-Encoding'], ['/a%20b.txt', 'br', 'Accept-Encoding'], ['/PHOTO.JPG', null, null]]) {
        const { headers } = await fetch(url + path, { headers: { 'accept-encoding': 'br' } });
        assert.deepEqual([headers.get('content-encoding'), headers.get('vary')], [encoding, vary], path);
    }
    await assert.rejects(fetch(url + '/api/late').then(res => res.text())); // Aborted, not a cut-off success
    const stream = await fetch(url + '/api/open');
    assert.equal(await stop(), 0, 'An open stream must not block shutdown');
    await assert.rejects(stream.text());
    const log = Buffer.concat(errors).toString();
    for (const line of ['Hook error: Error: hook', 'Hook error: Error: ignored', 'Route error: Error: route']) assert.ok(log.includes(line), line);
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
    for (const [encoding, decompress] of Object.entries({ br: brotliDecompressSync, gzip: gunzipSync, deflate: inflateSync })) {
        const req = request([], { 'accept-encoding': encoding });
        for (const data of [{ message: 'Привет' }, [1, 2], '{"ok":false}']) {
            const plain = response();
            api.json(plain, data);
            assert.deepEqual(JSON.parse(plain.text), typeof data === 'string' ? { ok: false } : data);
            const zipped = Object.assign(response(), { headers: { Vary: 'Origin' }, end(body) { this.body = body; } });
            await api.jsonZip(req, zipped, data, 201, { vary: 'User-Agent' });
            assert.deepEqual([zipped.statusCode, zipped.headers['Content-Encoding'], zipped.headers.Vary], [201, encoding, 'Origin, User-Agent, Accept-Encoding']);
            assert.equal(decompress(zipped.body).toString(), plain.text);
        }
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

test('an event stream does no work for a client that has left', async t => {
    const api = new ApiRouter();
    let left;
    const closed = new Promise(resolve => { left = resolve; });
    const server = createServer((_req, res) => {
        const stream = api.sse(res);
        stream.heartbeat();
        res.once('close', () => left(stream));
    });
    t.after(() => server.close());
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const client = new AbortController();
    await fetch(`http://127.0.0.1:${server.address().port}`, { signal: client.signal });
    client.abort();
    const stream = await closed;
    stream.send('note', { toJSON: () => assert.fail('The data was prepared for nobody') });
    stream.heartbeat();
    stream.close();
});

test('an event stream ignores what comes after its end', async t => {
    const api = new ApiRouter();
    const server = createServer((_req, res) => {
        const stream = api.sse(res);
        stream.send('note', 'First\nSecond', '1');
        stream.close();
        stream.send('note', 'Late');
        stream.heartbeat();
        stream.close();
    });
    t.after(() => server.close());
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    const text = await (await fetch(`http://127.0.0.1:${port}`)).text();
    assert.equal(text, 'id: 1\nevent: note\ndata: First\ndata: Second\n\n');
});
