# Component Examples

See [SHOWCASE](./src/client/SHOWCASE.ts) for complete screens. Run `npm run build:start:showcase` and open **Layouts** to try spacing.

## Quick Start

```typescript
// src/client/index.ts
import { ClientApp } from './static/client.js';

class App extends ClientApp {
    override start() {
        this.main({ gap: 'l' });
    }

    override onHashChange(hash: string) {
        const help = hash === 'help';
        this.nav({
            brand: 'My App',
            items: [
                { text: 'Home', href: '#home', active: !help },
                { text: 'Help', href: '#help', active: help },
                { text: 'Theme', onclick: () => this.toggleTheme() },
            ],
        });
        const title = help ? 'Help' : 'Home';
        this.setTitle(title);
        this.html(this.heading(title, 1));
        this.append(this.card(
            this.text('Welcome') + this.button('Try it', { onclick: () => this.toast('Ready') }),
            { gap: 'm' }
        ));
    }
}

new App();
```

`start` runs once. `onHashChange` runs on load and on each hash change. Links with an `onclick` handler skip default navigation.

## Layout

Blocks have no automatic bottom margins. Set `gap` on the parent. It separates adjacent visible children, leaves the edges alone and does not propagate into nested groups. Use `padding` for the edges.

```typescript
this.main({ gap: 12, padding: 'l' });
this.append(this.card(this.heading('Profile') + this.text('Details'), { gap: 6, padding: 14 }));
this.append(this.card(this.heading('Storage') + this.text('64% used'), { type: 'warning' })); // A gradient of the type color
this.append(this.stack([this.text('Name'), this.input({ 'aria-label': 'Name' })], 's'));

this.div(content, { gap: '0.75rem', padding: 0 });
this.flex([this.button('A'), this.button('B')], { direction: 'row', gap: 8 });
this.grid(cards, { columns: 3, gap: '2%', padding: 12 });
this.tabs(items, { gap: 0, tab: { padding: 6 }, panel: { gap: 12, padding: 'none' } });
this.overlay(content, { gap: 12 });
this.overlay('');
this.separator(0); // Keep the line, omit its own margins
this.spacer(12.5); // Extra child. In a stack it also gets a gap on each side.
```

### Spacing values

| Value | Meaning |
|---|---|
| `12`, `12.5` | CSS pixels |
| `'s'`, `'m'`, `'l'` | 0.5rem, 1rem, 1.5rem |
| `0`, `'none'` | Explicit zero. `gap-0` aliases `gap-none` |
| `'12px'`, `'0.75rem'`, `'1em'`, `'2%'` | Explicit units. A percentage gap in an auto-height column can resolve to zero |

`Spacing` covers presets and lengths. Use `SpacingPreset` for a lookup keyed by preset names. Layout options reject negative values, non-finite numbers, missing units on strings and CSS fragments.

-   `main()` resets spacing. `append`, `html` and `clear` keep it. A single append can add several siblings.
-   `main`, `div`, `card`, `modal`, `overlay`, lists, radio groups, accordion groups and content, sidebar sections and tab panels become vertical stacks with an explicit gap, even `0`. Padding alone preserves the layout.
-   `stack` and `flex` default to M. `grid` defaults to three columns and L. Flex directions are `row` and `col`. Grid accepts 2–8 columns.
-   `nav.gap` separates brand and menu. `sidebar.gap` separates its direct children. `tabs.gap` separates buttons. `panel.gap` applies inside each panel.
-   `spacer` and `separator` default to M. A custom `style` replaces their default style.

### Numeric styles

In style objects, supported lengths take numbers in pixels. Negative margins and offsets are valid. Spacing properties also accept presets. Unitless values, native HTML dimensions and counts retain their units. String styles use raw CSS. Inline styles take precedence over layout options. Sizes keep a 2px grid: with a `fontSize` of your own use `lineHeight: 'var(--line)'`.

```typescript
this.text('Title', { style: { fontSize: 18, marginBottom: 's', lineHeight: 1.4 } });
this.card(content, { style: { width: 320, maxWidth: '100%', borderRadius: 12, opacity: 0.9 } });
this.table(rows, { styles: [{ width: 120 }, { width: '50%' }] });
this.canvas({ width: 640, height: 480 });
```

### Utility classes

```typescript
this.div(content, { className: 'text-center' });
this.flex(actions, { className: ['items-center', 'w-full'], gap: 's' });
this.button('Save', { type: 'primary', className: ['ml-auto', busy && 'opacity-50'], disabled: busy });
```

See [utils.css](./public/utils.css) for utilities and [styles.css](./public/styles.css) for component modifiers such as `table-compact`. Both appear in `UtilityClass`. Arrays drop `false`, `null` and `undefined`.

