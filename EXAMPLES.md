# Component Examples

Quick reference for ts-minimal-kit-web components.

## Quick Start

### Client-side app (src/client/index.ts)

```typescript
import { ClientApp } from './static/client.js';

class App extends ClientApp {
    override start() {
        this.nav({
            brand: 'My App',
            items: [
                { text: 'Home', onclick: () => this.go('#home') },
                { text: 'About', onclick: () => this.go('#about') },
            ],
        });
    }

    // Note: onHashChange() called automatically
    override onHashChange(hash: string) {
        this.clear();

        switch (hash) {
            case 'home':
                this.showHome();
                break;
            case 'about':
                this.showAbout();
                break;
            default:
                this.go('#home');
        }
    }

    private showHome() {
        this.append(this.card(this.heading('Home') + this.text('Welcome!')));
    }

    private showAbout() {
        this.append(this.card(this.heading('About') + this.text('42')));
    }
}

new App();
```

## API Calls

### Client-side API methods

```typescript
// REST methods
await this.apiGet('/api/users');
await this.apiPost('/api/users', { data: { name: 'John' } });
await this.apiPut('/api/users/1', { data: { name: 'Jane' } });
await this.apiDelete('/api/users/1');
await this.apiOptions('/api/users');

// With query params
await this.apiGet('/api/users', { params: { page: 1, active: true } });
// → GET /api/users?page=1&active=true

// With type inference
const user = await this.apiGet<User>('/api/users/1');

// Generic api() for any HTTP verb
await this.api('/api/users/1', { method: 'PATCH', data: { active: true } });

// Any HTTP status resolves with the parsed body (JSON or text); rejects on network error, abort, invalid JSON
const res = await this.apiGet('/api/users');
if (!res?.users) this.toast(this.escapeHtml(res?.error || 'Request failed'), { type: 'danger' });

// SSE (Server-Sent Events)
const es = this.sse('/api/events');
es.addEventListener('message', (e) => console.log(e.data));
es.addEventListener('custom', (e) => console.log(JSON.parse(e.data)));
es.addEventListener('error', () => es.close());
```

### Server-side API (src/server/router.ts)

All handlers receive three parameters: `(req, res, url)`

```typescript
import { api } from './static/api.js';

// Simple GET endpoint
api.get('/api/health', (req, res, url) => {
    api.json(res, { status: 'ok' });
});

// Compressed JSON response (br, gzip, deflate)
api.get('/api/large-data', async (req, res, url) => {
    const data = await fetchLargeData();
    await api.jsonZip(req, res, data);
});

// GET with query parameters
api.get('/api/search', (req, res, url) => {
    const query = url.searchParams.get('q');
    const limit = parseInt(url.searchParams.get('limit')) || 10;
    // Process...
    api.json(res, { query, limit, results });
});

// Required query parameters (responds 400 {error:'from, to required'} when missing)
api.get('/api/range', (req, res, url) => {
    const q = api.requireQuery(res, url, 'from', 'to');
    if (!q) return;
    // Process...
    api.json(res, { from: q.from, to: q.to });
});

// POST with body parsing
api.post('/api/data', async (req, res, url) => {
    const body = await api.parseBody(req);
    // Process body...
    api.json(res, { success: true, data: body }, 201);
});

// PUT endpoint
api.put('/api/items', async (req, res, url) => {
    const id = url.searchParams.get('id');
    const body = await api.parseBody(req);
    // Process update...
    api.json(res, { id, ...body, updated: true });
});

// DELETE endpoint
api.delete('/api/items', (req, res, url) => {
    const id = url.searchParams.get('id');
    // Process deletion...
    api.json(res, { id, deleted: true });
});

// OPTIONS endpoint (CORS preflight)
api.options('/api/items', (req, res, url) => {
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    api.json(res, undefined, 204);
});

// Basic Auth
api.get('/api/protected', (req, res, url) => {
    const creds = api.basicAuth(req);
    if (!creds || creds.user !== 'admin' || creds.password !== 'secret') {
        api.unauthorized(res, 'Protected Area'); // Shows browser dialog
        return;
    }
    api.json(res, { message: 'Access granted', user: creds.user });
});

// Bearer Auth
api.get('/api/protected', (req, res, _url) => {
    const token = api.bearerAuth(req);
    if (!token || token !== 'secret-token') {
        api.unauthorized(res);
        return;
    }
    api.json(res, { message: 'Access granted' });
});

// Rate limiting
api.post('/api/login', (req, res, url) => {
    const ip = req.socket.remoteAddress || 'unknown';
    if (!api.limiter.check(ip, 5, 60000)) {
        // 5 attempts per minute
        api.json(res, { error: 'Too many attempts' }, 429);
        return;
    }
    // Your logic...
});

// SSE (Server-Sent Events)
api.get('/api/events', (req, res, url) => {
    const stream = api.sse(res);

    // Send events
    stream.send('custom', { data: 'value' });
    stream.send('custom', { data: 'value' }, 'event-id'); // with ID

    // Keep-alive (optional)
    const heartbeat = setInterval(() => stream.heartbeat(), 30000);

    // Cleanup on disconnect
    req.on('close', () => {
        clearInterval(heartbeat);
        stream.close();
    });
});
```

