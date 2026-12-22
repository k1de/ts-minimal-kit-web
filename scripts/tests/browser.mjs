// Run after building SHOWCASE. The kit's own server serves the demo, Chrome opens it with a disposable profile.
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Behavior of single components, in the demo page itself */
async function checkComponents() {
    const app = window.showcaseApp;
    const get = id => document.getElementById(id);
    const assert = (ok, message) => { if (!ok) throw new Error(message); };
    const word = 'long'.repeat(60);
    app.html(app.card(
        app.input({ label: word, id: 'name' }) +
        app.input({ label: 'Hidden', type: 'hidden', id: 'token' }) +
        app.checkbox({ label: word }) + app.ul([word]) + app.code(word),
        { id: 'box', gap: 8, style: { width: 240 } }
    ));
    assert(get('box').scrollWidth <= get('box').clientWidth, 'Long text clipped');
    assert(!get('token').parentElement.offsetHeight, 'Hidden field occupies space');
    const name = get('name');
    name.focus();
    assert(!name.getAnimations().some(a => a.transitionProperty?.startsWith('outline')), 'Field outline flashes on focus');
    app.toggle('name', false);
    assert(!get('name').parentElement.offsetHeight, 'Hidden label occupies space');

    app.html(app.dropdown('Actions', [
        { text: 'Skip', hidden: true }, { text: 'First' }, { text: 'Skip', disabled: true },
        { text: 'Skip', className: 'hidden' }, { text: 'Last' },
    ], { id: 'actions' }));
    const trigger = get('actions-btn');
    const menu = get('actions-menu');
    menu.addEventListener('beforetoggle', event => event.preventDefault(), { once: true });
    trigger.click();
    assert(!menu.matches(':popover-open') && trigger.ariaExpanded === 'false', 'Cancelled dropdown marked open');
    window.dispatchEvent(new Event('resize'));
    window.dispatchEvent(new Event('scroll'));
    assert(!menu.style.top, 'Cancelled dropdown was positioned');

    trigger.click();
    assert(trigger.ariaExpanded === 'true' && document.activeElement.textContent === 'First', 'Dropdown focus after retry');
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    assert(document.activeElement.textContent === 'Last', 'Dropdown keyboard navigation');
    trigger.click();
    assert(trigger.ariaExpanded === 'false' && document.activeElement === trigger, 'Dropdown close');

    app.html(app.dropdown('Menu', [{ text: 'One' }], { id: 'outer' }));
    const outer = get('outer-menu');
    get('outer-btn').focus();
    outer.showPopover();
    outer.dispatchEvent(new ToggleEvent('toggle', { oldState: 'closed', newState: 'open' })); // The browser sends it a task later
    assert(get('outer-btn').ariaExpanded === 'true' && outer.style.top !== '', 'Dropdown opened from code');
    assert(document.activeElement === get('outer-btn'), 'Opening from code moved focus');
    outer.hidePopover();
    assert(get('outer-btn').ariaExpanded === 'false', 'Dropdown closed from code');

    const content = app.card(app.text(word) + app.button('OK'), { gap: 8, id: 'content' });
    app.modal(content, { gap: 8, style: { maxHeight: 100 } });
    const card = get('content');
    assert(card.scrollHeight === card.clientHeight && card.offsetHeight > 100, 'Dialog shrank its content');
    const escape = () => {
        const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
        (document.activeElement || document.body).dispatchEvent(event);
        return event.defaultPrevented;
    };
    assert(!escape(), 'Regular modal intercepted Escape');
    app.closeModal();

    let clicks = 0;
    app.modal(app.heading('Required') + app.dropdown('Actions', [{ text: 'OK' }], { id: 'inner' }), {
        id: 'required', block: true, gap: 8, style: { transform: 'translateZ(0)' }, onclick: () => clicks++,
    });
    const dialog = get('required');
    assert(escape(), 'Blocking modal missed Escape');
    get('inner-btn').click();
    assert(get('inner-btn').ariaExpanded === 'true', 'Dropdown did not open');
    escape();
    assert(get('inner-btn').ariaExpanded === 'false' && dialog.open && escape(), 'Escape inside dropdown');
    assert(clicks === 1, 'Dialog missed its content click');
    const seen = [];
    const watch = event => seen.push(event.target);
    document.addEventListener('click', watch);
    // Real clicks carry detail 1; a gesture touching the backdrop lands on the dialog itself
    const box = dialog.getBoundingClientRect();
    const press = (target, x = 0, y = 0) => target.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: x, clientY: y }));
    const release = (x = 0, y = 0) => dialog.dispatchEvent(new PointerEvent('click', { bubbles: true, detail: 1, clientX: x, clientY: y }));
    press(dialog); release(); // Backdrop
    press(get('inner-btn')); release(); // Content to backdrop
    press(dialog); release(box.x + box.width / 2, box.y + box.height / 2); // Backdrop to content
    document.removeEventListener('click', watch);
    assert(clicks === 1 && dialog.open, 'Backdrop triggered dialog action');
    assert(seen.length === 3, 'Backdrop clicks hidden from the page');
    app.toast('Saved', { duration: 0 });
    const dismiss = document.querySelector('.toast-close');
    dismiss.parentElement.getAnimations().forEach(animation => animation.finish()); // Slides in from off-screen
    const spot = dismiss.getBoundingClientRect();
    assert(document.elementFromPoint(spot.x + spot.width / 2, spot.y + spot.height / 2) === dismiss, 'Toast under modal');
    const targets = [];
    const record = event => targets.push(event.target);
    document.addEventListener('click', record);
    const toast = dismiss.parentElement;
    toast.click();
    dismiss.focus();
    dismiss.click();
    assert(targets.length === 2 && targets[0] === toast && targets[1] === dismiss, 'Modal swallowed toast clicks');
    assert(!dismiss.isConnected && clicks === 1 && dialog.open && document.activeElement === dialog, 'Toast dismissal leaked');

    app.toast('Keep', { duration: 0 });
    const keep = document.querySelector('.toast-close');
    app.updateHtml('required', app.div(app.heading('Title') + app.button('OK'), { id: 'section' }));
    get('section').querySelector('button').focus();
    app.updateHtml('section', app.heading('New title'));
    assert(document.activeElement === dialog, 'Nested update lost focus');
    assert(get(dialog.getAttribute('aria-labelledby'))?.textContent === 'New title', 'Stale dialog title');
    app.updateText('required', 'Text');
    assert(!dialog.hasAttribute('aria-labelledby') && dialog.contains(keep), 'Dialog content update');
    app.closeModal();
    assert(get('toast').parentElement === document.body && get('modal').hidden && !escape(), 'Modal cleanup');
    keep.click();
    document.removeEventListener('click', record);
    assert(targets.length === 3 && targets[2] === keep, 'Toast click after modal close');

    let taps = 0;
    app.modal(app.text('Tap', { id: 'tap-text' }), { onclick: () => taps++ });
    const tap = document.querySelector('#modal dialog');
    get('tap-text').addEventListener('pointerdown', event => event.stopPropagation());
    tap.click();
    tap.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); // Backdrop press, then pointercancel: no click
    tap.click();
    assert(taps === 2 && tap.id.startsWith('modal-') && tap.classList.contains('cursor-pointer'), 'Clickable dialog');
    const middle = tap.getBoundingClientRect();
    get('tap-text').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); // The child stops propagation
    tap.dispatchEvent(new PointerEvent('click', { bubbles: true, detail: 1, clientX: middle.x + middle.width / 2, clientY: middle.y + middle.height / 2 }));
    assert(taps === 3 && tap.open, 'Stale backdrop flag');
    app.closeModal();

    app.modal(app.button('OK'), { id: 'named', 'aria-label': 'Explicit', block: true });
    app.updateHtml('named', app.heading('Replacement'));
    assert(get('named').ariaLabel === 'Explicit' && !get('named').hasAttribute('aria-labelledby'), 'Explicit dialog name');
    app.updateHtml('modal', '');
    assert(get('toast').parentElement === document.body && !escape(), 'Clearing the modal slot lost toasts or leaked Escape');

    app.modal(app.input({ onfocus: () => app.closeModal() }));
    assert(get('modal').hidden && get('toast').parentElement === document.body, 'Closing on focus lost toasts');
    app.html(app.button('Open', { id: 'open' }));
    get('open').focus();
    get('open').onfocus = () => app.modal(app.button('Next'), { id: 'next', block: true });
    app.modal(app.button('First'));
    app.closeModal();
    assert(get('next')?.open && get('next').contains(get('toast')), 'Focus restoration discarded the new dialog');
    get('open').onfocus = null;
    app.closeModal();

    document.addEventListener('beforetoggle', e => e.preventDefault(), { once: true, capture: true });
    app.modal(app.button('Cancel'), { block: true });
    assert(get('modal').hidden && !escape(), 'Cancelled showModal leaked Escape');

    const canvas = app.canvas({ id: 'canvas', width: 200, height: 100 });
    const wide = { style: { width: 480 } };
    for (const html of [
        app.stack(canvas, wide), app.flex([canvas], { ...wide, direction: 'col' }),
        app.flex([canvas, app.div('', { style: { height: 175 } })], wide),
    ]) {
        app.html(html);
        assert(get('canvas').offsetWidth === 200 && get('canvas').offsetHeight === 100, 'Canvas stretched');
    }
    app.html(app.stack(canvas, { style: { width: 140 } }));
    const narrow = get('canvas');
    assert(narrow.offsetWidth === 140 && narrow.offsetHeight === 70, 'Canvas overflow or distortion');
    assert(narrow.width === 200 && narrow.height === 100, 'Canvas resolution changed');

    // Badges, icons and spinners take the height of the line they stand in, a single digit is a circle
    const size = el => el.getBoundingClientRect();
    const same = (...values) => Math.max(...values) - Math.min(...values) < 0.25;
    for (const [name, place] of Object.entries({
        text: content => app.text(content),
        ...Object.fromEntries([1, 2, 3, 4, 5, 6].map(level => ['h' + level, content => app.heading(content, level)])),
        ...Object.fromEntries(['nav-item', 'sidebar-title', 'sidebar-item'].map(className => [className, content => app.div(content, { className })])),
        list: content => app.ul([content]),
        button: content => app.button(content),
        alert: content => app.alert(content),
        label: content => app.input({ label: content }),
        tab: content => app.tabs([{ label: content, content: '' }]),
        accordion: content => app.accordion([{ title: content, content: '' }]),
        header: content => app.table([['Text']], { headers: [content] }),
        table: content => app.table([[content], ['Text']]),
        'compact table': content => app.table([[content], ['Text']], { className: 'table-compact' }),
        row: content => app.flex([content, app.div('', { style: { height: 80 } })]),
        column: content => app.stack([content, app.text('Text')]),
    })) {
        const heights = ['Text', app.badge('1'), app.badge('8'), app.badge('Active'), app.badge(''), app.icon(''), app.image('', { className: 'icon' }), app.spinner(), app.span('Text ' + app.badge('Active') + app.spinner())].map(content => {
            app.html(app.div(place(content), { id: 'place' }));
            const badge = get('place').querySelector('.badge');
            if (badge) {
                const { width, height } = size(badge);
                assert(height > 0 && same(width, height) === (badge.textContent !== 'Active'), `${name}: badge ${width}x${height}`);
                if (badge.textContent) assert(parseFloat(getComputedStyle(badge).paddingLeft) > height / 5, name + ': badge label touches the edge');
            }
            for (const sign of get('place').querySelectorAll('.icon, .spinner')) {
                const { width, height, marginTop, marginBottom } = getComputedStyle(sign);
                const line = getComputedStyle(sign.parentElement).lineHeight;
                assert(width === height && same(parseFloat(height) + parseFloat(marginTop) + parseFloat(marginBottom), parseFloat(line)), `${name}: ${sign.classList} ${width}x${height} in ${line}`);
            }
            return size(get('place')).height;
        });
        assert(same(...heights), name + ': a badge, icon or spinner changed the line ' + heights);
    }
    app.html(app.badge('8', { id: 'large', style: { fontSize: 40 } }));
    assert(size(get('large')).height > 40 && same(size(get('large')).width, size(get('large')).height), 'Large badge');
    app.html(app.flex([app.spinner({ id: 'large', style: { fontSize: 40 } }), app.div('', { style: { flex: '0 0 100%' } })], { className: 'flex-nowrap' }));
    assert(get('large').offsetWidth === 40 && get('large').offsetHeight === 40, 'Large spinner squeezed');
    for (const className of ['', 'table-compact']) {
        app.html(app.table(['1', '2', '3'], { id: 'plain', className }) + app.table(['2', '3'], { id: 'headed', className, headers: ['1'] }));
        assert(same(size(get('plain')).height, size(get('headed')).height), className + ' table header is not as tall as a row');
    }

    // A whole SVG from any set keeps its own field and colors, or takes the color of the text
    const shape = '<path d="M0 0h9v9z"/></svg>';
    app.html(app.text(app.icon('<svg width="16" height="16" viewBox="0 0 16 16">' + shape) +
        app.icon('<svg width="48" height="48" viewBox="0 0 48 48" fill="none" stroke="red" stroke-width="3">' + shape), { id: 'foreign', style: { color: 'rgb(1, 2, 3)' } }));
    const [filled, outlined] = [...get('foreign').querySelectorAll('.icon > svg')].map(svg => {
        const [inner, outer] = [svg.firstChild.getBoundingClientRect(), size(svg.parentElement)];
        assert(same(inner.width, outer.width * 9 / svg.viewBox.baseVal.width), `Foreign icon is drawn ${inner.width}px wide in ${outer.width}px`);
        return getComputedStyle(svg.firstChild);
    });
    assert(filled.fill === 'rgb(1, 2, 3)' && filled.stroke === 'none', 'Filled icon lost its fill');
    assert(outlined.fill === 'none' && outlined.stroke === 'rgb(255, 0, 0)' && outlined.strokeWidth === '3px', 'Outlined icon lost its colors');

    // A spinner and a progress bar are drawn in the color of the text or of their type
    app.html(app.div(app.spinner() + app.progress(40), { id: 'text-color', style: { color: 'rgb(1, 2, 3)' } }) + app.spinner({ type: 'danger' }) + app.progress(6.4, { id: 'bar', type: 'danger', max: 10 }));
    for (const el of get('text-color').children) assert(getComputedStyle(el).color === 'rgb(1, 2, 3)', el.className + ' has a color of its own');
    assert(getComputedStyle(document.querySelector('.spinner-danger')).borderTopColor === 'rgb(224, 49, 49)', 'Spinner lost its type color');
    assert(getComputedStyle(get('bar')).color === 'rgb(224, 49, 49)' && get('bar').offsetHeight === 8 && get('bar').position === 0.64, 'Progress bar');
    app.setVal('bar', '7');
    assert(get('bar').position === 0.7, 'Progress bar did not move');

    // Controls share one height, so they line up in a row and never stretch a table row
    const field = { 'aria-label': 'Field' };
    const controls = {
        button: app.button('Text'), 'button with an icon': app.button(app.icon('') + 'Text'), 'icon button': app.button(app.icon(''), { className: 'btn-icon' }),
        dropdown: app.dropdown('Text', []), input: app.input(field), date: app.input({ ...field, type: 'date' }), file: app.input({ ...field, type: 'file' }),
        'input with an icon': app.div(app.icon('') + app.input(field), { className: 'input-icon' }), select: app.select({ ...field, options: [{ value: '', text: 'Text' }] }),
    };
    app.html(app.flex(Object.values(controls), { id: 'controls' }) + app.tabs([{ label: 'Text', content: '' }]) +
        app.table([['Text'], ...Object.values(controls).map(html => [html])], { id: 'rows' }));
    const height = size(document.querySelector('.nav-item')).height;
    [...get('controls').children].forEach((el, i) => assert(same(size(el).height, height), `${Object.keys(controls)[i]} is ${size(el).height}px, not ${height}`));
    assert(same(size(document.querySelector('.tab')).height, height), `tab is ${size(document.querySelector('.tab')).height}px, not ${height}`);
    for (const control of ['', '2.75rem']) { // The second is for fingers
        document.documentElement.style.setProperty('--control', control);
        const rows = [...get('rows-table').rows].map(row => size(row).height);
        assert(same(...rows), 'A control stretched its table row: ' + rows);
    }
    document.documentElement.style.removeProperty('--control');
    const square = size(document.querySelector('.btn-icon'));
    assert(same(square.width, square.height), 'Icon button is not square');

    const file = get('rows-table').querySelector('[type="file"]'); // Not stretched there
    file.style.minHeight = 0;
    assert(same(size(file).height, height), 'A file field has empty space under its button');

    // Inline markup does not break a menu item into columns, an icon stands apart from its label
    const between = (first, second) => {
        const range = document.createRange();
        range.setStartAfter(first);
        range.setEndAfter(second);
        return range.getBoundingClientRect().left - size(first).right;
    };
    for (const className of ['nav-item', 'sidebar-item', 'dropdown-item', 'tab', 'sidebar-brand', 'btn']) {
        app.html(app.div('Us' + app.span('er') + 's', { id: 'plain', className: [className, 'w-fit'] }) +
            app.div(app.icon('') + 'Users', { id: 'marked', className: [className, 'w-fit'] }) +
            app.div(app.icon('') + 'Users', { id: 'apart', className: [className, 'gap-m'] }));
        const [marked, plain] = [get('marked').firstChild, get('plain').querySelector('span')];
        assert(same(between(marked, marked.nextSibling), 6), `${className}: the label is ${between(marked, marked.nextSibling)}px from its icon`);
        assert(getComputedStyle(get('apart')).columnGap === '16px', className + ' with an icon ignores utilities');
        if (className !== 'btn') assert(same(between(plain, plain.nextSibling), 0), className + ' broke a word with inline markup');
    }

    // Ghost buttons keep their type, signs drawn with color alone keep it in forced colors or follow the text
    app.html(app.button('Text', { id: 'ghost', type: 'danger', className: 'btn-ghost' }) + app.div(app.badge('') + app.spinner() + app.progress(1), { id: 'signs' }));
    assert(getComputedStyle(get('ghost')).color === 'rgb(224, 49, 49)', 'Ghost button lost its type color');
    for (const el of get('signs').children) assert(getComputedStyle(el).forcedColorAdjust === 'preserve-parent-color', el.className + ' is invisible in forced colors');

    // Labels stay on one line inside their padding: a narrow table scrolls, a tight row takes the space from its text
    const whole = el => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const css = getComputedStyle(el);
        const room = el.clientWidth ? el.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight) + 1 : Infinity;
        return new Set([...range.getClientRects()].map(rect => Math.round(rect.top))).size === 1
            && range.getBoundingClientRect().width <= room;
    };
    const badge = app.badge('In progress');
    const button = app.button('Load more');
    const row = { className: 'flex-nowrap', gap: 's' };
    for (const [name, html] of Object.entries({
        table: app.table([[badge, button, app.link('Documentation', { href: '#' })]]),
        row: app.flex([app.text('Some long description'), badge, button], row),
        'equal buttons': app.flex(['Go', 'Download'].map(text => app.button(text, { className: 'flex-1' })), row),
        'dropdown row': app.flex([app.text('Some long description'), app.dropdown('Options', [])], row),
    })) {
        app.html(app.div(html, { id: 'labels', style: { width: name === 'row' ? 280 : 170 } }));
        for (const el of get('labels').querySelectorAll('.badge, .btn, a')) assert(whole(el), name + ' broke ' + el.textContent);
    }

    app.html(app.alert(app.div('Text'), { id: 'alert', type: 'danger' }));
    assert(getComputedStyle(get('alert').firstChild).color === getComputedStyle(get('alert')).color, 'Markup lost the alert color');

    const section = document.querySelector('.sidebar-section');
    const start = el => el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).paddingLeft);
    assert(start(section.querySelector('.sidebar-title')) === start(section.querySelector('.sidebar-item')), 'Sidebar alignment');

    // Under the navigation bar the sidebar brand is not a second logo, alone it is the only one
    const brand = id => { const { fontSize, color } = getComputedStyle(get(id)); return [parseFloat(fontSize), color]; };
    const [[logo, primary], [title, plain]] = [brand('nav-brand'), brand('sidebar-brand')];
    assert(title < logo && plain !== primary, `Two logos: ${logo}px and ${title}px`);
    app.toggleNav(false);
    assert(String(brand('sidebar-brand')) === String([logo, primary]), 'The only visible brand is not a logo');
    app.toggleNav(true);
    const own = document.head.appendChild(document.createElement('style'));
    own.textContent = '.sidebar-brand { color: rgb(1, 2, 3) }';
    assert(brand('sidebar-brand')[1] === 'rgb(1, 2, 3)', 'The styles of an app lose to the kit');
    own.remove();
    app.nav();
    assert(String(brand('sidebar-brand')) === String([logo, primary]), 'The only brand is not a logo');

    app.onHashChange('utilities');
    while (get('utilities-source').querySelector('.spinner')) await new Promise(requestAnimationFrame);
    const source = get('utilities-source').querySelector('code.language-css');
    assert(source.textContent === await (await fetch('utils.css')).text(), 'Utility source lost markup');

    app.onHashChange('forms');
    for (const theme of ['dark', 'light']) {
        app.toggleTheme();
        assert(get('theme-' + theme).checked, 'The theme setting does not follow the theme');
    }

    app.onHashChange('layouts');
    document.documentElement.style.fontSize = '32px';
    const large = get('gap-l');
    const gap = get('gap');
    const snippet = () => get('preview').querySelector('code').textContent;
    large.click();
    assert(gap.valueAsNumber === parseFloat(getComputedStyle(get('preview-card')).rowGap), 'Gap slider');
    assert(gap.labels[0].textContent === 'Gap · 48 px', 'Gap label');
    const slide = (input, value) => {
        input.focus();
        input.valueAsNumber = value;
        input.dispatchEvent(new Event('input'));
        assert(document.activeElement === input, 'Slider lost focus');
    };
    slide(get('padding'), 14);
    assert(large.ariaPressed === 'true' && snippet().includes("gap: 'l', padding: 14 "), 'Keep preset');
    slide(gap, 10);
    assert(large.ariaPressed === 'false' && snippet().includes('gap: 10, padding: 14 '), 'Custom gap');
    assert(getComputedStyle(get('preview-card')).rowGap === '10px', 'Gap preview');

    let hits = 0;
    app.toast(app.button('Retry', { id: 'retry', onclick: () => hits++ }), { duration: 0 });
    get('retry').click();
    assert(hits === 1, 'Markup in a toast lost its handlers');
    get('retry').closest('.toast').remove();
    for (const text of ['Success!', word, app.heading('Title') + word]) {
        app.toast(text, { duration: 0 });
        const close = document.querySelector('.toast-close');
        close.focus(); // Shows the button
        for (const animation of close.parentElement.getAnimations({ subtree: true })) animation.finish();
        const range = document.createRange();
        range.setEndBefore(close);
        range.setStart(close.parentElement, 0);
        const gap = size(close).left - Math.max(...[...range.getClientRects()].map(rect => rect.right));
        assert(gap >= 3, `The close button is ${gap}px from the text`);
        const { paddingLeft, paddingRight } = getComputedStyle(close.parentElement);
        assert(paddingLeft === paddingRight, 'A toast is not symmetrical while its button is hidden');
        const box = size(get('toast'));
        assert(size(close).right <= box.right && size(close).top >= box.top, 'The close button is cut off');
        close.click();
    }

    // A toast stays under the mouse, even if a modal takes it, and leaves after it. A tap does not hold it
    const wait = time => new Promise(resolve => setTimeout(resolve, time));
    const { matchMedia } = window;
    let mouse = true;
    window.matchMedia = () => ({ matches: mouse });
    let over = true;
    const timed = () => {
        app.toast('Text', { duration: 100 });
        const toast = document.querySelector('.toast');
        toast.matches = () => over; // A page cannot move the pointer
        return toast;
    };
    const held = timed();
    app.modal('Text');
    await wait(300);
    assert(held.isConnected, 'A toast left from under the mouse');
    app.closeModal();
    over = false;
    await wait(700);
    assert(!held.isConnected, 'A toast stayed after the mouse');
    over = true;
    mouse = false;
    const tapped = timed();
    await wait(300);
    assert(!tapped.isConnected, 'A tap held a toast');
    window.matchMedia = matchMedia;

    app.toggleSidebar(true);
    for (const rule of [...document.styleSheets].flatMap(sheet => [...sheet.cssRules])) {
        if (rule.media?.mediaText === 'print') rule.media.mediaText = 'all';
    }
    assert(get('main').offsetWidth === get('app').clientWidth && !get('sidebar').offsetWidth, 'Print layout');
}