On screens up to 768px wide, `flex-1` children in a wrapping row take a full line. Add `flex-nowrap` to the parent to keep them side by side.

## Text and HTML

One rule for the whole kit:

1. Any content is HTML.
2. Escape external data yourself with `escape()`. `br()` escapes too and keeps line breaks.
3. Attributes and field values are escaped automatically.

-   Content covers `text`, `heading`, `link`, `button`, `badge`, `alert`, `toast`, `code`, labels, menu items, titles, select options, table headers and cells, containers and DOM insertion helpers. Handlers inside are bound on insertion. `updateText` inserts plain text.
-   Field values are the `value` of inputs and textareas.
-   A badge, an icon or a spinner takes its size from the text line around it. For a larger one set `style: { fontSize: 32 }`. Next to an image, a button or a field put them in `flex`. A badge without a label is a status dot: `badge('', { type: 'success' })`.
-   Keep option objects, attribute names, CSS and templates under application control. Use `attrs` for extra attributes. Inline event attributes throw. A `javascript:` link loses its `href`, any other address works.

```typescript
this.text(this.escape(user.name), { title: user.name, 'data-user': user.id });
this.div(this.heading('Bio') + this.span(this.br(user.bio)), { gap: 's' });
this.ul(names.map(name => this.escape(name)), { gap: 4 });
this.heading(`Errors ${this.badge('3', { type: 'danger' })}`);
this.toast(this.escape(service.name) + ' ' + this.button('Retry', { onclick: () => this.retry() }));
this.ol(['First', 'Second']);
this.link('Details', { href: '#details' });
this.link('Docs', { href: 'https://example.com', target: '_blank' });
this.image('photo.jpg', { alt: 'Mountains', style: { width: 300, borderRadius: 8 } });
this.code('const n = 1;');
this.code(this.escape(source), { block: true, language: 'typescript' });
```

## Icons

```typescript
import { icons } from './static/icons.js'; // Optional set of outlines

this.button(this.icon(icons.plus) + 'Create', { type: 'primary' });
this.button(this.icon(icons.edit), { className: ['btn-icon', 'btn-ghost'], 'aria-label': 'Edit' });
this.nav({ brand: this.icon(icons.box) + 'Reports', items: [{ text: this.icon(icons.home) + 'Home', href: '#home' }] });
this.div(this.icon(icons.search) + this.input({ type: 'search', 'aria-label': 'Search' }), { className: 'input-icon' });
```

Any other icon works the same way. Keep yours in a file of your own, `static/icons.ts` comes with the kit.

```typescript
const logo = '<path d="M4 4h16v16H4z"/>';                          // An outline on a 24 × 24 field
const heart = '<svg viewBox="0 0 16 16"><path d="..."/></svg>';    // A whole SVG copied from any set

this.icon(logo);
this.icon(heart, { style: { fontSize: 32, color: 'var(--danger)' } });
this.image('photo.jpg', { className: ['icon', 'rounded-ellipse'] }); // An image of the same size
```

An icon takes the color of the text. A whole SVG with colors of its own keeps them. Icons are hidden from screen readers until they get an `aria-label`.

## Navigation & DOM

```typescript
this.sidebar({
    brand: 'My App',
    gap: 'm',
    sections: [{
        title: 'Reports', gap: 's',
        items: [{ text: 'Inbox (3)', href: '#inbox', active: hash === 'inbox', type: 'primary' }],
    }],
});
this.toggleNav();          // Toggle, or pass true / false
this.toggleSidebar(false);
this.toggleStickyMenus(true); // Menus stay in view while the page scrolls
this.updateText('nav-brand', 'New name');

this.go('#help');
this.go('/page?q=1#top', true); // New tab
this.go();                      // Reload
this.getHash();                 // Without #
this.getParam('q');             // string | null
this.getParams();               // URLSearchParams
this.scrollToElement('top', false);

const id = this.generateId('result');
this.clear();
this.append(this.div('', { id }));
this.updateText(id, user.name);
this.updateHtml(id, this.badge('Active', { type: 'success' }));
this.toggle(id, true);
this.on(id, 'click', () => this.toggleTheme());
this.get(id)?.focus();
this.getTheme();
this.toggleTheme('dark');
```

`active` sets the class and `aria-current="page"`. Rebuild menus to change it. Rebuilding keeps visibility. The first call shows a menu unless you already set its visibility.

