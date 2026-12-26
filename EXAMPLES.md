# Component Examples

Quick reference for ts-minimal-kit-web components. For complete screens see [SHOWCASE](./src/client/SHOWCASE.ts): `npm run build:start:showcase`.

## Quick Start

```typescript
// src/client/index.ts
import { ClientApp } from './static/client.js';

class App extends ClientApp {
    // Once, when the DOM is ready
    override start() {
        this.main({ gap: 'l' });
    }

    // On load and on every hash change
    override onHashChange(hash: string) {
        const about = hash === 'about';
        this.nav({
            brand: 'My App',
            items: [
                { text: 'Home', href: '#home', active: !about },
                { text: 'About', href: '#about', active: about },
            ],
        });
        if (about) this.showAbout();
        else this.showHome();
    }

    private showHome() {
        this.html(this.heading('Home', 1) + this.card(this.text('Welcome!')));
    }

    private showAbout() {
        this.html(this.heading('About', 1) + this.card(this.text('42')));
    }
}

new App();
```

## Layout

### Menus

```typescript
// Layout is automatic: show nav, sidebar or both
this.nav({
    brand: 'My App',
    items: [
        { text: 'Home', href: '#home', active: true }, // Current page: class active, aria-current="page"
        { text: 'Errors', href: '#errors', type: 'danger' },
        { text: `Inbox ${this.badge('3')}`, onclick: () => this.showInbox() }, // onclick replaces href
    ],
});
this.sidebar({
    brand: 'My App',
    sections: [{ title: 'Reports', items: [{ text: 'Sales', href: '#sales' }] }],
});

this.updateText('nav-brand', 'New name'); // Also sidebar-brand

// Toggle, or pass true / false. Kept when the menu is rebuilt
this.toggleNav();
this.toggleSidebar(false);
this.toggleStickyMenus(true); // Menus stay in view while the page scrolls
```

Call `nav()` or `sidebar()` again to change `active`, usually in `onHashChange`.

### Spacing

Blocks have no margins of their own. Set `gap` on the parent, it separates direct children only and puts them in a column. `flex`, `grid`, `nav` and `tabs` keep their own layout. `padding` is for the edges.

```typescript
this.main({ gap: 'l', padding: 'm' }); // The page. Kept by html, append and clear, main() resets it
this.div(content, { gap: 's' });
this.card(content, { gap: 12, padding: 'l' });
this.stack([title, text]); // A column, gap 'm' by default
this.stack([title, text], 8);
this.flex([this.button('A'), this.button('B')], { direction: 'row', gap: 's' }); // 'row' or 'col', gap 'm' by default
this.grid(cards, { columns: 3, gap: 'l' }); // 2-8 columns
this.tabs(items, { gap: 0, tab: { padding: 6 }, panel: { gap: 's' } }); // Buttons, each button, each panel

this.separator(); // Horizontal line with margins
this.separator(0); // Only the line, for a parent with gap
this.spacer('l'); // Empty block
```

| Value | Meaning |
|---|---|
| `'s'`, `'m'`, `'l'` | 0.5rem, 1rem, 1.5rem |
| `12` | Pixels |
| `'0.75rem'` | Any length in px, rem, em or % |

### Styles

```typescript
// Numbers are pixels, spacing takes presets too
this.card(content, { style: { width: 320, maxWidth: '100%', marginTop: 'l', opacity: 0.9 } });
this.text('Note', { style: 'color: var(--primary)' });

// The kit's own font sizes have a line of the font size + 8px
this.text('Total', { style: { fontSize: 24, lineHeight: 'var(--line)' } });
```

### Utility classes

```typescript
this.div(content, { className: 'text-center' }); // Autocomplete with Ctrl+Space
this.flex(actions, { className: ['items-center', 'w-full'] });
this.button('Save', { className: ['ml-auto', busy && 'opacity-50'] }); // false, null and undefined are skipped

// Side by side on phones too. flex-1 lets a long address break
this.flex([this.span('Address:'), this.text(address, { className: 'flex-1' })], { className: 'flex-nowrap' });
```

See complete list in [utils.css](./public/utils.css).

## Basic HTML Elements

```typescript
this.heading('Title', 1); // <h1>, <h2> by default
this.text('Paragraph');
this.span('Inline text');
this.div(content, { id: 'box', title: 'Tooltip', attrs: { lang: 'en' } }); // attrs: any other attribute

this.link('Details', { href: '#details' });
this.link('Docs', { href: 'https://example.com', target: '_blank' });

this.ul(['One', 'Two']);
this.ol(['First', 'Second'], { gap: 4 });

this.image('photo.jpg', { alt: 'Mountains', style: { width: 300, borderRadius: 8 } });
this.canvas({ id: 'chart', width: 640, height: 480 }); // For Chart.js, etc.

this.code('const n = 1;'); // Inline
this.code(this.escape(source), { block: true, language: 'typescript' });
```