/** Rules for every demo page at three widths in both themes, then after a click on every button */
async function checkPages() {
    const frame = document.body.appendChild(document.createElement('iframe'));
    const problems = new Set();
    let views = 0;
    let clicks = 0;
    for (const width of [1280, 768, 360]) {
        Object.assign(frame.style, { width: width + 'px', height: '800px', border: 0 });
        frame.src = '/?' + width;
        await new Promise(resolve => { frame.onload = resolve; });
        const view = frame.contentWindow;
        const { document: page, showcaseApp: app } = view;
        let where = '';
        const report = message => problems.add(`${where}: ${message}`);
        for (const level of ['warn', 'error']) view.console[level] = (...args) => report(args.join(' '));
        view.addEventListener('error', event => report(event.message));
        view.addEventListener('unhandledrejection', event => report(event.reason));

        const name = el => `<${el.tagName.toLowerCase()}${el.id && '#' + el.id}${el.className && '.' + [...el.classList].join('.')}> ${el.textContent.trim().slice(0, 30)}`;
        const inspect = root => {
            const ids = new Set();
            for (const { id } of page.querySelectorAll('[id]')) ids.size === ids.add(id).size && report('id repeats: ' + id);
            if (page.querySelector('[data-kit-bind]')) report('markup without its handlers');
            if (page.documentElement.scrollWidth > view.innerWidth) report('page scrolls sideways');
            const top = page.getElementById('nav').getBoundingClientRect().bottom;
            for (const el of page.querySelectorAll('.toast, .sidebar:not([hidden])')) {
                const scrolls = el.matches('.sidebar') && view.getComputedStyle(el).position !== 'sticky'; // Phones
                if (!scrolls && el.getBoundingClientRect().top < top - 1) report('menu covers ' + name(el));
            }
            for (const el of root.querySelectorAll('*')) {
                if (!el.checkVisibility() || el.closest('[popover]:not(:popover-open)')) continue;
                for (const key of ['for', 'aria-controls', 'aria-labelledby', 'aria-describedby']) {
                    for (const id of (el.getAttribute(key) ?? '').split(' ')) if (id && !ids.has(id)) report(`${key} points to missing ${id}`);
                }
                if (el.matches('button, a, input, select, textarea') && !(el.textContent.trim() || el.ariaLabel || el.title || el.labels?.length)) {
                    report('no accessible name: ' + name(el));
                }
                // Even text lines and icons keep blocks on a 2px grid
                const { fontSize, lineHeight } = view.getComputedStyle(el);
                const line = parseFloat(el.matches('.icon, .spinner') ? fontSize : lineHeight);
                if (line % 2 && !el.closest('svg')) report(`${line}px is off the grid: ${name(el)}`);
                // Content stays inside its card unless something scrolls or it is placed on purpose
                let box = el.parentElement;
                while (box !== root && !box.matches('.card') && view.getComputedStyle(box).overflowX === 'visible') box = box.parentElement;
                const [inner, outer] = [el, box].map(item => item.getBoundingClientRect());
                if (view.getComputedStyle(box).overflowX === 'visible' && view.getComputedStyle(el).position === 'static'
                    && (inner.right > outer.right + 1 || inner.left < outer.left - 1)) report('sticks out: ' + name(el));
            }
            const texts = page.createTreeWalker(root, NodeFilter.SHOW_TEXT);
            while (texts.nextNode()) {
                const node = texts.currentNode;
                if (!node.parentElement.checkVisibility() || node.parentElement.closest('pre, code, script')) continue;
                if (/undefined|null|NaN|\[object/.test(node.data)) report('leaked value: ' + node.data);
                for (const { index, 0: word } of node.data.matchAll(/\S+/g)) {
                    const range = page.createRange();
                    range.setStart(node, index);
                    range.setEnd(node, index + word.length);
                    if (range.getBoundingClientRect().height > 1.9 * parseFloat(view.getComputedStyle(node.parentElement).fontSize)
                        && new Set([...range.getClientRects()].map(rect => Math.round(rect.top))).size > 1) report('word broken: ' + word);
                }
            }
        };
        const frames = async () => { for (let i = 0; i < 2; i++) await new Promise(view.requestAnimationFrame); };
        for (const theme of ['light', 'dark']) {
            app.toggleTheme(theme);
            for (const hash of Object.keys(app.pages)) {
                where = `${hash} ${width}px ${theme}`;
                view.location.hash = hash;
                await frames();
                inspect(page.body);
                views++;
                if (theme === 'dark') continue;
                for (const button of page.querySelectorAll('#main button:enabled')) {
                    if (!button.isConnected) continue;
                    where = `${hash} ${width}px, click on ${button.textContent.trim()}`;
                    button.click();
                    clicks++;
                    await frames();
                    inspect(page.querySelector('dialog[open]') ?? page.body);
                    app.closeModal();
                }
                if (view.location.hash !== '#' + hash) view.location.hash = hash;
            }
        }
    }
    if (problems.size) throw new Error([`${problems.size} problems`, ...[...problems].slice(0, 30)].join('\n'));
    return `Browser checks passed: ${views} page views, ${clicks} clicks`;
}

const port = await new Promise(resolve => {
    const probe = createServer().listen(0, '127.0.0.1', () => {
        const { port } = probe.address();
        probe.close(() => resolve(port));
    });
});
const showcase = fileURLToPath(new URL('../../.tmp/showcase', import.meta.url));
process.argv.push('--host', '127.0.0.1', '--port', String(port), '--public', showcase);
const { api, hooks } = await import('../../dist/app.js');
hooks.before.push((_req, res, url) => {
    if (url.pathname !== '/check') return;
    const run = `(${checkComponents})().then(${checkPages}).catch(error => String(error?.stack ?? error))
        .then(result => fetch('/api/result', { method: 'POST', body: JSON.stringify(result) }));`;
    res.end(readFileSync(join(showcase, 'index.html'), 'utf8').replace('</body>', () => `<script type="module">${run}</script></body>`));
});
const result = new Promise(resolve => api.post('/api/result', async (req, res) => {
    api.json(res, {});
    resolve(await api.parseBody(req));
}));

const chrome = process.env.CHROME || (process.platform === 'darwin'
    ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : 'google-chrome');
const profile = mkdtempSync(join(tmpdir(), 'kit-browser-'));
const browser = spawn(chrome, [
    '--headless=new', '--disable-background-networking', '--no-first-run', '--mute-audio', '--window-size=1024,720',
    '--user-data-dir=' + profile, `http://127.0.0.1:${port}/check`,
], { stdio: 'ignore' });
const closed = new Promise(resolve => browser.once('close', resolve).once('error', resolve));
const outcome = await Promise.race([
    result, closed.then(() => 'Chrome did not run, set CHROME to its path'),
    new Promise(resolve => setTimeout(resolve, 60000, 'Browser checks timed out')),
]);
browser.kill();
await closed;
rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
console.log(outcome);
process.exit(outcome.startsWith('Browser checks passed') ? 0 : 1);
