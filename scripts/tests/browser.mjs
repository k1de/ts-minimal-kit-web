// Run after building SHOWCASE. Use a disposable profile even when Chrome is already running.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

function check() {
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
    app.modal(content, { gap: 8, style: { maxHeight: 160 } });
    const card = get('content');
    assert(card.scrollHeight === card.clientHeight && card.offsetHeight > 160, 'Dialog shrank its content');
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

    app.html(app.flex([
        app.badge('1', { id: 'digit' }), app.badge('Active', { id: 'status' }),
        app.div('', { style: { height: 80 } }),
    ]));
    const digit = get('digit');
    const status = get('status');
    assert(digit.offsetWidth === digit.offsetHeight && digit.offsetHeight > 0, 'Single-digit badge stretched');
    assert(status.offsetWidth > digit.offsetWidth && status.offsetHeight === digit.offsetHeight, 'Badge label clipped');

    const section = document.querySelector('.sidebar-section');
    const start = el => el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).paddingLeft);
    assert(start(section.querySelector('.sidebar-title')) === start(section.querySelector('.sidebar-item')), 'Sidebar alignment');

    app.onHashChange('utilities');
    const css = get('utils-css-content').querySelector('code.language-css');
    assert(css?.textContent === get('utils.css').textContent, 'Utility source lost markup');

    app.onHashChange('layouts');
    document.documentElement.style.fontSize = '32px';
    const large = document.querySelector('[data-gap="l"]');
    const gap = get('gap');
    const source = get('source').querySelector('code');
    large.click();
    assert(gap.valueAsNumber === parseFloat(getComputedStyle(get('preview-card')).rowGap), 'Gap slider');
    assert(gap.getAttribute('aria-valuetext') === '48 px' && gap.labels[0].textContent === 'Gap · 48 px', 'Gap label');
    const slide = (input, value) => {
        input.focus();
        input.valueAsNumber = value;
        input.dispatchEvent(new Event('input'));
        assert(document.activeElement === input, 'Slider lost focus');
    };
    slide(get('padding'), 14.5);
    assert(large.ariaPressed === 'true' && source.textContent.includes("gap: 'l', padding: 14.5"), 'Keep preset');
    slide(gap, 11.5);
    assert(large.ariaPressed === 'false' && source.textContent.includes('gap: 11.5, padding: 14.5'), 'Custom gap');
    assert(getComputedStyle(get('preview-card')).rowGap === '11.5px', 'Gap preview');

    let hits = 0;
    const count = () => hits++;
    app.nav({ items: [{ text: app.checkbox({ label: 'Auto', id: 'auto', onchange: count }) }] });
    app.toast(app.button('Retry', { id: 'retry', onclick: count }), { duration: 0 });
    get('auto-input').click();
    get('retry').click();
    assert(hits === 2, 'Markup in a menu item or toast lost its handlers');
    get('retry').closest('.toast').remove();

    app.toggleSidebar(true);
    for (const rule of get('styles.css').sheet.cssRules) {
        if (rule.media?.mediaText === 'print') rule.media.mediaText = 'all';
    }
    assert(get('main').offsetWidth === get('app').clientWidth && !get('sidebar').offsetWidth, 'Print layout');
}

const chrome = process.env.CHROME || (process.platform === 'darwin'
    ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : 'google-chrome');
const html = readFileSync(new URL('../../.tmp/showcase/offline.html', import.meta.url), 'utf8');
const dir = mkdtempSync(join(tmpdir(), 'kit-browser-'));
try {
    const file = join(dir, 'test.html');
    const run = `try { (${check})(); document.title = 'PASS'; } catch (error) { document.title = 'FAIL ' + error.message; }`;
    writeFileSync(file, html.replace('</body>', () => `<script type="module">${run}</script></body>`));
    const result = execFileSync(chrome, [
        '--headless=new', '--disable-background-networking', '--no-first-run', '--mute-audio', '--window-size=1024,720',
        '--user-data-dir=' + join(dir, 'profile'), '--dump-dom', pathToFileURL(file).href,
    ], { encoding: 'utf8', stdio: 'pipe', timeout: 30000 });
    const title = result.match(/<title>(.*?)<\/title>/)?.[1];
    if (title !== 'PASS') throw new Error(title || 'Browser checks did not run');
    console.log('Browser checks passed');
} finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
}