## Server Hooks

Hooks run before/after request processing. They also receive `(req, res, url)`. Routing happens after before hooks, so a hook may rewrite `url.pathname`.

-   A before hook that throws stops the chain and fails the request with 500 (JSON for API paths: `/api`, `/api/*` or a registered route starting with `/api`) instead of letting it through; if the hook already started (but not finished) a response, that response is aborted.
-   After hooks always run, except for requests with an unparsable URL: those get 400 and no hook runs.
-   Path guards: on case-insensitive file systems (macOS, Windows) `/Admin/x` serves the same file as `/admin/x`, so compare `url.pathname.toLowerCase()`; keep guarded directory names ASCII (macOS also matches Unicode-normalized variants).

```typescript
import { hooks } from './static/server.js';

// Before hook - logging
hooks.before.push((req, res, url) => {
    console.log(`${req.method} ${url.pathname}`);
});

// Before hook - custom headers
hooks.before.push((req, res, url) => {
    res.setHeader('X-Custom-Header', 'value');
});

// Before hook - handle special routes
hooks.before.push((req, res, url) => {
    if (url.pathname === '/ping') {
        res.writeHead(200);
        res.end('pong');
        // Main logic will be skipped
    }
});

// After hook - metrics (runs for every parsed request)
hooks.after.push((req, res, url) => {
    console.log(`Response sent: ${res.statusCode}`);
});
```

## Compression

Static files and `api.jsonZip` are compressed on the fly (`br` > `gzip` > `deflate` by `Accept-Encoding`):

```typescript
import { compression } from './static/compress.js';

compression.brotli = 9; // 0-11 (default 4; 11 too slow per-request)
compression.gzip = 6; // 1-9 (default 4)
compression.deflate = 6; // 1-9 (default 4)
```

## Layout

```typescript
// Layout is automatic! Just show the components you need:

// Navigation - automatically sets 'nav' layout
this.nav({
    brand: 'App Name',
    items: [
        { text: 'Home', onclick: () => this.showHome() },
        { text: 'About', onclick: () => this.showAbout() },
    ],
});

// Sidebar - automatically sets 'sidebar' layout
this.sidebar({
    brand: 'App Name',
    sections: [
        {
            title: 'Menu',
            items: [
                { text: 'Dashboard', onclick: () => this.showDash() },
                { text: 'Settings', onclick: () => this.showSettings() },
            ],
        },
    ],
});

// Dynamic brand update (IDs: nav-brand, sidebar-brand)
this.updateText('nav-brand', 'New App Name');

// Toggle visibility
this.toggleNav(); // Toggle nav visibility
this.toggleNav(true); // Show nav
this.toggleNav(false); // Hide nav
this.toggleSidebar(); // Toggle sidebar
this.toggleSidebar(true); // Show sidebar
this.toggleSidebar(false); // Hide sidebar

// Both nav and sidebar - automatically sets 'nav-sidebar' layout
// Just call both methods, layout adjusts automatically!
```