### Escaping

1. Any content is HTML, so builders compose.
2. Escape external data yourself with `escape()`.
3. Attributes and field values are escaped automatically.

```typescript
this.text(this.escape(user.name), { title: user.name }); // Content is on you, attributes are not
this.text(this.br(user.bio)); // Escapes and keeps line breaks
this.ul(names.map((name) => this.escape(name)));
this.updateText('name', user.name); // Plain text, nothing to escape
```

Content is everything you see: labels, menu items, table cells, select options, alerts, toasts.

## Icons

```typescript
import { icons } from './static/icons.js'; // Optional set

this.button(this.icon(icons.plus) + 'Create', { type: 'primary' });
this.button(this.icon(icons.edit), { className: ['btn-icon', 'btn-ghost'], 'aria-label': 'Edit' });
this.div(this.icon(icons.search) + this.input({ type: 'search', 'aria-label': 'Search' }), { className: 'input-icon' });

// Your own, keep them in your own file
this.icon('<path d="M4 4h16v16H4z"/>'); // An outline on a 24 × 24 field
this.icon('<svg viewBox="0 0 16 16"><path d="..."/></svg>'); // A whole SVG from any set
this.image('photo.jpg', { className: ['icon', 'rounded-ellipse'] }); // An image of the same size
```

Icons, badges and spinners follow the text around them. For a larger one set `style: { fontSize: 32 }`.

## Content Components

```typescript
// Card
this.card(this.heading('Storage') + this.text('64% used'), { gap: 's' });
this.card('Almost full', { type: 'warning' }); // A gradient of the type color

// Tabs
this.tabs(
    [
        { label: 'Overview', content: this.text('Summary') },
        { label: 'Tasks', content: this.text('Today') },
    ],
    {
        'aria-label': 'Project',
        activeIndex: 1, // 0 by default
        onchange: (el) => console.log(el.dataset.activeIndex), // Every click on a tab, the open one too
    }
);

// Accordion
this.accordion(
    [
        { title: 'Summary', content: 'Text', open: true },
        { title: 'Details', content: wide, contentOptions: { gap: 8, className: 'scroll-x' } }, // Also titleOptions
    ],
    { gap: 's' }
);
```

## Forms

```typescript
// label and hint are optional and linked to the field
this.input({ id: 'email', type: 'email', label: 'Email', hint: 'Used for receipts', required: true });
this.textarea({ id: 'message', label: 'Message', rows: 4 });

this.select({
    label: 'Country',
    options: [
        { value: 'us', text: 'United States' },
        { value: 'uk', text: 'United Kingdom' },
    ],
    selected: 'uk',
});

this.checkbox({ id: 'agree', label: 'I agree', checked: true });
this.radioGroup({
    name: 'size',
    'aria-label': 'Size',
    options: [
        { value: 's', text: 'Small' },
        { value: 'l', text: 'Large' },
    ],
    selected: 's',
});

// Text fields: oninput, onchange, onfocus, onblur, onkeydown
this.input({
    'aria-label': 'Search',
    oninput: (el) => console.log(el.value), // On every keystroke
    onchange: (el) => console.log(el.value), // On blur after a change
    onkeydown: (el, e) => { if (e.key === 'Enter') this.search(el.value); },
});

// Others: onchange only
this.checkbox({ label: 'Dark', onchange: (el) => console.log(el.checked) });
this.radioGroup({ name: 'color', options, onchange: (el) => console.log(el.value) }); // el: the chosen radio

// Values
this.val('email');
this.setVal('email', '');

// In a <form id="login"> only this button submits, Enter in a field presses it
this.button('Send', { attrs: { type: 'submit' } });
this.on('login', 'submit', (e) => { // Once the form is on the page
    e.preventDefault(); // Or the page reloads
    this.send();
});
```

## UI Components

`type` is `primary`, `success`, `warning`, `danger` or `default`, here as well as in cards and menu items.

