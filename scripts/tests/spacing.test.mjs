// Run with: node scripts/test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { ClientApp } from '../../.tmp/test/client/static/client.js';

// Rendering these strings doesn't require constructing a DOM or starting the app.
const app = Object.create(ClientApp.prototype);
globalThis.document = { querySelectorAll: () => [] };
app.bindings = new Map();
app.bindingCounter = 0;
const items = ['<div>A</div>', '<div>B</div>'];
const content = items.join('');
const tabs = [{ label: 'Tab', content }];
const render = (gap) => {
    app.bindingCounter = 0;
    return [
        app.card(content, { gap, padding: gap }),
        app.div(content, { gap, padding: gap }),
        app.stack(items, gap),
        app.flex(items, { gap }),
        app.ul(items, { gap, padding: gap }),
        app.ol(items, { gap, padding: gap }),
        app.input({ id: 'name', label: 'Name', gap, padding: gap }),
        app.textarea({ id: 'bio', hint: 'Optional', gap, padding: gap }),
        app.select({ id: 'choice', options: [], gap, padding: gap }),
        app.checkbox({ id: 'terms', label: 'Accept', gap, padding: gap }),
        app.radioGroup({ name: 'pick', options: [], gap, padding: gap }),
        app.accordion([{ title: 'Details', content, contentOptions: { gap } }], { id: 'a', gap, padding: gap }),
        app.dropdown('Test', [{ text: 'Item' }], { id: 'menu', gap, padding: gap }),
        app.grid(items, { gap }),
        app.separator(gap),
        app.spacer(gap),
        app.tabs(tabs, { id: 'tabs', gap, tab: { padding: gap }, panel: { padding: gap, gap } }),
    ];
};

test('presets, defaults and shorthand', () => {
    assert.deepEqual(render(0), render('0px'));
    assert.deepEqual(render(12), render('12px'));
    assert.equal(app.card(content), '<div class="card">' + content + '</div>');
    assert.equal(app.div(content), '<div>' + content + '</div>');
    assert.equal(app.flex(items), '<div class="flex flex-row gap-m">' + content + '</div>');
    assert.equal(app.stack(items), app.stack(content, { gap: 'm' }));
    assert.doesNotMatch(app.card(content, { padding: 8 }), /stack/);
    assert.match(app.spacer('l'), /height: var\(--space-l\)/);
    assert.equal(app.separator('s', { style: { marginTop: 4 } }), '<hr style="margin-block: var(--space-s); margin-top: 4px">');
    assert.equal(app.spacer(0, { style: 'width: 9px' }), '<div style="height: 0px; width: 9px"></div>');
});

test('main keeps spacing across renders, overlay resets its own spacing', () => {
    const container = () => ({
        style: {}, innerHTML: '', classList: { toggle(name, on) { this[name] = on; } },
        insertAdjacentHTML(_position, html) { this.innerHTML += html; },
    });
    const ui = Object.create(ClientApp.prototype);
    const main = ui.mainContainer = container();
    const overlay = ui.overlayContainer = container();
    ui.main({ gap: 12, padding: 's' });
    ui.html(items[0]);
    ui.append(items[1]);
    assert.equal(main.innerHTML, content);
    ui.clear();
    assert.deepEqual(main.style, { gap: '12px', padding: 'var(--space-s)' });
    assert.equal(main.classList.stack, true);
    ui.overlay(content, { gap: 0, padding: 6 });
    assert.deepEqual(overlay.style, { gap: '0px', padding: '6px' });
    assert.equal(overlay.classList.stack, true);
    ui.overlay('');
    assert.equal(overlay.classList.stack, false);
    assert.deepEqual(overlay.style, { gap: '', padding: '' });
    assert.throws(() => ui.main({ gap: 'l', padding: -1 }), /Invalid padding/);
    assert.equal(main.style.gap, '12px');
    ui.main();
    assert.equal(main.classList.stack, false);
    assert.deepEqual(main.style, { gap: '', padding: '' });
});

test('direct lengths survive every spacing path without becoming HTML attributes or class names', () => {
    for (const value of [0, 12, 12.5, '12px', '0.75rem', '.5em', '5%']) {
        const css = typeof value === 'number' ? value + 'px' : value;
        for (const html of render(value)) {
            assert.ok(html.includes(': ' + css), html);
            assert.doesNotMatch(html, / (gap|padding)=|gap-\d|p-\d/);
        }
    }
    const html = app.tabs(tabs, { id: 't', gap: 4, padding: 12, tab: { padding: 7 }, panel: { gap: 3, padding: 8 } });
    assert.match(html, /padding: 12px/);
    assert.match(html, /gap: 4px/);
    assert.match(html, /padding: 7px/);
    assert.match(html, /gap: 3px; padding: 8px/);
});

test('dynamic values are checked at the component boundary', () => {
    for (const value of [NaN, Infinity, -Infinity, -1, '-1px', '12', '12xp', 'auto', 'none', ' ', null, true, '12px; color:red', '2em" onclick="']) {
        assert.throws(() => app.spacer(value), /Invalid spacer/);
        assert.throws(() => app.grid(items, { gap: value }), /Invalid gap/);
        assert.throws(() => app.card(content, { padding: value }), /Invalid padding/);
    }
    assert.throws(() => app.text('x', { style: { padding: -3 } }), /Invalid padding/);
    assert.throws(() => app.text('x', { style: { width: Infinity } }), /Invalid width/);
});

test('CSS lengths and unitless numbers keep their own semantics', () => {
    const style = { width: 120, marginTop: -4, borderRadius: 3.5, rowGap: 's', zIndex: 2, opacity: 0.6, lineHeight: 1.5 };
    const html = app.card(content, { gap: 12, className: ['one', false, 'two'], style });
    assert.match(html, /gap: 12px; width: 120px; margin-top: -4px; border-radius: 3.5px; row-gap: var\(--space-s\); z-index: 2; opacity: 0.6; line-height: 1.5/);
    assert.match(html, /class="card stack one two"/);
    assert.match(app.div('', { padding: 8, style: 'padding: 3rem' }), /padding: 8px; padding: 3rem/);
    assert.equal(app.div('', { gap: 's', attrs: { style: 'color: red' } }), '<div style="color: red" class="stack gap-s"></div>');
    assert.match(app.table(['X'], { id: 't', styles: [{ width: 100 }] }), /<col style="width: 100px">/);
    assert.match(app.canvas({ id: 'plot', width: 300, height: 100 }), /width="300" height="100"/);
    assert.match(app.textarea({ rows: 4 }), /rows="4"/);
});
