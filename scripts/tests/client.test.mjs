import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ClientApp } from '../../.tmp/test/client/static/client.js';
import { Element } from './dom.mjs';

const app = Object.create(ClientApp.prototype);
globalThis.document = { querySelectorAll: () => [] };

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

test('invalid attribute names and options throw, untyped values stay clean', () => {
    for (const name of ['bad key', 'onload', 'onClick', 'data-kit-bind', 'a"b', '']) {
        assert.throws(() => app.div('', { attrs: { [name]: 'x' } }), TypeError, name);
    }
    assert.throws(() => app.modal('test', true), TypeError);
    assert.equal(app.br('<b>\n"'), '&lt;b&gt;<br>&quot;');
    assert.equal(app.escape(null) + app.br(undefined), '');
    assert.equal(app.textarea({ value: null }), '<textarea class="textarea"></textarea>');
    assert.match(app.button('A', { 'aria-pressed': false }), /aria-pressed="false"/);
    assert.match(app.button('A', { attrs: { type: 'submit' } }), /^<button type="submit"/);
    assert.equal(app.button('A'), '<button type="button" class="btn">A</button>');
});

test('any address renders, only script links lose their href', t => {
    const error = t.mock.method(console, 'error', () => {});
    for (const href of ['/page', 'tg://resolve', 'blob:https://app.test/1', 'data:text/csv,a', 'https://a b', 'java']) {
        assert.equal(app.link('A', { href }), `<a href="${href}">A</a>`);
    }
    assert.match(app.image('data:image/svg+xml,test', { attrs: { srcset: 'a.png 2x' } }), /srcset="a.png 2x" src="data:image\/svg\+xml,test"/);
    assert.equal(error.mock.callCount(), 0);
    for (const href of ['javascript:alert(1)', ' JavaScript:alert(1)', 'java\nscript:alert(1)', '\x01java\tscript:alert(1)']) {
        assert.equal(app.link('A', { href }), '<a>A</a>');
    }
    assert.equal(error.mock.callCount(), 4);
    globalThis.location = { href: 'https://app.test/a' };
    app.go('javascript:alert(1)');
    app.go('java\nscript:alert(1)');
    assert.equal(location.href, 'https://app.test/a');
    app.go('b?c#d');
    assert.equal(location.href, 'https://app.test/b?c#d');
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
    assert.match(ui.dropdown(0, []), />0<span>▼<\/span><\/button>/);
    assert.match(ui.select({ options: [{ text: 0, value: false }], selected: false }), /value="false" selected>0</);
});

test('same id in consecutive renders only binds the matching handler, expired markup warns', async t => {
    const ui = Object.assign(Object.create(ClientApp.prototype), { bindings: new Map(), bindingCounter: 0 });
    const calls = [];
    const button = name => ui.button(name, { id: 'save', onclick: () => calls.push(name) });
    const insert = markup => {
        const el = Object.assign(new EventTarget(), { dataset: { kitBind: /data-kit-bind="(\d+)"/.exec(markup)[1] }, tagName: 'BUTTON' });
        ui.bind({ querySelectorAll: () => [el] });
        el.dispatchEvent(new Event('click'));
    };
    const old = button('old');
    insert(button('current'));
    assert.deepEqual(calls, ['current']);
    const warn = t.mock.method(console, 'warn', () => {});
    await new Promise(resolve => setTimeout(resolve, 5));
    insert(old);
    assert.deepEqual(calls, ['current']);
    assert.equal(warn.mock.callCount(), 1);
});