### Menu Item States

Menu items (nav and sidebar) take `active` and `type`. `active: true` marks the current page with class `active` and `aria-current="page"`. `type` colors the text (class `nav-item-{type}` or `sidebar-item-{type}`) and takes the same values as toast/alert. The kit doesn't track the URL, so call `nav()`/`sidebar()` again to update the items, e.g. in `onHashChange`. Visibility set by `toggleNav()`/`toggleSidebar()` is kept:

```typescript
override onHashChange(hash: string) {
    this.nav({
        brand: 'App Name',
        items: [
            { text: 'Home', active: hash === 'home', onclick: () => this.go('#home') },
            { text: 'Reports', active: hash === 'reports', type: 'danger', onclick: () => this.go('#reports') },
            // Text is HTML: e.g. a counter badge (wrap untrusted text in this.escapeHtml)
            {
                text: `Inbox ${this.badge('3', { type: 'primary' })}`,
                active: hash === 'inbox',
                onclick: () => this.go('#inbox'),
            },
        ],
    });
    // ...render the page for hash
    this.get('search')?.focus(); // Focus for the new page, if needed (autofocus works only on first load)
}
```

## Basic HTML Elements

```typescript
// Headings
this.heading('Main Title', 1); // <h1>
this.heading('Section Title', 2); // <h2>
this.heading('Subsection', 3); // <h3>
this.heading('Default H2'); // <h2> by default

// Text elements
this.text('Styled text', {
    style: {
        fontSize: '1.25rem',
        color: 'var(--primary)',
        fontWeight: 'bold',
        textAlign: 'center',
    },
});

// Basic containers
this.div('Content in div', { id: 'my-div', className: 'custom-class' });
this.span('Inline text', { className: 'highlight' });
this.canvas({ id: 'chart', width: 400, height: 200 }); // for Chart.js, etc.

// Links
this.link('Click here', {
    href: 'https://example.com',
    target: '_blank',
});
this.link('Internal link', {
    href: '#section',
    onclick: () => this.handleClick(),
});

// Lists
this.ul(['Item 1', 'Item 2', 'Item 3']);
this.ol(['First', 'Second', 'Third'], { className: 'ordered-list' });

// Layout helpers
this.separator(); // Default horizontal line
this.separator({ style: { borderTop: '2px solid var(--primary)' } }); // Custom style
this.spacer('m'); // Medium space
this.spacer('l'); // Large space

// Flex container
this.flex(
    [this.button('Button 1'), this.button('Button 2'), this.button('Button 3')],
    { direction: 'row', gap: 'm' } // direction: 'row' or 'col', gap: 's', 'm', or 'l'
);
```

## Utility Classes

```typescript
// Single utility class - autocomplete with Ctrl+Space
this.div('Content', { className: 'text-center' });

// Array of utility classes
this.div('Content', {
    className: ['flex', 'items-center', 'gap-m'],
});

// Mix utility and custom classes
this.card('Card', {
    className: ['my-card', 'p-l', 'mb-l'],
});

// Conditional classes (false/undefined/null filtered automatically)
const isActive = true;
const hasError = false;

this.button('Toggle', {
    className: [
        'btn-primary',
        isActive && 'opacity-50', // Added
        hasError && 'cursor-not-allowed', // Filtered
        'ml-auto',
    ],
});

// Flex layout with utilities
this.flex([this.button('Left'), this.button('Right', { className: 'ml-auto' })], {
    className: ['w-full', 'p-m'],
});

// Grid with utilities
this.grid(
    [
        this.card('Card 1', { className: 'text-center' }),
        this.card('Card 2', { className: 'text-center' }),
        this.card('Card 3', { className: 'text-center' }),
    ],
    {
        columns: 3,
        className: 'mb-l',
    }
);

// Table with utilities
this.table(
    [
        ['John', 'Active'],
        ['Jane', 'Pending'],
    ],
    {
        headers: ['Name', 'Status'],
        className: ['table-compact', 'table-striped', 'w-full'],
    }
);

// Complex layout
this.card(
    this.heading('User Profile') +
        this.separator() +
        this.flex([this.div('Info', { className: 'flex-1' }), this.button('Edit', { className: ['btn-primary', 'ml-auto'] })], {
            className: ['items-center', 'gap-m'],
        }),
    { className: ['p-l', 'mb-l'] }
);
```

