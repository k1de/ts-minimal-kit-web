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
    app.toggle('name', false);
    assert(!get('name').parentElement.offsetHeight, 'Hidden label occupies space');

    app.html(app.dropdown('Actions', [
        { text: 'Skip', hidden: true }, { text: 'First' }, { text: 'Skip', disabled: true },
        { text: 'Skip', className: 'hidden' }, { text: 'Last' },
    ], { id: 'actions' }));
    get('actions-btn').click();
    assert(document.activeElement.textContent === 'First', 'Dropdown focus');
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    assert(document.activeElement.textContent === 'Last', 'Dropdown keyboard navigation');
    get('actions-btn').click();

    const content = app.card(app.text(word) + app.button('OK'), { gap: 8, id: 'content' });
    app.modal(content, { gap: 8, style: { maxHeight: 160 } });
    const card = get('content');
    assert(card.scrollHeight === card.clientHeight && card.offsetHeight > 160, 'Dialog shrank its content');
    const escape = () => {
        const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
        (document.activeElement || document.body).dispatchEvent(event);
        return event.defaultPrevented;
    };
    assert(!escape(), 'Escape closes a regular modal');
    app.closeModal();

    app.modal(app.text('Required') + app.button('OK'), { block: true, gap: 8 });
    assert(escape(), 'Escape closes a blocking modal');
    app.toast('Saved', { duration: 0 });
    const dismiss = document.querySelector('.toast-close');
    dismiss.parentElement.getAnimations().forEach(animation => animation.finish()); // Slides in from off-screen
    const spot = dismiss.getBoundingClientRect();
    assert(document.elementFromPoint(spot.x + spot.width / 2, spot.y + spot.height / 2) === dismiss, 'Toast under modal');
    app.closeModal();
    assert(get('toast').parentElement === document.body && get('modal').hidden && !escape(), 'Modal cleanup');
    dismiss.click();

    app.html(app.stack(app.canvas({ id: 'canvas', width: 200, height: 100 }), 8));
    assert(get('canvas').offsetWidth === 200, 'Canvas stretched');

    app.onHashChange('layouts');
    document.documentElement.style.fontSize = '32px';
    const large = document.querySelector('[data-gap="l"]');
    const gap = get('gap');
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
    assert(large.ariaPressed === 'true' && get('source').textContent.includes("gap: 'l', padding: 14.5"), 'Keep preset');
    slide(gap, 11.5);
    assert(large.ariaPressed === 'false' && get('source').textContent.includes('gap: 11.5, padding: 14.5'), 'Custom gap');
    assert(getComputedStyle(get('preview-card')).rowGap === '11.5px', 'Gap preview');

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
