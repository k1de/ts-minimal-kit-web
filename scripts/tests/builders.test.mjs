// One contract for every builder. A new public builder fails the first test until it joins the table.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ClientApp } from '../../.tmp/test/client/static/client.js';
import { iconGroups, icons } from '../../.tmp/test/client/static/icons.js';
import { Element, parse } from './dom.mjs';

const raw = `<b class="x">A & 'B'</b>`;
const builders = {
    accordion: (options, content) => app.accordion([{ title: content, content }, { title: 'B', content: 'B' }], options),
    alert: (options, content) => app.alert(content, options),
    badge: (options, content) => app.badge(content, options),
    button: (options, content) => app.button(content, options),
    canvas: options => app.canvas(options),
    card: (options, content) => app.card(content, options),
    checkbox: (options, content) => app.checkbox({ label: content, value: raw, ...options }),
    code: (options, content) => app.code(content, options) + app.code(content, { block: true, language: 'ts' }),
    div: (options, content) => app.div(content, options),
    dropdown: (options, content) => app.dropdown(content, [{ text: content, title: raw }, { text: 'B' }], options),
    flex: (options, content) => app.flex([content, 'B'], options),
    grid: (options, content) => app.grid([content, 'B'], options),
    heading: (options, content) => app.heading(content, 2, options),
    icon: (options, content) => app.icon(content, options),
    image: options => app.image(raw, options),
    input: (options, content) => app.input({ label: content, hint: content, value: raw, ...options }),
    link: (options, content) => app.link(content, { href: raw, target: '_blank', ...options }),
    ol: (options, content) => app.ol([content, 'B'], options),
    progress: options => app.progress(40, options),
    radioGroup: (options, content) => app.radioGroup({ name: raw, options: [{ value: raw, text: content }, { value: 'b', text: 'B' }], ...options }),
    select: (options, content) => app.select({ label: content, options: [{ value: raw, text: content }, { value: 'b', text: 'B' }], ...options }),
    separator: options => app.separator('m', options),
    spacer: options => app.spacer('m', options),
    span: (options, content) => app.span(content, options),
    spinner: options => app.spinner(options),
    stack: (options, content) => app.stack([content, 'B'], options),
    table: (options, content) => app.table([[content, 'B'], ['C', 'D']], { headers: [content, 'B'], styles: [{ width: 9 }, undefined], ...options }),
    tabs: (options, content) => app.tabs([{ label: content, content }, { label: 'B', content: 'B' }], options),
    text: (options, content) => app.text(content, options),
    textarea: (options, content) => app.textarea({ label: content, value: raw, ...options }),
    ul: (options, content) => app.ul([content, 'B'], options),
    // Menu items take the same options
    nav: (options, content) => menu(ui => ui.nav({ brand: content, items: [{ text: content, ...options }, { text: 'B' }] })),
    sidebar: (options, content) => menu(ui => ui.sidebar({
        brand: content, sections: [{ title: content, items: [{ text: content, ...options }, { text: 'B' }] }, { items: [{ text: 'C' }] }],
    })),
};
const field = ['change', 'input', 'focus', 'blur', 'keydown'];
const events = {
    checkbox: ['change'], radioGroup: ['change'], select: ['change'], input: field, textarea: field, tabs: ['click', 'change'],
    code: [], separator: [], spacer: [], dropdown: [], // No handlers of their own
};

const app = Object.create(ClientApp.prototype);
const page = new Element();
globalThis.document = {
    activeElement: null, getElementById: () => page, createElement: name => new Element(name),
    querySelectorAll: selector => page.querySelectorAll(selector),
};
const menu = render => {
    const container = new Element();
    render(Object.assign(app, { navContainer: container, sidebarContainer: container, navInitialized: true, sidebarInitialized: true }));
    return container.innerHTML;
};
/** The same options give the same markup, generated ids included */
const build = (name, options = {}, content = 'Text') => {
    Object.assign(app, { mainContainer: page, overlayContainer: page, bindings: new Map(), bindingCounter: 0, elementIdCounter: 0 });
    return builders[name](options, content);
};
const eachBuilder = (title, check) => test(title, async t => {
    for (const name of Object.keys(builders)) await t.test(name, t => check(name, t));
});

