# Claude Guide for ts-minimal-kit-web

## Reference First

**→ [EXAMPLES.md](./EXAMPLES.md) — Complete syntax reference. Check here first.**

This guide covers framework principles and constraints.

---

```typescript
// ✅ Framework approach
return `<button class="btn">${text}</button>`;

// ❌ No UI or server frameworks
npm install react express
```

**Mental model:**

-   Functions return HTML strings
-   Compose with `+` operator
-   No virtual DOM, no reactivity
-   Direct DOM manipulation via helpers

---

## Critical Rules

### 1. Never Modify Framework Files

```
src/*/static/     ← Core framework code
public/styles.css ← Base styles
public/utils.css  ← Utility classes
```

Kit updates are copied over these files. Put what's missing in your own files: pages, helpers, page styles.

### 2. Function Signatures

**Server handlers & hooks:** Always `(req, res, url)`. Unused params: prefix with `_` (e.g., `_req`, `_url`).

```typescript
api.get('/api/data', (_req, res, url) => {
    const param = url.searchParams.get('key');
    api.json(res, { data });
});

hooks.before.push((req, _res, url) => {
    console.log(`${req.method} ${url.pathname}`);
});
```

**Client:** extend `ClientApp` and override its hooks

```typescript
class App extends ClientApp {
    override start() {} // Once, when the DOM is ready: static layout, timers
    override onHashChange(hash: string) {} // On load and on every hash change: render the page
}
```

[Quick Start](./EXAMPLES.md#quick-start) builds the menu once in `start()`, enough for a few pages. [App Structure](#app-structure) rebuilds it on every page change to mark the active item.

### 3. ID Management

```typescript
// Auto-generated when onclick present
this.button('Click', { onclick: () => {} }); // id: btn-1

// Explicit for updates/removal
this.spinner({ id: 'loader' });
this.get('loader')?.remove();

// Nested components use predictable IDs
this.dropdown('Menu', items, { id: 'my-dropdown' });
// Creates: my-dropdown, my-dropdown-btn, my-dropdown-menu
this.table(rows, { id: 'users' });
// Creates: users (wrapper), users-table, users-table-body
```

### 4. Utility Classes

```typescript
// Type-safe autocomplete
this.div(content, { className: 'flex' }); // Single
this.div(content, { className: ['flex', 'gap-m'] }); // Multiple
this.div(content, { className: [isActive && 'opacity-50'] }); // Conditional (false/null/undefined filtered)
```

### 5. Styling

**Don't add custom styles unless required.** All components have default design and spacing.

Auto-spacing between blocks is driven by `--space-flow` (default `--space-m`). Set it to `0` on `:root`, `<body>`, or any container to disable — it inherits down the subtree.

```typescript
// ✅ Use defaults
this.button('Save');
this.card(content);

// ❌ Don't override without reason
this.button('Save', { style: { padding: '10px' } });

// ✅ Only when truly needed
this.image('photo.jpg', { style: { width: '100%', maxWidth: '400px' } });
```

### 6. Dependencies

No UI or server frameworks: the kit is the UI layer and the HTTP server. Server-side domain libraries are fine (API clients, DB drivers, loggers).

Browser libraries go without a bundler: put the ES module build in `public/modules/` and load it from `index.html` (`<script type="module">` or an import map). `public/` holds build output: unignore `public/modules/` in `.gitignore` and keep it in the `clean` script.

tsc doesn't see these files. Declare them in a `.d.ts` (`declare module 'lib';` for an import map name, `declare const lib: ...` for a `<script>` global) or map the name to the library's own `.d.ts` with `paths` in `tsconfig.client.json`.

---

## App Structure

Beyond a couple of pages: one module per page, data and UI state in `App` fields. Members that pages use stay public: a `this: App` function outside the class can't reach `private` or `protected`.

```typescript
// index.ts
import { ClientApp } from './static/client.js';
import { showReports } from './pages/reports.js';
import { showUsers } from './pages/users.js';
import type { User } from './types.js';

export class App extends ClientApp {
    users: User[] = []; // Data and UI state (filters, sort) survive re-renders
    status = ''; // Live value in brand, kept for menu rebuilds
    showUsers = showUsers.bind(this);
    showReports = showReports.bind(this);

    override start() {
        setInterval(() => {
            this.status = `updated ${new Date().toLocaleTimeString()}`;
            this.updateText('status', this.status);
        }, 5000);
    }

    override onHashChange(hash: string) {
        const pages = [
            { hash: 'users', text: 'Users', show: this.showUsers },
            { hash: 'reports', text: 'Reports', show: this.showReports },
        ];
        const page = pages.find((p) => p.hash === hash);
        if (!page) {
            this.go('#users'); // Unknown hash → default page
            return;
        }
        this.nav({
            brand: `My App <span id="status">${this.escapeHtml(this.status)}</span>`,
            items: pages.map((p) => ({ text: p.text, active: p === page, onclick: () => this.go(`#${p.hash}`) })),
        });
        page.show();
    }
}