### Auto-spacing

Block elements and components get an automatic `margin-bottom: var(--space-flow)` (default `--space-m`). Control it via the CSS variable — it inherits, so it works globally or per subtree:

```typescript
// Disable for a subtree (inherited by all descendants)
this.div(content, { style: '--space-flow: 0' });

// Tighter rhythm for one container
this.card(content, { style: '--space-flow: var(--space-s)' });
```

```css
/* Disable or resize globally (your own CSS, or style="" on <body>) */
:root {
    --space-flow: 0;
}
```

### Available Utilities

See complete list with definitions in **[public/utils.css](./public/utils.css)**

## Content Components

```typescript
// Card - simple container
this.card('Any content here');

// Card with composed content
this.card(
    this.heading('Card Title') + // defaults to h2
        this.separator() +
        this.text('Card content') +
        this.button('Action', { type: 'primary' })
);

// Tabs (activeIndex: 0 by default, here "Tab 2" is active)
// Tab headers are <button class="tab">: style them via .tab / .tab.active, not by tag
this.tabs(
    [
        { label: 'Tab 1', content: 'Content 1' },
        { label: 'Tab 2', content: 'Content 2' },
        { label: 'Tab 3', content: 'Content 3' },
    ],
    { activeIndex: 1 }
);

// Tabs with onchange
this.tabs(
    [
        { label: 'Tab 1', content: 'Content 1' },
        { label: 'Tab 2', content: 'Content 2' },
    ],
    {
        onchange: (el) => {
            const index = parseInt(el.dataset.activeIndex!);
            console.log('Tab changed:', index);
        },
    }
);

// Grid (2-8 columns)
this.grid([this.card('Content 1'), this.card('Content 2'), this.card('Content 3')], { columns: 3 });

// Image
this.image('photo.jpg', {
    alt: 'Description',
    style: {
        width: '300px',
        height: '200px',
        objectFit: 'cover',
    },
});

// Code - inline
this.code('const x = 42;');

// Code - block
this.code('function hello() {\n    console.log("Hello");\n}', {
    block: true,
    language: 'javascript',
});

// Accordion
this.accordion([
    { title: 'Section 1', content: 'Content 1', open: true },
    { title: 'Section 2', content: 'Content 2' },
    { title: 'Section 3', content: wideContent, contentOptions: { className: 'scroll-x' } }, // per-part styling (also titleOptions)
]);
```

## Forms

