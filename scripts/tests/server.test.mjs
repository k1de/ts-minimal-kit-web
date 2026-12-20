import assert from 'node:assert/strict';
import test from 'node:test';
import { Readable } from 'node:stream';
import { EventEmitter } from 'node:events';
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
