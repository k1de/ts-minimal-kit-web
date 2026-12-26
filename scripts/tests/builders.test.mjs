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
    Object.assign(app, { mainContainer: page, overlayContainer: page, bindings: new Map(), menuStyles: {}, bindingCounter: 0, elementIdCounter: 0 });
    return builders[name](options, content);
};
/** Tags with their attributes in any order */
const read = html => parse(html).map(el => [el.tagName, el.attrs]);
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
    assert.deepEqual([attrs.tabindex, attrs.lang], ['5', raw]);
    assert.match(attrs.class, /(^| )one two( |$)/);
    assert.match(attrs.style, /color: red; width: 10px/);
    // toggle(id) shows what was built hidden
    assert.deepEqual(elements.filter(el => el.attrs.id === raw || 'hidden' in el.attrs && el.attrs.role !== 'tabpanel').map(el => [el.attrs.id, el.attrs.hidden]), [[raw, '']]);
    assert.deepEqual(options, given);
});

eachBuilder('attrs neither repeat nor remove defaults', name => {
    const [target] = parse(build(name, { 'data-mark': 'x' })).filter(el => 'data-mark' in el.attrs);
    const { id, class: _class, style, 'data-mark': _mark, 'data-kit-bind': _bind, ...attrs } = target.attrs;
    parse(build(name, { attrs }));
    const missing = Object.fromEntries(Object.keys(attrs).map(key => [key, undefined]));
    assert.deepEqual(read(build(name, { attrs: missing })), read(build(name)), 'A missing attribute removed a default');
});

test('attrs of items do not repeat attributes', () => {
    const attrs = { type: 'submit', href: '#own', role: 'none', tabindex: 1 };
    const items = [{ text: 'A', attrs }];
    for (const view of [() => app.dropdown('Menu', items), () => menu(app => app.nav({ items })), () => menu(app => app.sidebar({ sections: [{ items }] }))]) parse(view());
});

test('attrs override defaults, options override attrs', () => {
    const defaults = {
        button: ['type'], icon: ['aria-hidden'], image: ['alt', 'loading'], input: ['type', 'aria-describedby'], link: ['rel'],
        nav: ['href'], progress: ['max'], radioGroup: ['role'], sidebar: ['href'], tabs: ['aria-label'],
    };
    for (const [name, keys] of Object.entries(defaults)) for (const key of keys) {
        const values = options => parse(build(name, options)).map(el => String(el.attrs[key])).filter(value => /attrs|option/.test(value));
        assert.match(values({ attrs: { [key]: 'attrs' } }).join(), /^(\S+ )?attrs( \S+)?$/, `${name}: ${key}`);
        if (name === 'button') continue; // Its option type is a color
        assert.match(values({ attrs: { [key]: 'attrs' }, [key]: 'option' }).join(), /^(\S+ )?option( \S+)?$/, `${name}: ${key}`);
    }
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
        assert.deepEqual(read(build(name, Object.fromEntries(keys.map(key => [key, value])))), read(plain));
        assert.doesNotMatch(build(name, { value, placeholder: value, disabled: value, checked: value, selected: value }), /undefined|null/);
    }
});

test('components get an id without one of yours', () => {
    const named = Object.keys(builders).filter(name => parse(build(name)).some(el => el.attrs.id));
    assert.deepEqual(named, ['accordion', 'canvas', 'checkbox', 'dropdown', 'input', 'radioGroup', 'select', 'table', 'tabs', 'textarea', 'nav', 'sidebar']);
});

eachBuilder('an element with a handler has an id to reach it by', name => {
    for (const event of events[name] ?? ['click']) {
        const elements = parse(build(name, { ['on' + event]: () => {} })).filter(el => 'data-kit-bind' in el.attrs);
        assert.ok(elements.length && elements.every(el => el.attrs.id), event);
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

test('a hollow badge keeps its type and own classes', () => {
    assert.equal(build('badge', { hollow: false }), build('badge'));
    const [{ attrs }] = parse(build('badge', { type: 'success', hollow: true, className: 'extra' }));
    assert.deepEqual(attrs, { class: 'badge badge-success badge-hollow extra' });
});

test('icons stand in one group each and are hidden from assistive technology until they get a name', () => {
    const groups = Object.values(iconGroups).flatMap(Object.keys);
    assert.deepEqual(Object.keys(icons), groups, 'An icon is missing or stands in two groups');
    for (const outline of Object.values(icons)) assert.match(outline, /^<path( fill="currentColor")? d="M[\d\s.,a-zA-Z-]+"\/>$/);
    const attrs = options => parse(app.icon('', options))[0].attrs;
    assert.deepEqual(attrs(), { 'aria-hidden': 'true', class: 'icon' });
    for (const name of ['aria-label', 'aria-labelledby']) {
        assert.deepEqual(attrs({ [name]: 'mail' }), { role: 'img', [name]: 'mail', class: 'icon' });
        assert.deepEqual(attrs({ [name]: 'mail', role: 'note', 'aria-hidden': false }), { role: 'note', [name]: 'mail', 'aria-hidden': 'false', class: 'icon' });
    }
    const svg = '<svg viewBox="0 0 16 16"></svg>';
    assert.equal(app.icon(svg), `<span aria-hidden="true" class="icon">${svg}</span>`);
});

test('an undefined option is the same as none', () => {
    const items = [{ text: 'A', id: undefined }, { text: 'B', id: undefined, onclick() {} }, { text: 'C', id: 'own' }];
    const ids = parse(app.dropdown('Menu', items, { id: 'x' })).filter(el => el.attrs.class === 'dropdown-item').map(el => el.attrs.id);
    assert.deepEqual(ids, ['x-menu-item-0', 'x-menu-item-1', 'own']);
    const panel = options => parse(build('tabs', { id: 't', panel: options })).find(el => el.attrs.role === 'tabpanel').attrs;
    assert.deepEqual(panel({ padding: undefined }), panel());
    assert.notDeepEqual(panel({ padding: 0 }), panel());
});

test('groups have a role and a name', () => {
    const group = (html, role) => parse(html).find(el => el.attrs.role === role)?.attrs;
    assert.ok(group(build('radioGroup'), 'radiogroup'));
    assert.equal(group(build('tabs'), 'tablist')['aria-label'], 'Tabs');
    const named = group(build('tabs', { 'aria-label': raw, 'aria-labelledby': 'title' }), 'tablist');
    assert.deepEqual([named['aria-label'], named['aria-labelledby']], [raw, 'title']);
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
            const event = new Event(type, { cancelable: true });
            if (name === 'radioGroup') Object.defineProperty(event, 'target', { value: { type: 'radio', name: raw } }); // Bubbles from a radio
            el.dispatchEvent(event);
            if (calls.length > before) targets.add(el);
        }
        assert.equal(targets.size, 1, way);
        assert.equal(calls.length, types.length, way);
        for (const [el] of calls) assert.ok(name === 'radioGroup' ? el.name === raw : targets.has(el), way);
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