test('the app starts with any menu or container missing', async () => {
    const shell = ['app', 'main', 'nav', 'sidebar', 'modal', 'overlay', 'toast'];
    const html = readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8');
    for (const id of shell) assert.ok(html.includes(`id="${id}"`), id + ' missing in index.html');
    globalThis.window = Object.assign(new EventTarget(), { location: { hash: '#home' } });
    globalThis.ResizeObserver = class {
        constructor(callback) { this.callback = callback; }
        observe(el) { this.callback([{ target: el, borderBoxSize: [{ blockSize: el.hidden ? 0 : 48 }] }]); }
    };
    for (const missing of [null, 'nav', 'sidebar', 'modal', 'overlay', 'toast']) {
        const parts = Object.fromEntries(shell.filter(id => id !== missing).map(id => [id, new Element('div', { id })]));
        const documentElement = new Element('html');
        globalThis.document = {
            readyState: 'complete', documentElement, createComment: () => ({}),
            getElementById: id => parts[id] ?? null, querySelectorAll: selector => parts.main.querySelectorAll(selector),
        };
        new class extends ClientApp {
            start() {
                const items = [{ text: 'Home', href: '#home' }];
                if (parts.nav) this.nav({ items });
                if (parts.sidebar) this.sidebar({ sections: [{ items }] });
            }
            onHashChange(hash) { this.html(this.text(hash)); }
        }();
        await new Promise(resolve => setTimeout(resolve));
        assert.equal(parts.main.innerHTML, '<p>home</p>', missing);
        window.location.hash = '#next';
        window.dispatchEvent(new Event('hashchange'));
        assert.equal(parts.main.innerHTML, '<p>next</p>', missing);
        window.location.hash = '#home';
        assert.equal(parts.app.dataset.layout, { nav: 'sidebar', sidebar: 'nav' }[missing] ?? 'nav-sidebar');
        assert.equal(documentElement.style['--nav-height'], parts.nav && '48px');
    }
});

test('menus keep their visibility across rebuilds and reset their layout', () => {
    for (const [name, toggle, options] of [
        ['nav', 'toggleNav', { items: [{ text: 'A' }, { text: 'B', id: 'own' }] }],
        ['sidebar', 'toggleSidebar', { sections: [{ items: [{ text: 'A' }, { text: 'B', id: 'own' }] }] }],
    ]) {
        const menu = Object.assign(new Element(), { hidden: true });
        const ui = Object.assign(Object.create(ClientApp.prototype), { appContainer: new Element(), [name + 'Container']: menu, bindings: new Map(), menuStyles: {} });
        ui[name]({ ...options, padding: 7, className: 'extra' });
        assert.deepEqual([menu.hidden, menu.className, menu.attrs.style], [false, name + ' extra', 'padding: 7px']);
        assert.match(menu.innerHTML, new RegExp(`id="${name}-brand"[^>]*></div>`)); // There for updateText
        const links = menu.children.filter(el => el.tagName === 'A').map(el => [el.attrs.id, el.attrs.href]);
        assert.deepEqual(links, [[{ nav: 'nav-item-0', sidebar: 'sidebar-0-0' }[name], '#'], ['own', '#']]);
        ui[toggle](false);
        ui[name](options);
        assert.deepEqual([menu.hidden, menu.className, menu.attrs.style], [true, name, undefined]);
        ui[toggle]();
        assert.equal(menu.hidden, false);
    }
});

test('element helpers read, write and tolerate missing ids', () => {
    const el = Object.assign(new Element('input'), { hidden: false, closest: () => null });
    globalThis.document = {
        documentElement: new Element('html'), activeElement: null, querySelectorAll: () => [], getElementById: id => id === 'el' ? el : null,
    };
    const ui = Object.assign(Object.create(ClientApp.prototype), { bindings: new Map() });
    let events = 0;
    for (const id of ['el', 'none']) {
        const found = id === 'el';
        ui.setVal(id, 'value');
        assert.equal(ui.val(id), found ? 'value' : '');
        ui.on(id, 'input', () => events++);
        assert.equal(ui.updateHtml(id, '<b>x</b>'), found);
        assert.equal(ui.updateText(id, '<b>x</b>'), found);
        ui.toggle(id);
    }
    assert.deepEqual([el.innerHTML, el.textContent, el.hidden], ['<b>x</b>', '<b>x</b>', true]);
    for (const visible of [true, false, true]) {
        ui.toggle('el', visible);
        assert.equal(el.hidden, !visible);
    }
    el.dispatchEvent(new Event('input'));
    assert.equal(events, 1);
    assert.deepEqual([ui.getTheme(), ui.toggleTheme(), ui.toggleTheme(), ui.toggleTheme('dark'), ui.getTheme()], ['light', 'dark', 'light', 'dark', 'dark']);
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
    const { signal } = new AbortController();
    assert.deepEqual(await app.apiResult('/none', { signal }), { ok: false, status: 404, data: { error: 'missing' } });
    assert.equal(await app.apiPut('/x', { data: 0 }), 'hello');
    assert.equal(calls[1].options.signal, signal);
    assert.equal(calls[2].options.body, '0');
    assert.deepEqual(calls.map(call => call.options.method), ['POST', 'GET', 'PUT']);
    assert.deepEqual(calls.map(call => call.options.headers.get('content-type')), ['application/json', null, 'application/json']);
    await assert.rejects(app.apiGet('/bad'), SyntaxError);
});
