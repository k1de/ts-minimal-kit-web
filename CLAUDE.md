# Claude Guide for ts-minimal-kit-web

[Examples](./EXAMPLES.md) · [Client](./src/client/static/client.ts) · [SHOWCASE](./src/client/SHOWCASE.ts)

## App Structure

-   Start with `src/client/index.ts`, `src/server/app.ts` and `src/server/router.ts`. Keep application changes outside `src/*/static/`, `public/styles.css` and `public/utils.css` so kit files can be updated together.
-   Use native browser and Node.js APIs. Keep runtime dependencies minimal. Use `.js` extensions in relative imports and `import type` for types.
-   Extend `ClientApp`. Builders return strings. Compose with `+` or arrays. Keep state in fields, render pages in `onHashChange`, update individual elements for live values.
-   Put pages in separate modules as the app grows. A function with `this: App` can access public members when bound to the instance.

```typescript
import { ClientApp } from './static/client.js';

export class App extends ClientApp {
    override start() {
        this.main({ gap: 'l' });
    }

    override onHashChange(hash: string) {
        this.closeModal();
        this.nav({
            brand: 'Reports',
            items: [{ text: 'Users', href: '#users', active: hash === 'users' }],
        });
        this.html(this.heading(hash === 'users' ? 'Users' : 'Home', 1));
    }
}

new App();
```

## Layout

-   Set `gap` on each parent that needs spacing. It affects direct children only. `main` keeps its settings across `html`, `append` and `clear`. `main()` resets them.
-   Use `card(title + body, { gap: 'm' })` or `stack([title, body], 8)`. Use `separator(0)` inside a stack. Keep `spacer` for intentional empty blocks.
-   `gap` and `padding` accept `0`, `'none'`, `'s'`, `'m'`, `'l'`, pixel numbers and lengths in px, rem, em or %. Object styles support numeric lengths and unitless properties such as opacity and lineHeight. Sizes keep a 2px grid: add `lineHeight: 'var(--line)'` to a `fontSize` of your own.
-   `type` colors buttons, badges, cards, alerts, toasts, spinners, `progress(value)` and menu items. No type is the same as `'default'`. Buttons, tabs, fields and menu items share one height, `--control`.
-   Use `className` with a string or an array of utilities. Conditional entries like `busy && 'opacity-50'` are supported. See [utils.css](./public/utils.css).

## Content and Events

-   Any content is HTML. Escape external data yourself with `this.escape(value)`, or `this.br(value)` to keep line breaks. Attributes and field values (`value` of inputs and textareas) are escaped automatically.
-   Content covers `text`, `heading`, `button`, `link`, `code`, `alert`, `toast`, labels, menu items, titles, table cells and containers. Use `updateText` for live plain values. Keep templates, styles and attribute names application-controlled.
-   Load data first, then build interactive markup and insert it right away. The kit binds handlers during insertion. For an element outside the document call `this.bind(parent)`.
-   Use `icon(icons.plus)` with outlines from `static/icons.ts`, your own outline on a 24 × 24 field or a whole `<svg>`. Keep your icons in your own file. Give an image the class `icon` to make it one. Icon buttons take `className: 'btn-icon'`.
-   Use a stable unique `id` for elements you update. Use `updateText` for plain text and `updateHtml` for composed markup. Rebuild menus only when necessary. Use `href` for navigation and `onclick` for actions.
-   Give fields a `label`, use `hint` for help and give icon buttons an `aria-label`. For `modal(content, { block: true })` include an explicit close action.

## Async Patterns

```typescript
this.append(this.div(this.spinner(), { id: 'content' }));
const target = this.get('content');
const result = await this.apiResult<{ users?: string[]; error?: string }>('/api/users').catch(() => null);
if (!target?.isConnected) return;

if (!result?.ok || !Array.isArray(result.data?.users)) {
    this.updateHtml('content', this.alert(this.escape(result?.data?.error || 'Request failed'), { type: 'danger' }));
    return;
}
this.updateText('content', String(result.data.users.length));
```

`apiGet<T>` and the other shortcuts return the body even for HTTP errors. Use `apiResult<T>` for status. Handle empty responses, rejected requests and stale renders. Use `signal` to cancel obsolete requests.

## Server

-   Handlers and hooks receive `(req, res, url)`. Prefix unused parameters with `_`. Respond with named fields and a meaningful status. Use `await api.jsonZip(req, res, data)` for large responses.
-   Validate parsed data. `api.parseBody(req)` defaults to 1 MiB. Let the router handle invalid JSON and oversized bodies. Override the byte limit per route when necessary.
-   Before hooks can enforce authentication and rewrite routes. Compare guarded paths in lower case, file names ignore case on macOS and Windows. Keep private files outside the public directory. Hidden files and symlinks leading out of it are not served (`--follow-symlinks` opens the latter).
-   Use `--host 127.0.0.1` for local-only services. The server then answers only to loopback host names. Add a proxied domain with `--allowed-hosts`. API writes that browsers send from other sites get 403. Pass `{ crossSite: true }` as the last route argument only for a route meant for other sites. It handles CORS. The kit owns `--port/-p`, `--host/-h`, `--public/-d`, `--allowed-hosts` and `--follow-symlinks`.
-   Close resources on disconnect. Use `res.once('close', ...)` for SSE timers. Keep startup responsive and expose readiness separately for slow services.

## Build and Check

```bash
npm run dev                   # Watch server and client
npm run build:start           # Build and run the app
npm run build:start:showcase  # Serve the separate demo
npm test                      # Type checks and isolated Node.js tests
```

Generated client files go to `public/js/` and server files to `dist/`. Never edit them, `npm run clean` deletes both folders. SHOWCASE lives in `.tmp/showcase/`. Tests use `.tmp/test/`.