```typescript
// Buttons
this.button('Save', { type: 'primary', onclick: () => this.save() });
this.button('Delete', { type: 'danger', disabled: true });

// Dropdown. gap and padding are for the menu
this.dropdown(
    'Actions',
    [
        { text: 'Edit', onclick: () => this.edit() },
        { text: 'Delete', disabled: true },
    ],
    { type: 'primary', gap: 4 }
);

// Badges
this.badge('Active', { type: 'success' });
this.badge('Pending', { type: 'warning', hollow: true }); // No fill
this.badge('', { type: 'success' }); // A status dot

// Alerts
this.alert('Check your email', { type: 'warning' });

// Spinner and progress bar
this.spinner({ 'aria-label': 'Loading', role: 'status' });
this.progress(40, { id: 'upload', 'aria-label': 'Upload' }); // Of 100, or of your max
this.setVal('upload', '60');

// Toasts, 5 seconds by default. They stay while the mouse is over them
this.toast('Saved', { type: 'success' });
this.toast('Connection lost', { type: 'danger', duration: 0 }); // Until dismissed

// Modal. Escape or a click outside closes it
this.modal(
    this.heading('Delete the file?') +
        this.flex([
            this.button('Cancel', { onclick: () => this.closeModal() }),
            this.button('Delete', { type: 'danger', onclick: () => this.deleteFile() }),
        ]),
    { gap: 'm', style: { maxWidth: 640 } }
);
this.modal(content, { block: true }); // Only your buttons close it
this.toggle('modal', false); // Hides it with its content, closeModal() discards it
```

## Tables

```typescript
// Simple list
this.table(['One', 'Two']);

// Headers and column styles
this.table(
    [
        ['John', this.badge('Active', { type: 'success' })],
        ['Jane', this.badge('Pending', { type: 'warning' })],
    ],
    {
        id: 'users',
        headers: ['Name', 'Status'],
        styles: [{ width: 200 }, { background: 'var(--surface)' }],
        className: ['table-compact', 'table-striped'], // table-numbers: all columns but the first to the right
    }
);
```

## Navigation & DOM

```typescript
// URL
this.go('#help');
this.go('/page?q=1#top');
this.go('https://example.com', true); // New tab
this.go(); // Reload
this.getHash(); // Without #
this.getParam('q'); // string or null
this.getParams(); // URLSearchParams
this.setTitle('Reports');
this.scrollToElement('top'); // Smooth, false for instant

// Content
this.html(content); // Replace
this.append(content);
this.clear();
this.overlay(content); // Fixed layer above the page, '' clears it

// Elements
this.get('status'); // HTMLElement or null
this.updateText('status', 'Ready');
this.updateHtml('status', this.badge('Ready'));
this.toggle('status'); // Or pass true / false. To start hidden: { id: 'status', hidden: true }
this.on('status', 'click', () => this.refresh());
const id = this.generateId('card'); // 'card-1', 'card-2', ...

// Theme, persists in localStorage
this.toggleTheme(); // Or pass 'dark' / 'light'
this.getTheme();
```

Handlers attach when the kit inserts the markup. Load data first, then build and insert it right away: `this.html(await this.usersView())`. For an element outside the page call `this.bind(element)`.

### Ids

An `id` names the whole component: `toggle(id)` hides all of it. Parts get ids of their own.

| Component | `id` | Parts |
|---|---|---|
| `dropdown` | `actions` | `actions-btn`, `actions-menu`, `actions-menu-item-0` |
| `checkbox` | `agree` | `agree-input` |
| `table` | `users` | `users-table`, `users-table-body` |
| `tabs` | `views` | `views-tab-0`, `views-panel-0` |
| `accordion` | `faq` | `faq-item-0` |
| `radioGroup` | `sizes` | `size-s` (name and value) |
| `nav`, `sidebar` | | `nav-brand`, `nav-item-0`, `sidebar-brand`, `sidebar-0-0` (section and item) |

`input`, `select` and `textarea` keep the `id` on the field, the hint gets `email-hint`.

```typescript
// Without an id elements with a handler get a generated one
this.button('Save', { onclick: (el) => this.updateHtml(el.id, 'Saved') });

// Open the menu of a dropdown from code or with another button
this.toggle('actions-menu', true);
this.button('More', { attrs: { popovertarget: 'actions-menu' } });

// The dropdown itself has no box, scroll to its button
this.scrollToElement('actions-btn');
```

## API Calls

### Client

```typescript
await this.apiGet('/api/users', { params: { page: 1, active: true } }); // → GET /api/users?page=1&active=true
await this.apiPost('/api/users', { data: { name: 'John' } });
await this.apiPut('/api/users/1', { data: { name: 'Jane' } });
await this.apiDelete('/api/users/1');
await this.apiOptions('/api/users');
await this.api('/api/users/1', { method: 'PATCH', data: { active: true }, headers: { 'X-Key': '1' } });

// Any HTTP status resolves with the body. Rejects on network error, abort, invalid JSON
const user = await this.apiGet<User>('/api/users/1');

// With the status
const { ok, status, data } = await this.apiResult<{ users?: User[]; error?: string }>('/api/users');
if (!ok) this.toast(this.escape(data?.error || `Error ${status}`), { type: 'danger' });

// Cancel: the call rejects
const request = new AbortController();
this.apiGet('/api/users', { signal: request.signal }).catch(() => null);
request.abort();

// SSE (Server-Sent Events)
const events = this.sse('/api/events');
events.addEventListener('note', (e) => console.log(e.data));
events.close(); // When leaving the page
```

