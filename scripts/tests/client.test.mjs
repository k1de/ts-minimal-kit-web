import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ClientApp } from '../../.tmp/test/client/static/client.js';

const app = Object.create(ClientApp.prototype);

test('utility names match CSS and TypeScript autocomplete', () => {
    const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');
    const type = /type UtilityClass\s*=([^;]+);/.exec(read('src/client/static/client.ts'))[1];
    const names = new Set([...type.matchAll(/'([^']+)'/g)].map(match => match[1]));
    const css = file => read('public/' + file).replace(/\/\*[\s\S]*?\*\//g, '');
    const utils = css('utils.css');
    const classes = new Set([...(utils + css('styles.css')).matchAll(/\.([a-z][\w-]*)/g)].map(match => match[1]));
    for (const name of names) assert.ok(classes.has(name), name + ' missing in CSS');
    // Only standalone utility selectors belong in autocomplete. Skip component names inside :where().
    for (const [selector] of utils.matchAll(/[^{}]+(?=\{)/g)) {
        if (!selector.trim().startsWith('.')) continue;
        for (const [, name] of selector.matchAll(/\.([\w-]+)/g)) {
            assert.ok(names.has(name), name + ' missing in UtilityClass');
        }
    }
});

test('content is HTML, attributes and field values are escaped once', () => {
    const raw = 'A & "B" <b>text</b>';
    const escaped = app.escapeHtml(raw);
    for (const html of [
        app.text(raw), app.heading(raw), app.code(raw), app.alert(raw), app.button(raw), app.badge(raw),
        app.select({ options: [{ text: raw, value: 'a' }] }), app.checkbox({ label: raw }), app.table([], { headers: [raw] }),
    ]) {
        assert.ok(html.includes(raw), html);
    }
    for (const html of [
        app.br(raw), app.textarea({ value: raw }), app.input({ value: raw }), app.div('', { title: raw }),
        app.select({ options: [{ text: 'a', value: raw }] }), app.checkbox({ label: 'a', id: raw }), app.table([], { id: raw }),
    ]) {
        assert.ok(html.includes(escaped), html);
        assert.ok(!html.includes(raw), html);
    }
    assert.equal(app.card(app.text(raw)), '<div class="card"><p>' + raw + '</p></div>');
    assert.ok(app.div('', { title: raw }).includes('title="' + escaped + '"'));
    assert.match(app.button('OK', { 'aria-pressed': false }), /aria-pressed="false"/);
    assert.equal(app.text(42), '<p>42</p>');
    assert.throws(() => app.div('', { attrs: { 'bad key': 'x' } }), TypeError);
    assert.throws(() => app.div('', { attrs: { onload: 'x' } }), TypeError);
    assert.throws(() => app.button('A', { 'data-kit-bind': '1' }), TypeError);
    assert.throws(() => app.link('test', { href: 'unknown:sample' }), TypeError);
    assert.throws(() => app.modal('test', true), TypeError);
    assert.match(app.link('test', { href: '/page#top' }), /href="\/page#top"/);
});

test('zero and false survive as text and form values, disabled stays boolean', () => {
    const ui = Object.assign(Object.create(ClientApp.prototype), {
        mainContainer: {}, bindings: new Map(), bindingCounter: 0, elementIdCounter: 0,
    });
    ui.html(0);
    assert.equal(ui.mainContainer.innerHTML, '0');
    assert.match(ui.stack(0), />0<\/div>/);
    const field = ui.input({ id: 'count', label: 0, hint: 0, value: false, disabled: false });
    assert.match(field, />0<\/label>/);
    assert.match(field, />0<\/p>/);
    assert.match(field, /value="false"/);
    assert.doesNotMatch(field, /disabled/);
    assert.match(ui.dropdown(0, []), />0 ▼<\/button>/);
    assert.match(ui.select({ options: [{ text: 0, value: false }], selected: false }), /value="false" selected>0</);
});

test('same id in consecutive renders only binds the matching handler', async () => {
    const ui = Object.create(ClientApp.prototype);
    ui.bindings = new Map();
    ui.bindingCounter = 0;
    const calls = [];
    const button = name => ui.button(name, { id: 'save', onclick: () => calls.push(name) });
    button('old');
    const markup = button('current');
    const target = Object.assign(new EventTarget(), {
        dataset: { kitBind: /data-kit-bind="(\d+)"/.exec(markup)[1] }, tagName: 'BUTTON', style: {},
    });
    ui.bind({ querySelectorAll: () => [target] });
    target.dispatchEvent(new Event('click'));
    assert.deepEqual(calls, ['current']);
    await Promise.resolve();
    assert.equal(ui.bindings.size, 0);
});

test('REST query, falsy payloads, response status and empty bodies', async t => {
    const calls = [];
    const responses = [
        new Response(null, { status: 204, headers: { 'Content-Type': 'application/json' } }),
        Response.json({ error: 'missing' }, { status: 404 }),
        new Response('hello'),
        new Response('invalid', { headers: { 'Content-Type': 'application/json' } }),
    ];
    t.mock.method(globalThis, 'fetch', async (url, options) => {
        calls.push({ url, options });
        return responses.shift();
    });
    const data = await app.apiPost('/x?q=1#details', { data: false, params: { count: 0, flag: false, empty: null } });
    assert.equal(data, undefined);
    assert.equal(calls[0].url, '/x?q=1&count=0&flag=false#details');
    assert.equal(calls[0].options.body, 'false');
    assert.deepEqual(await app.apiResult('/none'), { ok: false, status: 404, data: { error: 'missing' } });
    assert.equal(await app.apiPut('/x', { data: 0 }), 'hello');
    assert.equal(calls[2].options.body, '0');
    await assert.rejects(app.apiGet('/bad'), SyntaxError);
});