Load data first, then build interactive HTML and insert it right away. An async view may return it: `this.html(await this.usersView())`. `html`, `append`, `updateHtml` and the kit's menu, overlay and modal methods bind handlers on insertion. Markup you assign to `element.innerHTML` yourself gets its handlers when the current task ends. For an element outside the document call `this.bind(element)`. Unused handlers then expire, inserting such markup later logs a warning. Build fresh markup for each render.

## Forms

```typescript
this.input({
    id: 'email', type: 'email', required: true, autocomplete: 'email',
    label: 'Email', hint: 'Used for receipts', gap: 6,
    oninput: el => console.log(el.validity.valid),
    onkeydown: (el, event) => { if (event.key === 'Enter') el.reportValidity(); },
});
this.textarea({ id: 'message', label: 'Message', rows: 4, maxlength: 500 });
this.select({
    label: 'Country', selected: 'uk',
    options: [{ value: 'us', text: 'United States' }, { value: 'uk', text: 'United Kingdom' }],
    onchange: el => console.log(el.value),
});
this.checkbox({ id: 'agree', label: 'I agree', onchange: el => console.log(el.checked) });
this.radioGroup({
    name: 'size', selected: 's', gap: 's', role: 'radiogroup', 'aria-label': 'Size',
    options: [{ value: 's', text: 'Small' }, { value: 'l', text: 'Large' }],
    onchange: el => console.log(el.value),
});
this.val('email');
this.setVal('email', '');
```

`label` and `hint` add a wrapper with a linked label and description. Field spacing applies to the wrapper. The field keeps its ID. Checkbox spacing separates the box and its label. Text inputs and textareas also support `onchange`, `onfocus` and `onblur`. A checkbox uses `agree` for its wrapper and `agree-input` for its input. Radios use `name-value`.

Buttons do not submit a native `<form>` unless you ask: `this.button('Send', { attrs: { type: 'submit' } })`.

## UI Components

```typescript
this.button('Save', { type: 'primary', onclick: () => this.save() });
this.dropdown('Actions', [
    { text: 'Edit', onclick: () => this.edit() },
    { text: 'Delete', disabled: true },
], { gap: 4, padding: 6 });
this.spinner({ 'aria-label': 'Loading', role: 'status' });
this.progress(40, { id: 'upload', type: 'primary', 'aria-label': 'Upload' }); // Of 100, or of your max
this.setVal('upload', '60');
this.alert('Check your email', { type: 'warning' });
this.toast('Saved', { type: 'success' });
this.toast('Review changes', { duration: 0 }); // Stays until dismissed

this.modal(
    this.heading('Confirm') + this.button('Done', { onclick: () => this.closeModal() }),
    { gap: 'm', block: true }
);
```

`type` is `primary`, `success`, `warning` or `danger` for buttons, badges, cards, alerts, toasts, spinners, progress bars and menu items. No type is the same as `'default'`. A spinner and a progress bar without a type take the color of the text.

A toast stays while the mouse is over it. The close button appears with it, on touch screens it is always there.

Dialogs use the first heading as their accessible name unless explicitly labelled. Escape and backdrop clicks dismiss ordinary dialogs. Provide an explicit exit for `block: true`. Dropdowns use native popovers and support arrow keys and Escape. Their spacing applies to the menu.

```typescript
this.tabs([
    { label: 'Overview', content: this.text('Summary') },
    { label: 'Tasks', content: this.text('Today') },
], {
    label: 'Project', activeIndex: 1, panel: { gap: 8 },
    onchange: el => console.log(el.dataset.activeIndex),
});
this.accordion([
    { title: 'Summary', content: this.text('Overview'), open: true },
    { title: 'Details', content: details, contentOptions: { gap: 8, className: 'scroll-x' } },
], { gap: 's' });
```

## Tables

```typescript
this.table(['One', 'Two']);
this.table([[this.escape(user.name), this.badge('Active', { type: 'success' })]], {
    id: 'users', headers: ['Name', 'Status'],
    className: ['table-compact', 'table-striped'],
    styles: [{ width: 200 }, { width: 100, background: 'var(--surface)' }],
});
```

Rows have a minimum height with room for a button or a badge. In `table-compact` only text and badges fit without stretching. `table-numbers` aligns every column but the first to the right.

The wrapper, table and body get `users`, `users-table` and `users-table-body`.

## API Calls

```typescript
type User = { name: string };
const result = await this.apiResult<{ users?: User[]; error?: string }>('/api/users', {
    params: { page: 1, active: false },
});
if (!result.ok) this.toast(this.escape(result.data?.error || String(result.status)), { type: 'danger' });

const user = await this.apiGet<User>('/api/users/1');
await this.apiPost('/api/users', { data: { name: 'John' } });
await this.apiPut('/api/users/1', { data: { name: 'Jane' } });
await this.apiDelete('/api/users/1');
await this.apiOptions('/api/users');
await this.api('/api/users/1', { method: 'PATCH', data: { active: true } });

const events = this.sse('/api/events');
events.addEventListener('note', event => console.log(event.data));
events.close(); // On leaving the page
```