test('every public builder is in the table', () => {
    const source = readFileSync(new URL('../../src/client/static/client.ts', import.meta.url), 'utf8');
    const helpers = ['br', 'escape', 'generateId', 'getHash', 'val', 'nav', 'sidebar'];
    const names = [...source.matchAll(/^    (\w+)\(.*\): string \{$/gm)].map(match => match[1]);
    assert.deepEqual([...new Set([...names, ...helpers])].sort(), [...new Set([...Object.keys(builders), ...helpers])].sort());
});

eachBuilder('common options reach one element, escaped, and stay unchanged', name => {
    const given = {
        id: raw, title: raw, role: 'note', hidden: true, tabindex: 5, 'aria-description': raw, 'data-mark': raw,
        className: ['one', false, 'two'], style: { color: 'red', width: 10 }, attrs: { lang: raw },
    };
    const options = structuredClone(given);
    const elements = parse(build(name, options));
    const targets = elements.filter(el => 'data-mark' in el.attrs);
    assert.equal(targets.length, 1);
    const { attrs } = targets[0];
    for (const key of ['title', 'role', 'aria-description', 'data-mark']) assert.equal(attrs[key], given[key], key);
    assert.deepEqual([attrs.hidden, attrs.tabindex, attrs.lang], ['', '5', raw]);
    assert.match(attrs.class, /(^| )one two( |$)/);
    assert.match(attrs.style, /color: red; width: 10px/);
    assert.equal(elements.filter(el => el.attrs.id === raw).length, 1, 'id');
    assert.deepEqual(options, given);
});

eachBuilder('attrs override defaults instead of repeating them', name => {
    const [target] = parse(build(name, { 'data-mark': 'x' })).filter(el => 'data-mark' in el.attrs);
    const { id, class: _class, style, 'data-mark': _mark, 'data-kit-bind': _bind, ...attrs } = target.attrs;
    parse(build(name, { attrs }));
});

eachBuilder('missing options leave no trace', name => {
    const plain = build(name);
    assert.doesNotMatch(plain, /undefined|null|NaN|\[object|class=""|style=""|>\s*,/);
    const ids = parse(plain).map(el => el.attrs.id).filter(Boolean);
    assert.equal(new Set(ids).size, ids.length, 'ids repeat');
    for (const el of parse(plain)) for (const key of ['for', 'aria-controls', 'aria-labelledby', 'aria-describedby']) {
        if (key in el.attrs) assert.ok(ids.includes(el.attrs[key]), key + ' points nowhere');
    }
    const keys = ['id', 'title', 'role', 'hidden', 'tabindex', 'aria-label', 'data-mark', 'className', 'style', 'attrs', 'onclick', 'onchange'];
    for (const value of [undefined, null]) {
        assert.equal(build(name, Object.fromEntries(keys.map(key => [key, value]))), plain);
        assert.doesNotMatch(build(name, { value, placeholder: value, disabled: value, checked: value, selected: value }), /undefined|null/);
    }
});

eachBuilder('content is HTML, zero stays visible', name => {
    if (builders[name].length < 2) return; // No content
    const html = build(name, {}, raw);
    parse(html);
    assert.ok(html.includes('>' + raw), html);
    assert.ok(build(name, {}, 0).includes('>0'));
});

test('type adds one styled class, no type is the same as default', () => {
    const css = readFileSync(new URL('../../public/styles.css', import.meta.url), 'utf8');
    const types = {
        alert: 'alert', badge: 'badge', button: 'btn', card: 'card', dropdown: 'btn', nav: 'nav-item', progress: 'progress',
        sidebar: 'sidebar-item', spinner: 'spinner',
    };
    for (const [name, base] of Object.entries(types)) {
        for (const type of [undefined, 'default']) assert.equal(build(name, { type }), build(name), name);
        for (const type of ['primary', 'success', 'warning', 'danger']) {
            const [{ attrs }] = parse(build(name, { type, 'data-mark': 'x' })).filter(el => 'data-mark' in el.attrs);
            assert.equal(attrs.class, `${base} ${base}-${type}`);
            assert.match(css, new RegExp(`\\.${base}-${type}\\b`));
        }
    }
    assert.doesNotMatch(css, /-default\b/);
});

test('icons stand in one group each and are hidden from assistive technology until they get a name', () => {
    const groups = Object.values(iconGroups).flatMap(Object.keys);
    assert.deepEqual(Object.keys(icons), groups, 'An icon is missing or stands in two groups');
    for (const outline of Object.values(icons)) assert.match(outline, /^<path d="M[\d\s.,a-zA-Z-]+"\/>$/);
    const attrs = options => parse(app.icon('', options))[0].attrs;
    assert.deepEqual(attrs(), { 'aria-hidden': 'true', class: 'icon' });
    assert.deepEqual(attrs({ 'aria-label': 'Mail' }), { role: 'img', 'aria-label': 'Mail', class: 'icon' });
    const svg = '<svg viewBox="0 0 16 16"></svg>';
    assert.equal(app.icon(svg), `<span aria-hidden="true" class="icon">${svg}</span>`);
});

test('one choice is current, for people and for assistive technology', () => {
    const marked = (name, options, key, value) => parse(build(name, options)).flatMap((el, i, all) => el.attrs[key] === value ? [all.filter(other => other.tagName === el.tagName).indexOf(el)] : []);
    assert.deepEqual(marked('select', { selected: 'b' }, 'selected', ''), [1]);
    assert.deepEqual(marked('radioGroup', { selected: 'b' }, 'checked', ''), [1]);
    for (const [activeIndex, index] of [[undefined, 0], [1, 1], [9, 1], [-1, 0], [NaN, 0]]) {
        assert.deepEqual(marked('tabs', { activeIndex }, 'aria-selected', 'true'), [index]);
        const panels = parse(build('tabs', { activeIndex })).filter(el => el.attrs.role === 'tabpanel');
        assert.deepEqual(panels.map(el => 'hidden' in el.attrs), [index !== 0, index !== 1]);
    }
    for (const name of ['nav', 'sidebar']) {
        const [{ attrs }] = parse(build(name, { active: true })).filter(el => el.attrs['aria-current']);
        assert.deepEqual([attrs['aria-current'], attrs.class.endsWith(' active')], ['page', true]);
    }
});

eachBuilder('handlers run once per event, however the markup is inserted', async (name, t) => {
    const types = events[name] ?? ['click'];
    if (!types.length) return;
    const warn = t.mock.method(console, 'warn', () => {});
    for (const [way, insert] of Object.entries({
        html: view => app.html(view()),
        append: view => { app.clear(); app.append(view()); },
        overlay: view => app.overlay(view()),
        updateHtml: view => app.updateHtml('page', view()),
        'async view': async view => app.html(await (async () => { await null; return view(); })()),
        innerHTML: async view => {
            page.innerHTML = view();
            await new Promise(resolve => setTimeout(resolve));
        },
    })) {
        const calls = [];
        const options = Object.fromEntries(types.map(type => ['on' + type, (el, event) => calls.push([el, event.type])]));
        await insert(() => build(name, options));
        assert.doesNotMatch(page.innerHTML, /\son\w+=/);
        const targets = new Set();
        for (const el of page.children) for (const type of types) {
            const before = calls.length;
            el.dispatchEvent(new Event(type, { cancelable: true }));
            if (calls.length > before) targets.add(el);
        }
        // Each radio has its own handler
        assert.equal(targets.size, name === 'radioGroup' ? 2 : 1, way);
        assert.equal(calls.length, targets.size * types.length, way);
        for (const [el] of calls) assert.ok(targets.has(el), way);
        await new Promise(resolve => setTimeout(resolve));
        assert.equal(app.bindings.size, 0, way + ' leaked handlers');
    }
    assert.equal(warn.mock.callCount(), 0);
});

test('clickable elements stay usable: links do not jump, images act as buttons', () => {
    let clicks = 0;
    const show = (name, options) => {
        app.html(build(name, { 'data-mark': 'x', onclick: () => clicks++, ...options }));
        return page.children.find(el => 'data-mark' in el.attrs);
    };
    const fire = (el, type, init) => {
        const event = Object.assign(new Event(type, { cancelable: true }), init);
        el.dispatchEvent(event);
        return event.defaultPrevented;
    };
    for (const name of ['link', 'nav', 'sidebar']) assert.ok(fire(show(name), 'click'), name);
    assert.ok(!fire(show('button'), 'click'));
    assert.deepEqual([...show('div').classes, ...show('button').classes], ['cursor-pointer']);
    assert.match(build('link'), /rel="noopener ?"/);

    const image = show('image');
    assert.deepEqual([image.attrs.role, image.attrs.tabindex, image.attrs.alt, image.attrs.loading], ['button', '0', '', 'lazy']);
    clicks = 0;
    assert.deepEqual(['Enter', ' ', 'a'].map(key => fire(image, 'keydown', { key })), [true, true, false]);
    assert.equal(clicks, 2);
    const plain = parse(build('image', { alt: 'Logo', loading: 'eager' }))[0].attrs;
    assert.deepEqual([plain.role, plain.tabindex, plain.alt, plain.loading], [undefined, undefined, 'Logo', 'eager']);
    for (const level of [0, 7, 1.5]) assert.throws(() => app.heading('A', level), RangeError);
});
