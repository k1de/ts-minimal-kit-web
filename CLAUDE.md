# Claude Guide for ts-minimal-kit-web

**→ [EXAMPLES.md](./EXAMPLES.md) — syntax reference, check it first.** Complete screens: [SHOWCASE](./src/client/SHOWCASE.ts).

**Mental model:**

-   Functions return HTML strings, compose them with `+` or arrays
-   No virtual DOM, no reactivity: state lives in fields, updates are explicit
-   No frameworks and bundlers: native browser and Node.js APIs

## Critical Rules

### 1. Never Modify Kit Files

```
src/*/static/     ← Core client and server code
public/styles.css ← Base styles
public/utils.css  ← Utility classes
```

Kit updates are copied over these files. Put what's missing in your own files: pages, helpers, icons, page styles.

### 2. Escape External Data

```typescript
// ❌ Any content is HTML: labels, menu items, table cells, toasts
this.text(user.name);

// ✅ Escape it yourself. Attributes and field values are escaped automatically
this.text(this.escape(user.name), { title: user.name });
this.text(this.br(user.bio)); // Keeps line breaks
this.updateText('name', user.name); // Plain text
```

### 3. Space with Gap

```typescript
// ❌ Margins and spacers between blocks
this.card(title + this.spacer('m') + text);

// ✅ gap on every parent that needs it, it affects direct children only
this.card(title + text, { gap: 'm' });
this.stack([title, text], 8);
```

`'s'`, `'m'`, `'l'`, pixels or a length in px, rem, em, %. `main({ gap })` stays until the next `main()`.

### 4. Style Only When Required

Components have a default design. First `type`, then `className`, `style` last:

```typescript
this.button('Save', { type: 'primary', className: ['ml-auto', busy && 'opacity-50'] });
this.image('photo.jpg', { style: { maxWidth: 400 } });
```

### 5. Ids

```typescript
// Set an id on what you update. It names the whole component, parts get their own
this.dropdown('Menu', items, { id: 'actions' }); // actions-btn, actions-menu
this.checkbox({ id: 'agree', label: 'I agree' }); // agree-input
```

### 6. Function Signatures

Server handlers and hooks receive `(req, res, url)`, unused ones get `_`. Imports end with `.js`, types use `import type`.

## App Structure

One module per page, data and UI state in `App` fields. Members that pages use stay public.

```typescript
// src/client/index.ts
import { ClientApp } from './static/client.js';
import { showUsers } from './pages/users.js';

export class App extends ClientApp {
    filter = ''; // Survives re-renders
    showUsers = showUsers.bind(this);

    override start() {
        this.main({ gap: 'l' });
    }

    override onHashChange(hash: string) {
        this.closeModal();
        this.nav({ brand: 'Reports', items: [{ text: 'Users', href: '#users', active: hash === 'users' }] });
        if (hash === 'users') this.showUsers();
        else this.html(this.heading('Home', 1));
    }
}

new App();
```

```typescript
// src/client/pages/users.ts
import type { App } from '../index.js';

export async function showUsers(this: App): Promise<void> {
    this.html(this.heading('Users', 1) + this.div(this.spinner(), { id: 'users' }));
    const target = this.get('users');
    const result = await this.apiResult<{ users?: string[]; error?: string }>('/api/users').catch(() => null); // Network error
    if (!target?.isConnected) return; // The user left the page while loading

    if (!result?.ok || !result.data?.users) {
        this.updateHtml('users', this.alert(this.escape(result?.data?.error || 'Request failed'), { type: 'danger' }));
        return;
    }
    this.updateHtml('users', this.ul(result.data.users.map((name) => this.escape(name))));
}
```

-   Load data first, then build markup and insert it right away: handlers attach on insertion.
-   Change live values with `updateText`, rebuild a menu only when the page changes.
-   `href` for navigation, `onclick` for actions.
-   Fields need a `label`, icon buttons an `aria-label`, `modal(content, { block: true })` its own close button.
-   A browser library: its ES module build in `public/modules/`, an import map in `index.html`, types in a `.d.ts` (`declare module 'lib'`).

## Server

```typescript
api.json(res, { users }); // Data under a named field
api.json(res, { error: 'Report not found' }, 404); // Errors: { error } with a status that tells what happened
await api.jsonZip(req, res, report); // Large responses
const body = await api.parseBody(req); // Validate it. The router answers 400 and 413 itself
```

-   **Auth:** in `hooks.before`. Without `--host 127.0.0.1` the server listens on all interfaces, with it a domain behind a proxy needs `--allowed-hosts`.
-   **Private files:** outside `public/`, everything there is served.
-   **Other sites:** their writes get 403, `{ crossSite: true }` opens a route.
-   **Flags:** the kit owns `--port/-p`, `--host/-h`, `--public/-d`, `--allowed-hosts`, `--follow-symlinks`. Read yours with a separate `parseArgs({ options, strict: false })`.
-   **Slow startup** (DB, external client): connect in the background and report readiness in a status endpoint.
-   **SSE:** clear timers on `res.once('close', ...)`.

## Build and Check

```bash
npm run dev                   # Recompile on change, doesn't run the server
npm run build:start           # Build and run
npm run build:start:showcase  # Build and run the demo
npm test                      # Type checks and Node.js tests
```

`public/js/` and `dist/` are generated, never edit them: `npm run clean` deletes both.
