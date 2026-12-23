# ts-minimal-kit-web

Minimal TypeScript web kit: zero dependencies, full-stack ready, strict typing.

[![Demo](https://img.shields.io/badge/demo-live-success)](https://ts-minimal-kit-web.netlify.app)

## Philosophy

1. **Minimalism** — No dependencies. No frameworks. No bloat.
2. **Simplicity** — Functions return HTML strings. Combine them. Ship it.
3. **Just JavaScript** — If you know JS, you can handle many tasks here.
4. **Content is HTML** — Escape external data with `escape()`. Attributes are escaped for you.

Easy to start. Zero maintenance burden. Full ownership.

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
npm run dev                   # Recompile server + client on change (doesn't run the server)
npm run build:start           # Build and run
npm start                     # Run server only
npm run build:start:showcase  # Build and run showcase
npm test                      # Type checks and Node.js tests
npm run clean                 # Remove build output, your files in public/ stay

# CLI options: --port (-p), --host (-h), --public (-d), --allowed-hosts, --follow-symlinks
# Env: PORT, HOST, PUBLIC_DIR, ALLOWED_HOSTS, FOLLOW_SYMLINKS=1
# node dist/app.js --port 4000 --public ./my-public
```

_`dev` and `build` also run for one side: `dev:client`, `build:server`._

**Showcase:**

```bash
npm run build:showcase          # Static site in .tmp/showcase/, ready to publish
node scripts/tests/browser.mjs  # Check it in headless Chrome (CHROME sets the path)
```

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
-   Modern browsers: dropdowns and dialogs use the native Popover and Dialog APIs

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
