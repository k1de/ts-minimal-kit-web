// Just enough DOM to insert markup and fire events in Node.js. Layout, focus and dialogs belong to browser.mjs.
import assert from 'node:assert/strict';

const decode = text => text.replace(/&(lt|gt|quot|#39|amp);/g, (_, name) => ({ lt: '<', gt: '>', quot: '"', '#39': "'", amp: '&' })[name]);

export class Element extends EventTarget {
    style = { setProperty(name, value) { this[name] = value; } };
    dataset = {};
    children = [];
    classes = new Set();
    classList = { add: name => this.classes.add(name), toggle: (name, on) => { this.classes[on ? 'add' : 'delete'](name); } };
    content = this; // <template>
    constructor(name = 'div', attrs = {}) {
        super();
        this.tagName = name.toUpperCase();
        this.attrs = attrs;
        if (attrs['data-kit-bind']) this.dataset.kitBind = attrs['data-kit-bind'];
    }
    set innerHTML(html) { this.html = html; this.children = parse(html); }
    get innerHTML() { return this.html; }
    querySelectorAll(selector) { return selector === '[data-kit-bind]' ? this.children.filter(el => el.dataset.kitBind) : []; }
    querySelector() { return new Element(); }
    append(el) { this.html = (this.html ?? '') + el.html; this.children.push(...el.children); }
    insertAdjacentHTML(_position, html) { this.append(Object.assign(new Element(), { innerHTML: html })); }
    contains() { return false; }
    click() { this.dispatchEvent(new Event('click', { cancelable: true })); }
    getAttribute(name) { return this.attrs[name] ?? null; }
    setAttribute(name, value) { this.attrs[name] = value; }
    removeAttribute(name) { delete this.attrs[name]; }
}

/** Strict on purpose: every tag closes, no attribute repeats, no stray "<" */
export function parse(html) {
    const elements = [];
    const open = [];
    let tags = 0;
    for (const [, close, name, source] of html.matchAll(/<(\/?)([a-z][a-z0-9]*)((?:\s+[^\s="<>]+(?:="[^"<>]*")?)*)\s*>/g)) {
        tags++;
        if (close) {
            assert.equal(open.pop(), name, html);
            continue;
        }
        const attrs = {};
        for (const [, key, value = ''] of source.matchAll(/([^\s=]+)(?:="([^"]*)")?/g)) {
            assert.ok(!(key in attrs), key + ' repeats in ' + html);
            attrs[key] = decode(value);
        }
        elements.push(new Element(name, attrs));
        if (!['hr', 'img', 'input', 'col'].includes(name)) open.push(name);
    }
    assert.deepEqual(open, [], html);
    assert.equal(tags, html.split('<').length - 1, html);
    return elements;
}