-   `apiResult<T>` returns `{ ok, status, data }`. `api<T>` and shortcuts return the body for any HTTP status. Empty JSON, HEAD and 204/205/304 yield `undefined`. Invalid JSON, network errors and aborts reject.
-   Types default to `unknown`. Type arguments do not validate data. Config accepts `params`, `data`, `headers` and `signal`. Query values keep `false` and `0`, skipping null, undefined and NaN.

### Server routes

```typescript
// src/server/router.ts
import { api } from './static/api.js';

api.get('/api/range', (_req, res, url) => {
    const range = api.requireQuery(res, url, 'from', 'to');
    if (range) api.json(res, range); // Missing parameters already produce 400
});

api.post('/api/users', async (req, res) => {
    const body = await api.parseBody(req, 4096);
    if (!body || typeof body !== 'object' || !('name' in body) || typeof body.name !== 'string') {
        return api.json(res, { error: 'Name required' }, 400);
    }
    api.json(res, { name: body.name }, 201);
});

api.get('/api/events', (_req, res) => {
    const stream = api.sse(res);
    stream.send('note', 'First line\nSecond line', '1');
    const timer = setInterval(() => stream.heartbeat(), 30000);
    res.once('close', () => clearInterval(timer));
});
```

`api.parseBody(req)` reads JSON once. Empty input yields `{}`. The router maps malformed JSON or UTF-8 to 400 and oversized requests to 413. `api.bodyLimit` defaults to 1 MiB. The optional second argument overrides the limit in bytes for one call. Validate the shape before use.

`api.json` and `api.jsonZip` serialize objects and arrays. Strings are sent as pre-encoded JSON. For a plain message use `api.json(res, { message })`. SSE strings are plain text.

`api.put`, `api.delete` and `api.options` share the same handler signature. `api.basicAuth(req)` and `api.bearerAuth(req)` extract credentials. Verify them in your application and use `api.unauthorized(res)` on failure. `api.limiter.check(key, 5, 60000)` allows five attempts per minute in this process. `POST`, `PUT` and `DELETE` that browsers send from other sites get 403 against CSRF. Open a single route with `api.post(path, handler, { crossSite: true })`. It answers preflight requests and sets CORS headers for any site. To answer a single site, set `Access-Control-Allow-Origin` in a before hook, it takes precedence. The CSRF check is off there, so do not rely on cookies. An auth hook must let `OPTIONS` through, preflight requests carry no credentials.

## Server Hooks

```typescript
import { hooks } from './static/server.js';

hooks.before.push((_req, res, url) => {
    if (url.pathname === '/ping') res.end('pong');
});
hooks.after.push((req, res, url) => {
    console.log(req.method, url.pathname, res.statusCode);
});
```

Before hooks can rewrite `url.pathname` or end the response. A thrown error stops dispatch and produces 500 or aborts a started response. After hooks run for every parsed URL. An invalid URL returns 400 before hooks. Compare guarded paths with `url.pathname.toLowerCase()`: on macOS and Windows `/Admin/x` serves the same file as `/admin/x`. Keep private files outside the public directory. Hidden files, except `.well-known`, and symlinks leading out of it return 404. `--follow-symlinks` or `FOLLOW_SYMLINKS=1` opens such symlinks, for example `uploads` on another disk. With `--host 127.0.0.1` the server answers only to loopback host names. List a proxied domain with `--allowed-hosts example.com` or `ALLOWED_HOSTS`. The proxy must pass the original `Host` header (nginx: `proxy_set_header Host $host`), or writes from your own pages over plain HTTP get 403.

## Compression

Static files and `await api.jsonZip(req, res, data)` honor `Accept-Encoding` quality values. Ties prefer Brotli, gzip, then deflate. `Vary` includes `Accept-Encoding`.

```typescript
import { compression } from './static/compress.js';

compression.brotli = 5; // 0–11
compression.gzip = 6;   // 1–9
compression.deflate = 6;
```

## UI Sounds

```typescript
import { createSound } from './static/sound.js';

// Once per app
const sound = createSound({ autoplayUnlock: true });
sound({ type: 'success', long: true });
sound.enabled = !sound.enabled;
```

Optional synthesized sounds use Web Audio. Autoplay unlock plays silence on the first gesture. Calls before user interaction may be skipped. The enabled setting persists when local storage is available.