new App();

// pages/users.ts: the type-only import keeps the cycle with index.ts out of the emitted JS
import type { App } from '../index.js';

export async function showUsers(this: App): Promise<void> {
    this.clear();
    // Load and render: see Async Patterns
}
```

Rebuild the menu only when the page changes: a rebuild replaces items under the cursor and loses clicks. Live values (server status, last update) go into a `<span id>` in `brand`: the timer updates the span in place, the field keeps the value across rebuilds.

---

## Anti-Patterns

❌ **Don't implement reactivity:**

```typescript
// Wrong - state changes don't update DOM
state.count++;

// Correct - explicit updates
this.count++;
this.updateText('counter', String(this.count));
```

❌ **Don't use external state management:**

```typescript
// Wrong
class StateManager { subscribe() {} dispatch() {} }

// Correct
state: { user: User | null } = { user: null };
this.state.user = data;
```

❌ **Don't fight string composition:**

```typescript
// Wrong - over-engineering
const components = [btn1, btn2].map((c) => c.render());

// Correct - string concatenation
this.button('1') + this.button('2');
```

---

## DOM Operations

```typescript
// ✅ Use framework helpers
this.get('id'); // Safe element access
this.updateText('id', text); // Update text node
this.updateHtml('id', html); // Update innerHTML
this.toggle('id', visible); // Show/hide

// ❌ Avoid direct DOM when helpers exist
document.getElementById('id').innerHTML = '...';

// ⚠️ Builders and toast insert strings as raw HTML, attribute values aren't escaped either
this.updateHtml('id', this.div(this.escapeHtml(name), { title: this.escapeHtml(name) }));
```

---

## Async Patterns

```typescript
// 1. Empty placeholder with ID
this.append(this.div('', { id: 'content' }));

// 2. Show spinner
this.updateHtml('content', this.spinner());

// 3. Fetch & update
const route = this.getHash();
const res = await this.apiGet('/api/users').catch(() => null); // Rejects without a body: network error, abort, invalid JSON
if (this.getHash() !== route) return; // User left the page while loading

// Any HTTP status resolves with the parsed body: check the expected field
if (!res?.users) {
    this.updateHtml('content', this.alert(this.escapeHtml(res?.error || 'Request failed'), { type: 'danger' }));
    return;
}
this.updateHtml('content', this.card(this.text(`${res.users.length} users`)));
```

---

## Server

```typescript
// Data under a named field the client checks (res.users)
api.json(res, { users });

// Errors: { error } with a status that tells what happened (404 no data, 409 already running, 503 not ready)
api.json(res, { error: 'Report not found' }, 404);

// Large payloads: compressed per Accept-Encoding
await api.jsonZip(req, res, report);
```

-   **CLI flags:** the kit parses `process.argv` with `strict: false` and owns `--port/-p`, `--host/-h`, `--public/-d`. Parse your own flags with a separate `parseArgs({ strict: false })`.
-   **Host:** without `--host`/`HOST` the server listens on all interfaces. A local tool sets `--host 127.0.0.1` in its npm script; an exposed app checks auth in `hooks.before`.
-   **Slow startup** (DB, external client): connect in the background without `await` and report readiness via a status endpoint (`connecting | ready | error` with the reason). The server answers at once; the client polls the status or gets it over SSE.

---

## Quick Reference

**Component syntax:** See [EXAMPLES.md](./EXAMPLES.md)

**Running:**

```bash
npm run dev          # Recompile server and client on change; doesn't run the server
npm start            # Run the compiled server (second terminal); restart after server changes
npm run build:start  # Build once and run
```

---

## Key Insights for AI

1. Check EXAMPLES.md for exact syntax
2. Components are string builders, not classes
3. IDs are explicit for updates, auto-generated otherwise
4. No frameworks = prefer Node.js/browser APIs
5. When uncertain, keep it simple and return strings