### Server

```typescript
// src/server/router.ts
import { api } from './static/api.js';

// Also api.post, api.put, api.delete, api.options
api.get('/api/health', (_req, res, _url) => {
    api.json(res, { status: 'ok' });
});

// Compressed response
api.get('/api/report', async (req, res) => {
    await api.jsonZip(req, res, await loadReport());
});

// Required query parameters, 400 when missing
api.get('/api/range', (_req, res, url) => {
    const query = api.requireQuery(res, url, 'from', 'to');
    if (!query) return;
    api.json(res, { from: query.from, to: query.to });
});

// Body: 400 for invalid JSON, 413 above 1 MiB (api.bodyLimit, or the second argument in bytes)
api.post('/api/users', async (req, res) => {
    const body = await api.parseBody<{ name?: unknown }>(req);
    if (typeof body?.name !== 'string') return api.json(res, { error: 'Name required' }, 400);
    api.json(res, { name: body.name }, 201);
});

// Auth: basicAuth gives { user, password }, bearerAuth the token
api.get('/api/private', (req, res) => {
    if (api.bearerAuth(req) !== process.env.TOKEN) return api.unauthorized(res);
    api.json(res, { message: 'Access granted' });
});

// Rate limit: 5 attempts per minute
api.post('/api/login', (req, res) => {
    if (!api.limiter.check(req.socket.remoteAddress ?? '', 5, 60000)) {
        return api.json(res, { error: 'Too many attempts' }, 429);
    }
    // Your logic...
});

// SSE (Server-Sent Events)
api.get('/api/events', (_req, res) => {
    const stream = api.sse(res);
    stream.send('note', { text: 'Hello' }); // An object or a string, the third argument is the event id
    const timer = setInterval(() => stream.heartbeat(), 30000);
    res.once('close', () => clearInterval(timer));
});

// Writes from other sites get 403. crossSite opens a route and answers CORS
api.post('/api/webhook', (_req, res) => api.json(res, { ok: true }), { crossSite: true });
```

A `crossSite` route has no CSRF protection, do not rely on cookies there. To allow a single site set `Access-Control-Allow-Origin` in a before hook.

## Server Hooks

```typescript
import { hooks } from './static/server.js';

// Before: headers, auth, own responses. May rewrite url.pathname
hooks.before.push((_req, res, url) => {
    res.setHeader('X-Frame-Options', 'DENY');
    if (url.pathname === '/ping') res.end('pong'); // Skips the route, not the next hooks
});

// After: logs and metrics
hooks.after.push((req, res, url) => {
    console.log(req.method, url.pathname, res.statusCode);
});
```

-   A before hook that throws fails the request with 500 instead of letting it through.
-   An auth hook must let `OPTIONS` through: preflight requests carry no credentials.
-   Files open only under their exact name, so a guard on `/admin` can't be passed as `/Admin`. Name guarded folders in plain Latin letters.

## Static Files and Hosts

Everything in the public directory is served, except hidden files (`.well-known` is open) and symlinks leading out of it.

```bash
node dist/app.js --follow-symlinks            # Open such symlinks, e.g. uploads on another disk
node dist/app.js --host 127.0.0.1             # Local only, other hosts get 403
node dist/app.js --host 127.0.0.1 --allowed-hosts example.com  # Behind a proxy
```

The proxy must pass the original host (nginx: `proxy_set_header Host $host`), otherwise writes over plain HTTP get 403.

## Compression

Static files and `api.jsonZip` are compressed on the fly (`br` > `gzip` > `deflate` by `Accept-Encoding`):

```typescript
import { compression } from './static/compress.js';

compression.brotli = 9; // 0-11 (default 4; 11 too slow per request)
compression.gzip = 6; // 1-9 (default 4)
compression.deflate = 6; // 1-9 (default 4)
```

## UI Sounds

Opt-in and synthesized, no audio files:

```typescript
import { createSound } from './static/sound.js';

class App extends ClientApp {
    readonly sound = createSound(); // Once per app
}

this.sound(); // Default type, short
this.sound({ type: 'success' }); // Same types as toast and alert
this.sound({ type: 'danger', long: true });
this.sound.enabled = !this.sound.enabled; // Persists in localStorage
```

Browsers block audio until the user interacts with the page, earlier calls are skipped. Safari also blocks sounds outside user gestures, `createSound({ autoplayUnlock: true })` allows them after the first one.