```typescript
// Basic inputs
this.input({ id: 'name-id', type: 'text', placeholder: 'Enter name' });
this.textarea({ id: 'msg-id', placeholder: 'Message...', rows: 4 });

// Select
this.select({
    id: 'country-id',
    options: [
        { value: 'us', text: 'United States' },
        { value: 'uk', text: 'United Kingdom' },
    ],
    selected: 'us',
});

// Checkbox & Radio
this.checkbox({ id: 'agree-id', label: 'I agree' });
this.radioGroup({
    name: 'color',
    options: [
        { value: 'red', text: 'Red' },
        { value: 'blue', text: 'Blue' },
    ],
    selected: 'red',
});

// Label + input composition
this.div(
    this.text('Email', { className: 'label' }) +
        this.text('We never share your email', { className: 'sublabel' }) +
        this.input({ id: 'email', type: 'email' })
);

// Text inputs (input, textarea): oninput, onchange, onfocus, onblur, onkeydown
this.input({
    placeholder: 'Type here...',
    oninput: (el) => console.log(el.value),      // on every keystroke
    onchange: (el) => console.log(el.value),     // on blur after change
    onfocus: () => console.log('focused'),
    onblur: () => console.log('blurred'),
    onkeydown: (el, e) => {
        if (e.key === 'Enter') console.log('Enter pressed');
    },
});

this.textarea({
    placeholder: 'Message...',
    oninput: (el) => console.log(el.value),
    onkeydown: (el, e) => {
        if (e.key === 'Escape') el.blur();
    },
});

// Check inputs (checkbox, radioGroup) - onchange only
this.checkbox({
    label: 'I agree',
    onchange: (el) => console.log(el.checked), // el: HTMLInputElement
});

this.radioGroup({
    name: 'size',
    options: [{ value: 's', text: 'S' }, { value: 'l', text: 'L' }],
    onchange: (el) => console.log(el.value),   // el: HTMLInputElement
});

// Select - onchange only
this.select({
    options: [{ value: 'us', text: 'US' }, { value: 'uk', text: 'UK' }],
    onchange: (el) => console.log(el.value),   // el: HTMLSelectElement
});
```

## UI Components

```typescript
// Buttons
this.button('Click me', { onclick: () => alert('Hi!') });
this.button('Save', { type: 'primary' });
this.button('Delete', { type: 'danger' });

// Dropdown
this.dropdown(
    'Actions',
    [
        { text: 'Edit', onclick: () => this.edit() },
        { text: 'Duplicate', onclick: () => this.duplicate() },
        { text: 'Delete', onclick: () => this.delete() },
    ],
    {
        type: 'primary',
    }
);

// Badges
this.badge('New');
this.badge('Active', { type: 'success' });

// Alerts
this.alert('Info message');
this.alert('Success!', { type: 'success' });

// Spinner
this.spinner();

// Toast notifications
this.toast('Saved!', { type: 'success' });
this.toast('Error!', { type: 'danger', duration: 5000 });

// Modal - regular (can close by clicking outside)
this.modal(
    this.heading('Confirm Action') +
        this.text('Are you sure you want to proceed?') +
        this.spacer('m') +
        this.flex(
            [
                this.button('Cancel', { onclick: () => this.closeModal() }),
                this.button('OK', {
                    onclick: () => {
                        this.handleConfirm();
                        this.closeModal();
                    },
                    type: 'primary',
                }),
            ],
            { gap: 's' }
        )
);

// Modal - blocking (must use buttons to close)
this.modal(
    this.alert('Critical Action', { type: 'warning' }) +
        this.heading('This action cannot be undone') +
        this.text('You must make a choice to continue.') +
        this.spacer('m') +
        this.button('I understand', {
            onclick: () => this.closeModal(),
            type: 'danger',
        }),
    true // block parameter - prevents closing by clicking outside
);
```

## Tables

```typescript
// Simple list (no headers)
this.table(['Item 1', 'Item 2', 'Item 3']);

// Table with headers
this.table(
    [
        ['John', 'john@example.com', this.badge('Active', { type: 'success' })],
        ['Jane', 'jane@example.com', this.badge('Pending', { type: 'warning' })],
    ],
    {
        headers: ['Name', 'Email', 'Status'],
        id: 'users', // Creates: users (wrapper), users-table, users-table-body
    }
);

// Table with column styles (width, background)
this.table(
    [
        ['John Doe', '25', '$75,000'],
        ['Jane Smith', '30', '$82,000'],
    ],
    {
        headers: ['Name', 'Age', 'Salary'],
        styles: [
            { width: '200px' },
            { width: '60px' },
            { width: '100px', background: 'var(--surface)' },
        ],
    }
);
```

## Navigation & DOM

