# ts-minimal-kit-web

Minimal TypeScript web kit: zero dependencies, full-stack ready, strict typing.

[![Demo](https://img.shields.io/badge/demo-live-success)](https://ts-minimal-kit-web.netlify.app)

## Philosophy

1. **Minimalism** — No dependencies. No frameworks. No bloat.
2. **Simplicity** — Functions return HTML strings. Combine them. Ship it.
3. **Just JavaScript** — If you know JS, you can handle many tasks here.
4. **Content is HTML** — Escape external data yourself with `escape()`. Attributes and field values are escaped automatically.

[Component examples](./EXAMPLES.md) · [SHOWCASE](./src/client/SHOWCASE.ts) · [Build and run](#quick-start)

## Migrating from 3.x

Update the client, HTML shell, `tsconfig.client.json` and both stylesheets together. This revision removes automatic block margins and the legacy API overloads.

```typescript
this.main({ gap: 'l' });
this.append(this.card(this.heading('Profile') + this.text(this.escape(name)), { gap: 12, padding: 'm' }));
```

-   Set distances on the parent. Numbers are CSS pixels. `0` and `'none'` are equivalent. See [spacing values](./EXAMPLES.md#spacing-values).
-   Content stays HTML, as in 3.x. [Attributes and field values](./EXAMPLES.md#text-and-html) are now escaped automatically. Load data first, then build interactive markup and insert it right away.
-   Use `modal(content, { block: true })`, `api(url, config)` and `apiResult<T>` for status. Drop redundant escaping and move extra attributes into `attrs`.
-   Check JSON payload sizes. The server defaults to 1 MiB per body. Dropdowns and dialogs require modern browsers with native Popover and Dialog APIs.

## Project Structure

```
ts-minimal-kit-web/
├── src/
│   ├── server/        # Server-side code
│   │   ├── app.ts     # Server entry point
│   │   ├── router.ts  # API routes
│   │   └── static/    # Core server modules
│   └── client/        # Client-side code
│       ├── index.ts   # Client entry point
│       ├── SHOWCASE.ts  # demonstration of features
│       └── static/    # UI framework (+ opt-in icons and sounds)
├── public/            # Static files & compiled client
│   ├── index.html     # Main HTML
│   ├── js/            # Compiled client (created automatically)
│   ├── styles.css     # Base styles
│   └── utils.css      # Utility classes
├── scripts/           # Demo and test commands
│   └── tests/         # Node.js tests, type checks and browser checks
├── dist/              # Compiled server (created automatically)
├── .gitignore         # Ignored files
├── package.json       # Project settings
├── tsconfig.json      # Editor root (references server, client, demo)
├── tsconfig.server.json  # Server TypeScript config
├── tsconfig.client.json  # Client TypeScript config
├── tsconfig.showcase.json # Isolated demo build
├── EXAMPLES.md        # Component examples
├── CLAUDE.md          # Guide for AI
└── README.md          # This file
```

## How to Use This Kit

### ⚡ Method 1: [CLI Installer](https://www.npmjs.com/package/ts-minimal-kit-cli) (Recommended)

```bash
npm install -g ts-minimal-kit-cli
ts-minimal-kit-web my-project
```

_Automatically clones template, removes git history, initializes new repository, installs dependencies._

### 🎯 Method 2: GitHub Template

1. Click the **"Use this template"** button on the [repository page](https://github.com/k1de/ts-minimal-kit-web)
2. Create a new repository based on the kit
3. Clone your new repository:
    ```bash
    git clone https://github.com/your-username/your-project.git
    cd your-project
    ```

### 📦 Method 3: degit

```bash
npx degit k1de/ts-minimal-kit-web my-project
cd my-project
```

### 🔄 Method 4: Git clone + Initialize new repository

```bash
git clone https://github.com/k1de/ts-minimal-kit-web.git my-project
cd my-project
npm run degit    # Remove git history
git init         # Initialize new repository
```

### 📥 Method 5: Download ZIP

1. Download ZIP archive from [GitHub](https://github.com/k1de/ts-minimal-kit-web/archive/refs/heads/main.zip)
2. Extract to desired folder
3. Rename folder to your project name

## Quick Start

**Setup:**

```bash
npm install
```

**Development:**

```bash
npm run dev                   # Watch both projects without starting the server
npm run build                 # Compile both projects
npm start                     # Serve the compiled app
npm run build:start           # Build and serve the app
npm run build:showcase        # Build the server and the demo
npm run start:showcase        # Serve the existing demo
npm run build:start:showcase  # Build and serve the demo
npm test                      # Type checks and isolated Node.js tests
npm run clean                 # Remove generated outputs

# CLI options: --port (-p), --host (-h), --public (-d), --allowed-hosts, --follow-symlinks
# Env: PORT, HOST, PUBLIC_DIR, ALLOWED_HOSTS, FOLLOW_SYMLINKS=1
# node dist/app.js --port 4000 --public ./my-public
```

Use `dev:client`, `dev:server`, `build:client` or `build:server` for one project. Both compilers keep the last successful output on type errors.

SHOWCASE builds into `.tmp/showcase/`, a static site ready to publish. Tests compile into `.tmp/test/` and type-check SHOWCASE without rewriting it.

After building SHOWCASE, run `node scripts/tests/browser.mjs` for optional checks in headless Chrome: dialogs, menus and keyboard, then every demo page at three widths in both themes. Set `CHROME` to the browser executable if needed.

`clean` deletes `dist/`, `public/js/` and the demo and test builds, including files left from renamed sources. Your own files in `public/` stay. Stop watchers before cleaning.

## Features

### Server

-   HTTP server
-   RESTful API router
-   Rate limiting
-   Request hooks (before/after)
-   Response compression (br/gzip/deflate, tunable levels)
-   Bearer and Basic Auth
-   SSE streaming

### Client

-   Component-based UI framework
-   SPA hash routing
-   Dark/light theme support
-   Icons (opt-in set, or any SVG)
-   UI sounds (opt-in, no audio files)
-   Multiple layouts (nav, sidebar)
-   Menu item states (current page, colors)
-   REST API client
-   Full TypeScript definitions

### Components

Layouts: cards, stacks, grids, flex, tabs.
Forms: inputs, selects, checkboxes, tables.
Actions: buttons, dropdowns, modals.
Feedback: alerts, toasts, badges.
Graphics: icons, images.
Progress: progress bars, spinners.

**See [EXAMPLES.md](./EXAMPLES.md) for complete component reference and usage examples.**

## TypeScript Update

`typescript` and `@types/node` are listed as `*` (latest); installed versions are pinned only by your local lockfile.

**Recommendation:** Update to the latest versions, keeping `*`:

```bash
npm update typescript @types/node
```

To record them in package.json instead (as `^x.y.z` ranges): `npm install -D typescript@latest @types/node@latest`.

`@types/node` follows the newest Node.js major; on an older runtime install the matching one, e.g. `npm install -D @types/node@22`.

**TypeScript 7+** is a native compiler: it installs via platform-specific optional dependencies (don't use `--omit=optional`) and has no stable JS compiler API (the classic `ts.*` API is gone), so tools like ts-node or typescript-eslint need TypeScript 5.x/6.x.

**Check current version:**

```bash
npx tsc --version
```

## TypeScript Settings

### Server (`tsconfig.server.json`)

-   Target: ESNext with Node.js types
-   Module: NodeNext (ESM)
-   Strict mode enabled
-   Source maps for debugging
-   Declaration files generation

### Client (`tsconfig.client.json`)

-   Target: ESNext with DOM library (no Node.js types)
-   Strict mode enabled
-   Module: NodeNext (native ESM in the browser, no bundler: relative imports need `.js`)
-   Comments removed, no source maps

## License

ISC © tish