```typescript
// URL navigation (follows URL standard: protocol://domain/path?query#hash)
this.go('https://example.com');     // Navigate to URL
this.go('/page');                   // Relative path
this.go('#section');                // Hash navigation
this.go('?page=2');                 // Query params
this.go('?tab=info#section');       // Query + hash
this.go();                          // Reload page
this.go('https://example.com', true); // Open in new tab

// Hash & Query params
this.getHash();                     // Get hash without #
this.getParam('page');              // Get single param
this.getParams();                   // Get URLSearchParams
// Example: https://example.com?page=2&sort=name#section
// getHash() -> 'section'
// getParam('page') -> '2'
// getParams().get('sort') -> 'name'

// To clear query params, use path: this.go('/') or this.go('/#about')

// Override to handle hash changes
protected onHashChange(hash: string): void {
    switch(hash) {
        case 'home': this.showHome(); break;
        case 'about': this.showAbout(); break;
    }
}

// Scroll to element
this.scrollToElement('section-id');        // Smooth scroll by default
this.scrollToElement('section-id', false); // Instant scroll

// Content manipulation
this.clear();                        // Clear main content
this.html('<p>Replace all</p>');    // Replace main content
this.append('<p>Add text</p>');     // Append to main content
this.overlay(this.button('X', {     // Set overlay content (fixed layer)
    className: ['fixed', 'top-l', 'right-l'],
    onclick: () => this.overlay('')
}));

// Generate unique IDs
const id = this.generateId('card'); // → 'card-1', 'card-2', ...

// Element access
this.get('element-id');           // Get element
this.updateText('span-id', 'New'); // Update text
this.updateHtml('div-id', '<b>HTML</b>'); // Update HTML

// Escape untrusted text before inserting into HTML (prevents XSS)
this.escapeHtml('<img onerror=alert(1)>'); // → '&lt;img onerror=alert(1)&gt;'
this.div(this.escapeHtml(name));           // escape leaf text; builders compose structure
this.div(text, { title: this.escapeHtml(name) }); // attribute values aren't escaped either

// Visibility
this.toggle('element-id');        // Toggle visibility
this.toggle('element-id', true);  // Show element
this.toggle('element-id', false); // Hide element

// Input values
this.val('input-id');             // Get input value
this.setVal('input-id', 'new');   // Set input value

// Theme (persists to localStorage)
this.toggleTheme();           // Toggle dark/light
this.toggleTheme('dark');     // Set to dark
this.toggleTheme('light');    // Set to light
this.getTheme();              // Get current theme

// Event listeners
this.on('button-id', 'click', (e) => console.log('Clicked'));
```

## UI Sounds

UI sounds are opt-in (`client.js` doesn't import `sound.js`) and synthesized with Web Audio, no audio files needed. Browsers block audio until the user interacts with the page: earlier calls are skipped, not queued, and `sound()` never throws:

```typescript
import { createSound } from './static/sound.js';

class App extends ClientApp {
    readonly sound = createSound(); // Once per app: sounds are rendered on first call and cached
}

// In App methods (e.g. click handlers)
this.sound(); // Default type, short
this.sound({ type: 'success' }); // Same types as toast/alert
this.sound({ type: 'danger', long: true }); // Longer variant
this.sound.enabled = !this.sound.enabled; // Mute toggle (persists to localStorage)
```

Safari (default autoplay setting) and iOS also block sounds outside user gestures, e.g. after `await this.api(...)`, until something has played in one. `createSound({ autoplayUnlock: true })` plays silence on the first gesture to allow them. A new sound cuts the previous one.

## Important Notes

-   **Handler Signature (v1.1.0+)**: All API handlers and hooks receive `(req, res, url)`
-   **Static Files**: Don't modify files in `static/` directories
-   **TypeScript**: Separate configs for server (Node.js) and client (Browser)
-   **XSS**: Element builders and `toast` interpolate `content` as raw HTML so they can compose, and attribute values (e.g. `title`) aren't escaped either. Wrap any untrusted/external text (API data, user input) in `this.escapeHtml(...)` before passing it in.
