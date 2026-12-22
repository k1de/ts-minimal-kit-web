// SHOWCASE.ts - Interactive component examples

import { ClientApp } from './static/client.js';
import type { AccordionItem, ButtonType, FlexDirection, NavItemType, Spacing, TextInputElement, ToastType } from './static/client.js';
import { iconGroups, icons } from './static/icons.js';
import { createSound } from './static/sound.js';

interface Server { name: string; region: string; cpu: number; memory: number; requests: number }

class ShowcaseApp extends ClientApp {
    readonly sound = createSound({ autoplayUnlock: true });
    private alertsItemType: NavItemType = 'danger';

    private readonly variants = [
        { type: 'default', label: 'Default' },
        { type: 'primary', label: 'Primary' },
        { type: 'success', label: 'Success' },
        { type: 'warning', label: 'Warning' },
        { type: 'danger', label: 'Danger' },
    ] as const;
    private readonly gapOptions = [0, 's', 12, 'm', 'l'] as const;

    private readonly pages = {
        home: this.showHome, overview: this.showOverview, typography: this.showTypography, buttons: this.showButtons, icons: this.showIcons,
        badges: this.showBadges, code: this.showCode, images: this.showImages, cards: this.showCards,
        grid: this.showGrid, flex: this.showFlex, tabs: this.showTabs, accordion: this.showAccordion,
        utilities: this.showUtilities, tables: this.showTables, alerts: this.showAlerts, modals: this.showModals,
        progress: this.showProgress, forms: this.showForms, components: this.showComponents, layouts: this.showLayouts,
    };

    override start(): void {
        this.toggleStickyMenus(true);
        this.main({ gap: 'l' });
        this.overlay(
            this.flex([
                this.button(this.icon(icons.moon), {
                    className: 'btn-icon',
                    'aria-label': 'Toggle theme',
                    onclick: () => this.toggleTheme(),
                }),
                this.button(this.icon(icons.menu), {
                    className: 'btn-icon',
                    'aria-label': 'Toggle navigation',
                    'aria-controls': 'nav sidebar',
                    'aria-expanded': true,
                    onclick: el => {
                        this.toggleNav();
                        this.toggleSidebar();
                        el.ariaExpanded = String(!this.get('sidebar')!.hidden);
                    },
                }),
            ], { direction: 'col', gap: 's', className: ['fixed', 'bottom-l', 'right-l', 'opacity-50'] }) +
            this.div('', { id: 'overlay-example' })
        );
    }

    override onHashChange(hash: string): void {
        const page = Object.hasOwn(this.pages, hash) ? hash as keyof typeof this.pages : 'home';
        this.closeModal();
        this.updateHtml('overlay-example', '');
        this.clear();
        this.pages[page].call(this);
        this.updateMenus(page);
        this.get('main')!.scrollTop = 0;
        window.scrollTo(0, 0);
    }

    private intro(title: string, description: string): void {
        this.setTitle(`${title} · SHOWCASE`);
        this.append(this.stack(this.heading(title, 1) + this.text(description, { className: 'text-secondary' }), 4));
    }

    private section(title: string, content: string, id?: string): void {
        this.append(this.card(this.heading(title) + content, { id, gap: 'm' }));
    }

    private buildMenus(page?: string) {
        const item = (icon: string, text: string, target: keyof typeof this.pages, type?: NavItemType) => ({
            text: this.icon(icon) + ' ' + text, active: page === target, type, href: `#${target}`,
        });
        return {
            items: [
                item(icons.home, 'Home', 'home'), item(icons.chart, 'Overview', 'overview'),
                item(icons.grid, 'Components', 'components'), item(icons.layout, 'Layouts', 'layouts'),
            ],
            sections: [
                {
                    title: 'UI Elements',
                    items: [
                        item(icons.type, 'Typography', 'typography'), item(icons.cursor, 'Buttons', 'buttons'),
                        item(icons.edit, 'Icons', 'icons'), item(icons.tag, 'Badges', 'badges'),
                        item(icons.image, 'Images', 'images'), item(icons.loader, 'Progress', 'progress'),
                    ],
                },
                {
                    title: 'Layout',
                    items: [
                        item(icons.card, 'Cards', 'cards'), item(icons.grid, 'Grid', 'grid'), item(icons.columns, 'Flex', 'flex'),
                        item(icons.tabs, 'Tabs', 'tabs'), item(icons.rows, 'Accordion', 'accordion'),
                        item(icons.sliders, 'Utilities', 'utilities'),
                    ],
                },
                { title: 'Forms', items: [item(icons.check, 'Inputs', 'forms')] },
                {
                    title: 'Feedback',
                    items: [item(icons.bell, 'Alerts', 'alerts', this.alertsItemType), item(icons.window, 'Modals', 'modals')],
                },
                { title: 'Other', items: [item(icons.code, 'Code', 'code'), item(icons.table, 'Tables', 'tables')] },
            ],
        };
    }

    private updateMenus(page: string): void {
        const { items, sections } = this.buildMenus(page);
        this.nav({
            items, gap: 4, padding: 's',
            brand: this.icon(icons.box) + this.link('ts-minimal-kit-web', { href: '#home' }),
        });
        this.sidebar({ sections, brand: 'SHOWCASE', gap: 's', className: 'sidebar-compact' });
    }

    private showHome(): void {
        this.intro('ts-minimal-kit-web', 'A zero-dependency TypeScript kit for building web interfaces.');

        const card = (title: string, description: string, link: string, href: string) => this.card(
            this.heading(title) + this.text(description) + this.link(link, { href }),
            { gap: 'm' }
        );
        this.append(this.grid([
            card('Components', 'Explore controls, data tables and feedback.', 'Browse components →', '#components'),
            card('Layouts', 'Try the spacing controls and compare layouts.', 'Open layout playground →', '#layouts'),
            card('Forms', 'Try field labels, validation and preferences.', 'Try the controls →', '#forms'),
        ], { columns: 3, gap: 'm' }));

        const title = this.heading('Project update', 3);
        const text = this.text('Changes saved locally.');
        this.section('Build a card',
            this.code("this.main({ gap: 'l' });\nthis.append(this.card(title + text, { gap: 12, padding: 'm' }));", {
                block: true, language: 'typescript', style: { whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' },
            }) +
            this.card(title + text, { gap: 12, padding: 'm' })
        );
        this.append(this.text('Created by tish & Claude', { className: 'text-muted', style: { fontSize: 14, lineHeight: 'var(--line)' } }));
    }

    // Sample data for the Overview page
    private readonly servers: Server[] = Array.from({ length: 24 }, (_, i) => ({
        name: 'web-' + String(i + 1).padStart(2, '0'),
        region: ['EU', 'US', 'Asia'][i % 3],
        cpu: i === 16 ? 94 : 22 + (i * 37) % 47,
        memory: 4 + (i * 13) % 11,
        requests: 21400 + (i * 7919) % 48300,
    }));
    private readonly filter = { region: 'All', search: '', sort: 'name' as 'name' | 'cpu' | 'requests', down: false };

    private showOverview(): void {
        const { servers, filter } = this;
        this.intro('Overview', 'A dashboard from the kit\'s own components. Sample data.');

        const sum = (key: 'cpu' | 'requests') => servers.reduce((total, server) => total + server[key], 0);
        const requests = sum('requests');
        const hours = Array.from({ length: 24 }, (_, i) => Math.round(requests / 24 * (1 + 0.55 * Math.sin((i - 8) / 12 * Math.PI))));
        const storage = this.progress(6.4, { max: 10, type: 'warning', 'aria-label': 'Storage used', style: { marginBlock: 10 } });
        this.append(this.grid([
            this.metric('success', icons.server, 'Servers', String(servers.length), this.icon(icons.warning, { style: { color: 'var(--warning)' } }) + ' 1 high load',
                this.bars('success', servers.map(({ name, cpu }) => ({ title: `${name}: ${cpu}%`, value: cpu, warn: cpu > 90 }))),
                ['CPU by server', `Average ${Math.round(sum('cpu') / servers.length)}%`]),
            this.metric('primary', icons.activity, 'Requests today', requests.toLocaleString('en'), '+4.2%<br>vs yesterday',
                this.bars('primary', hours.map((value, hour) => ({ title: `${hour}:00: ${value.toLocaleString('en')}`, value }))),
                ['By hour', 'Peak ' + Math.max(...hours).toLocaleString('en')]),
            this.metric('warning', icons.database, 'Storage', '6.4 TB', 'of 10 TB', storage, ['64% used', '3.6 TB free']),
        ], { columns: 3, gap: 'm' }));

        const regions = ['All', 'EU', 'US', 'Asia'].map(region => this.button(region, {
            'aria-pressed': region === filter.region,
            onclick: el => {
                filter.region = region;
                for (const button of el.parentElement!.children) button.ariaPressed = String(button === el);
                this.renderServers();
            },
        }));
        const search = this.input({
            type: 'search', placeholder: 'Search by name', 'aria-label': 'Search by name', value: filter.search,
            oninput: el => { filter.search = el.value; this.renderServers(); },
        });
        const sort = this.select({
            'aria-label': 'Sort by', selected: filter.sort,
            options: [{ value: 'name', text: 'Name' }, { value: 'cpu', text: 'CPU' }, { value: 'requests', text: 'Requests' }],
            onchange: el => { filter.sort = el.value as typeof filter.sort; this.renderServers(); },
        });
        const direction = () => this.icon(filter.down ? icons.down : icons.up);
        this.append(this.flex([
            this.div(this.icon(icons.search) + search, { className: 'input-icon' }),
            sort,
            this.button(direction(), {
                className: 'btn-icon', 'aria-label': 'Reverse order', title: 'Reverse order',
                onclick: el => {
                    filter.down = !filter.down;
                    el.innerHTML = direction();
                    this.renderServers();
                },
            }),
            this.button(this.icon(icons.refresh) + 'Refresh', { onclick: el => this.refresh(el) }),
            this.flex(regions, { gap: 's', className: 'ml-auto' }),
        ], { gap: 's' }));
        this.append(this.card('', { id: 'servers', padding: 0 }));
        this.renderServers();
    }

    private renderServers(): void {
        const { region, search, sort, down } = this.filter;
        const servers = this.servers
            .filter(server => (region === 'All' || server.region === region) && server.name.includes(search.trim().toLowerCase()))
            .sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name) : a[sort] - b[sort]) * (down ? -1 : 1));
        const actions = [['Restart', icons.refresh], ['Copy link', icons.link], ['Stop', icons.power]] as const;
        const rows = servers.map(({ name, region, cpu, memory, requests }) => {
            const high = cpu > 90;
            const buttons = actions.map(([label, icon]) => this.button(this.icon(icon), {
                className: ['btn-icon', 'btn-ghost'], 'aria-label': `${label} ${name}`, title: label,
                onclick: () => this.toast(`${label}: ${name}`),
            }));
            const title = this.span(name, { className: 'font-semibold', style: { color: 'var(--text)', whiteSpace: 'nowrap' } });
            return [
                this.flex([this.badge('', { type: high ? 'warning' : 'success' }), title, region, high ? this.badge('High load', { type: 'warning' }) : ''], {
                    gap: 's', className: ['flex-nowrap', 'items-center'],
                }),
                cpu + '%', memory + ' GB', requests.toLocaleString('en'),
                this.flex(buttons, { gap: 0, className: ['flex-nowrap', 'justify-end'] }),
            ];
        });
        this.updateHtml('servers', rows.length
            ? this.table(rows, { headers: ['Server', 'CPU', 'Memory', 'Requests', 'Actions'], className: ['table-numbers', 'w-full'] })
            : this.div('Nothing found', { padding: 'l', className: 'text-center' }));
    }

    private metric(type: 'primary' | 'success' | 'warning', icon: string, label: string, value: string, note: string, chart: string, captions: string[]): string {
        return this.card(
            this.flex([
                this.icon(icon, { style: { fontSize: 44, strokeWidth: '1.2', color: `var(--${type})` } }),
                this.div(label + this.div(value, { className: 'font-semibold', style: { fontSize: 24, lineHeight: 'var(--line)', color: 'var(--text)' } })),
                this.div(note, { className: ['ml-auto', 'text-right'] }),
            ], { gap: 's', className: ['flex-nowrap', 'items-center'], style: { fontSize: 14, lineHeight: 'var(--line)' } }) +
            chart +
            this.flex(captions.map(caption => this.span(caption)), { gap: 's', className: 'justify-between', style: { fontSize: 12, lineHeight: 'var(--line)' } }),
            { type, gap: 12 }
        );
    }

    private bars(type: string, items: { title: string; value: number; warn?: boolean }[]): string {
        const max = Math.max(...items.map(({ value }) => value));
        return this.flex(items.map(({ title, value, warn }) => this.div('', {
            title, style: { flex: 1, height: value / max * 100 + '%', borderRadius: '2px 2px 0 0', background: `var(--${warn ? 'warning' : type})` },
        })), { gap: 2, className: ['flex-nowrap', 'items-end'], style: { height: 28 } });
    }

    private showTypography(): void {
        this.intro('Typography', 'The page title uses Heading 1.');

        this.section('Headings',
            this.heading('Heading 2', 2) +
            this.heading('Heading 3', 3)
        );

        this.section('Lists',
            this.ul(['First item', 'Second item', 'Third item']) +
            this.ol(['Step one', 'Step two', 'Step three'])
        );
    }

    private showButtons(): void {
        this.intro('Buttons', 'Interactive button components');

        const buttons = this.variants.map(({ label, type }) =>
            this.button(label, { type, onclick: () => this.toast(label + ' clicked', { type }) })
        );
        this.section('Button Variants', this.flex(buttons));

        const tools = [['Edit', icons.edit], ['Copy link', icons.link], ['Delete', icons.trash]] as const;
        const square = (className: string[]) => tools.map(([label, icon]) => this.button(this.icon(icon), {
            className, 'aria-label': label, title: label, onclick: () => this.toast(label + ' clicked'),
        }));
        this.section('Buttons with Icons',
            this.flex([
                this.button(this.icon(icons.plus) + 'Create', { type: 'primary', onclick: () => this.toast('Created') }),
                this.button(this.icon(icons.download) + 'Download', { onclick: () => this.toast('Downloaded') }),
                this.button(this.icon(icons.refresh) + 'Refresh', { onclick: el => this.refresh(el) }),
            ]) +
            this.flex([...square(['btn-icon']), ...square(['btn-icon', 'btn-ghost'])], { gap: 's' }) +
            this.code(`this.button(this.icon(icons.plus) + 'Create', { type: 'primary' });
this.button(this.icon(icons.edit), { className: ['btn-icon', 'btn-ghost'], 'aria-label': 'Edit' });`, { block: true, language: 'typescript' })
        );

        this.section('Dropdown Menu', this.dropdown('Actions', [
            { text: this.icon(icons.edit) + 'Edit', onclick: () => this.toast('Edit clicked') },
            { text: this.icon(icons.trash) + 'Delete', onclick: () => this.toast('Delete clicked', { type: 'danger' }) },
        ], { type: 'primary' }));
    }

    /** The spinner is as large as the icon it replaces, so the button stays in place */
    private refresh(button: HTMLButtonElement): void {
        const content = button.innerHTML;
        button.innerHTML = this.spinner() + button.textContent;
        button.disabled = true;
        setTimeout(() => {
            button.innerHTML = content;
            button.disabled = false;
            if (button.isConnected) this.toast('Data refreshed', { type: 'success' });
        }, 1000);
    }

    private showIcons(): void {
        this.intro('Icons', 'Outlines from icons.ts, or your own on a 24 × 24 field.');

        this.section('Icons in Context',
            this.text('An icon takes its size and color from the text around it') +
            this.heading(this.icon(icons.server) + ' Servers', 1) +
            this.text(this.icon(icons.check, { style: { color: 'var(--success)' } }) + ' All systems operational') +
            this.icon(icons.database, { 'aria-label': 'Database', style: { fontSize: 40, color: 'var(--primary)' } })
        );

        // Whole SVGs, the way icon sites give them: solid, outlined and with colors of its own
        const heart = '<svg width="16" height="16" viewBox="0 0 16 16"><path d="M8 14L2 8a3.6 3.6 0 0 1 6-4 3.6 3.6 0 0 1 6 4z"/></svg>';
        const smile = '<svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="16" cy="16" r="12"/><path d="M11 18a5 5 0 0 0 10 0M12 12h.1M20 12h.1" stroke-linecap="round"/></svg>';
        const palette = '<svg viewBox="0 0 20 20"><path fill="#e03131" d="M2 2h7v7H2z"/><path fill="#2f9e44" d="M11 2h7v7h-7z"/><path fill="#5577ff" d="M2 11h7v7H2z"/><path fill="#e67700" d="M11 11h7v7h-7z"/></svg>';
        this.section('Icons from Any Set',
            this.text('Paste a whole SVG. It keeps its own colors, or takes the color of the text. An image becomes an icon with a class.') +
            this.flex([
                this.button(this.icon(heart) + 'Like', { type: 'danger', onclick: () => this.toast('Liked') }),
                this.button(this.icon(smile) + 'Feedback', { onclick: () => this.toast('Thank you') }),
                this.button(this.icon(palette) + 'Theme', { onclick: () => this.toggleTheme() }),
                this.button(this.image(this.picture(0), { className: ['icon', 'rounded-ellipse'] }) + 'Profile', { onclick: () => this.go('#images') }),
            ]) +
            this.code(this.escape(`const heart = '<svg viewBox="0 0 16 16"><path d="..."/></svg>';\nthis.button(this.icon(heart) + 'Like', { type: 'danger' });
this.button(this.image('photo.jpg', { className: ['icon', 'rounded-ellipse'] }) + 'Profile');`), {
                block: true, language: 'typescript',
            })
        );

        const groups = Object.entries(iconGroups).map(([group, set]) => {
            // Whole blocks with their own spacing: columns start level, a title never ends one
            const [first, second, ...rest] = Object.entries(set).map(([name, icon], i, { length }) => this.div(this.icon(icon) + ' ' + name, {
                style: { breakInside: 'avoid', paddingBottom: i < length - 1 ? 6 : 20 },
            }));
            const title = this.heading(group[0].toUpperCase() + group.slice(1), 3, { style: { paddingBottom: 6 } });
            return this.div(title + first + second, { style: { breakInside: 'avoid' } }) + rest.join('');
        });
        this.section('All Icons', this.code("import { icons } from './static/icons.js';\nthis.icon(icons.bell);", {
            block: true, language: 'typescript',
        }) + this.div(groups.join(''), { style: { columns: '9rem' } }));
    }

    // Self-contained image samples. Reuse each illustration across hash changes.
    private readonly pictures = new Map<number, string>();

    private picture(index: number): string {
        const cached = this.pictures.get(index);
        if (cached) return cached;
        const root = getComputedStyle(document.documentElement);
        const color = (key: string) => root.getPropertyValue('--' + key).trim();
        const ink = color(['primary', 'success', 'danger'][index % 3]);
        const sky = color('bg');
        const sun = color('warning');
        const peak = 90 + index * 36;
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
            <rect width="400" height="300" fill="${sky}"/>
            <rect width="400" height="300" fill="${ink}" opacity=".12"/>
            <circle cx="${314 - 33 * index}" cy="86" r="44" fill="${sun}"/>
            <path d="M0 185 L${peak} 68 L270 213 L330 142 L400 196 V300 H0Z" fill="${ink}" opacity=".45"/>
            <path d="M0 189 Q92 249 200 209 T400 160 V300 H0Z" fill="${ink}"/>
            <path d="M0 238 Q114 207 215 254 T400 217 V300 H0Z" fill="${sky}" opacity=".32"/>
        </svg>`;
        const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
        this.pictures.set(index, url);
        return url;
    }

    private showImages(): void {
        this.intro('Images', 'Responsive images, grids and keyboard actions.');

        this.section('Basic Image', this.image(this.picture(0), {
            alt: 'Sun above the mountains', style: { borderRadius: 12 },
        }));

        const images = [1, 2, 3].map(i => this.image(this.picture(i), {
            alt: 'Landscape ' + i, style: { width: '100%', borderRadius: 8 },
        }));
        this.section('Image Grid', this.grid(images, { columns: 3, gap: 'm' }));

        const choices = [1, 2, 3].map(i => this.image(this.picture(i + 3), {
            alt: 'Choose landscape ' + i,
            onclick: () => this.toast('Landscape ' + i + ' selected'),
            style: { width: 120, aspectRatio: '1', objectFit: 'cover', borderRadius: i === 2 ? '50%' : 12 },
        }));
        this.section('Clickable Images',
            this.text('Use Tab and Enter to select a landscape.') +
            this.flex(choices)
        );
    }

    private showCode(): void {
        this.intro('Code', 'Display inline and block code');

        this.section('Inline Code', this.div('Use inline code like ' + this.code('const x = 42') + ' within text.'));

        const example = `function greet(name) {
    return \`Hello, \${name}!\`;
}

const message = greet('World');
console.log(message);`;
        this.section('Block Code', this.code(example, { block: true, language: 'javascript' }));
    }

    private showBadges(): void {
        this.intro('Badges', 'Small status indicators');

        const badges = this.variants.map(({ label, type }) => this.badge(label, { type }));
        this.section('Badge Variants', this.flex(badges));

        this.section('Badges in Context',
            this.text('A badge is as tall as the line of text around it') +
            this.heading('Errors ' + this.badge('3', { type: 'danger' }), 1) +
            this.heading('Product title ' + this.badge('New', { type: 'success' }), 3) +
            this.text('Status: ' + this.badge('Active', { type: 'primary' })) +
            this.text(this.badge('', { type: 'success' }) + ' Online: a badge without a label is a dot') +
            this.table([['Tasks', this.badge('5')]], { className: 'table-compact' })
        );
    }

    private showCards(): void {
        this.intro('Cards', 'Container components');

        this.append(this.card('This is a basic card with simple content.'));

        const cards = this.variants.map(({ label, type }) =>
            this.card(this.heading(label, 3) + this.text(`type: '${type}'`, { className: 'text-secondary' }), { type, gap: 's' })
        );
        this.append(this.grid(cards, { columns: 5, gap: 'm' }));
        this.section('Card with Elements',
            this.text('Cards can contain any HTML content.') +
            this.flex([this.badge('New', { type: 'success' }), this.badge('Featured', { type: 'primary' })]) +
            this.separator(0) +
            this.button('View Details', { type: 'primary', onclick: () => this.toast('Card button clicked!') })
        );
    }

    private showGrid(): void {
        this.intro('Grid Layout', 'Responsive grid system');

        const cards = [
            ['First', 'primary'], ['Second', 'success'], ['Third', 'warning'], ['Fourth', 'danger'],
        ].map(([label, color], i) => this.card(
            this.heading(`Card ${i + 1}`, 3, { style: { color: `var(--${color})` } }) +
            this.text(label + ' item content'),
            { gap: 'm' }
        ));
        this.section('3 Column Grid', this.grid(cards, { columns: 3 }));

        const numbers = Array.from({ length: 8 }, (_, i) =>
            this.div(this.badge(String(i + 1), { type: 'primary' }), { className: 'text-center' })
        );
        this.section('8 Column Grid', this.grid(numbers, { columns: 8, gap: 's' }));
    }

    private showFlex(): void {
        this.intro('Flex Layout', 'Flexible box layouts');

        const stats = [
            ['1,234', 'Users', 'primary'],
            ['567', 'Orders', 'success'],
            ['89%', 'Success', 'warning'],
        ].map(([value, label, color]) => this.card(
            this.heading(value, 3, { style: { color: `var(--${color})` } }) +
            this.text(label, { className: 'text-muted' }),
            { gap: 0, className: ['text-center', 'flex-1'] }
        ));
        this.section('Stats Row (gap-l)', this.flex(stats, { gap: 'l' }));

        this.section('Action Buttons (gap-m)', this.flex([
            this.button('Save', { type: 'primary', onclick: () => this.toast('Saved') }),
            this.button('Cancel', { type: 'danger', onclick: () => this.toast('Cancelled') }),
            this.button('Preview', { onclick: () => this.go('#cards') }),
        ], { gap: 'm' }));

        const notification = (badge: string, message: string) => this.flex([badge, this.escape(message)], {
            padding: 's',
            className: 'text-right',
            style: { background: 'var(--bg-secondary)', borderRadius: 'var(--radius)' },
        });
        this.section('Notification List (column, gap-s)', this.flex([
            notification(this.badge('New', { type: 'success' }), 'New message from Admin'),
            notification(this.badge('Alert', { type: 'warning' }), 'System maintenance scheduled'),
            notification(this.badge('Info', { type: 'primary' }), 'Profile updated successfully'),
        ], { direction: 'col', gap: 's' }));
    }

    private showAccordion(): void {
        this.intro('Accordion', 'Expandable content sections');

        const questions: AccordionItem[] = [
            {
                title: 'What is TypeScript?',
                content: 'TypeScript is a typed superset of JavaScript that compiles to plain JavaScript.',
                open: true,
            },
            {
                title: 'Why use this framework?',
                content: 'Zero dependencies, full TypeScript support, and minimal footprint.',
            },
            {
                title: 'How to get started?',
                contentOptions: { gap: 's' },
                content: 'Install the kit and extend ClientApp class:' +
                    this.code('class MyApp extends ClientApp { }', { block: true }),
            },
        ];
        this.section('Basic Accordion',
            this.accordion(questions, { className: 'accordion-compact' }) +
            this.text('Using .accordion-compact utility', { className: 'text-muted' })
        );

        const features = this.ul([
            'Component-based architecture', 'Dark/light themes', 'Responsive design', 'Hash navigation',
        ]);
        const components = this.flex([
            this.badge('Buttons', { type: 'primary' }),
            this.badge('Cards', { type: 'success' }),
            this.badge('Tables', { type: 'warning' }),
            this.badge('Forms', { type: 'danger' }),
        ]);
        const example = `// Fetch users
const users = await this.apiGet('/api/users');

// Create user
await this.apiPost('/api/users', { data: { name: 'John' } });`;

        this.section('Rich Content', this.accordion([
            { title: 'Features', content: features },
            { title: 'Components', content: components },
            { title: 'API Example', content: this.code(example, { block: true, language: 'javascript' }) },
        ]));
    }

    private showUtilities(): void {
        this.intro('Utility Classes', 'Pre-built CSS utility classes with autocomplete');

        this.section('All Available Utilities: utils.css Source',
            this.code('', { id: 'utils-css-content', block: true, language: 'css', style: { maxHeight: 240 } }) +
            this.spinner({ id: 'utils-css-spinner' })
        );
        void this.loadUtilityStyles();

        this.section('Usage Patterns',
            this.text('Single class:') +
            this.code("className: 'flex'", { block: true }) +
            this.text('Multiple classes:') +
            this.code("className: ['flex', 'items-center', 'gap-m']", { block: true }) +
            this.text('Conditional classes:') +
            this.code("className: ['btn', isActive && 'opacity-50']", { block: true })
        );

        this.showDashboard();

        const rows = [
            ['John Doe', 'john@example.com', 'Admin'],
            ['Jane Smith', 'jane@example.com', 'User'],
            ['Bob Wilson', 'bob@example.com', 'User'],
        ];
        this.section('Table with Utilities',
            this.table(rows, { headers: ['Name', 'Email', 'Role'], className: ['table-striped', 'table-compact', 'w-full'] }) +
            this.code("className: ['table-striped', 'table-compact', 'w-full']", { block: true })
        );

        this.section('Position Utilities',
            this.text('Fixed positioning with centering') +
            this.button('Show Centered Card', { type: 'primary', onclick: () => this.showCenteredCard() }) +
            this.code("className: ['fixed', 'center', 'shadow-l', 'z-high']", { block: true })
        );

        const badges = [
            this.badge('Item A', { type: 'primary' }),
            this.badge('Item B', { type: 'success' }),
            this.badge('Item C', { type: 'warning' }),
        ];
        const examples = (direction: FlexDirection) => this.gapOptions.map(gap =>
            this.stack([
                this.text(`Direction: ${direction}, Gap: ${gap}`, { className: 'text-muted' }),
                this.flex(badges, { direction, gap }),
            ], 's')
        ).join('');
        const code = `this.flex(items, {
    direction: 'row', // or 'col'
    gap: 12           // or 0, 's', 'm', 'l', '1rem'
})`;
        this.section('Flexbox Playground',
            examples('row') + examples('col') + this.code(code, { block: true, language: 'javascript' })
        );
    }

    private async loadUtilityStyles(): Promise<void> {
        const source = document.querySelector('#utils-css-content code')!;
        const spinner = this.get('utils-css-spinner')!;
        const response = await fetch('utils.css').catch(() => null);
        source.textContent = response?.ok ? await response.text() : 'Could not load utils.css';
        spinner.remove();
    }

    private showDashboard(): void {
        let count = 0;
        const setCount = (value: number) => {
            count = value;
            this.updateText('counter', String(count));
            if (count) this.toast('Count: ' + count, { type: 'success' });
            else this.toast('Reset!');
        };
        const stat = (value: string, label: string, color: string, id?: string) => this.div(
            this.heading(value, 3, { id, style: { color: `var(--${color})` } }) +
            this.text(label, { className: 'text-muted' }),
            { className: 'text-center' }
        );
        const stats = [
            stat('0', 'Total Count', 'primary', 'counter'),
            stat('100%', 'Success Rate', 'success'),
            stat('24/7', 'Uptime', 'warning'),
        ];
        const actions = [
            this.button('Increment', { type: 'primary', onclick: () => setCount(count + 1) }),
            this.button('Reset', { type: 'danger', onclick: () => setCount(0) }),
        ];
        const code = `this.grid(stats, { columns: 3 })
this.div(value + label, { className: 'text-center' })
this.flex(actions, { gap: 's', className: 'justify-center' })`;

        this.section('Dashboard Example',
            this.text('Combining utilities for complex layouts') +
            this.heading('Stats', 3) +
            this.card(this.grid(stats, { columns: 3 })) +
            this.flex(actions, { gap: 's', className: 'justify-center' }) +
            this.code(code, { block: true, language: 'javascript' })
        );
    }

    private showCenteredCard(): void {
        const content = this.heading('Centered Card') +
            this.text('This card uses the fixed and center utilities.') +
            this.button('Close', { type: 'danger', onclick: () => this.updateHtml('overlay-example', '') });

        this.updateHtml('overlay-example', this.card(content, {
            gap: 'm', className: ['fixed', 'center', 'shadow-l', 'z-high'], style: { width: 'min(90vw, 360px)' },
        }));
    }

    private showTabs(): void {
        this.intro('Tabs', 'Tabbed content containers');

        const overview = this.heading('Project Overview', 3) +
            this.text('This section contains general project information.') +
            this.separator(0) +
            this.flex([
                this.badge('Active', { type: 'success' }),
                this.badge('3 members', { type: 'primary' }),
                this.badge('Updated today'),
            ]);

        const tasks = this.heading('Task List', 3) +
            this.table(['Complete documentation', 'Review pull requests', 'Update dependencies']) +
            this.button('Add Task', { type: 'primary', onclick: () => this.toast('Task added') });

        this.section('Tab Navigation', this.tabs([
            { label: 'Overview', content: overview },
            { label: 'Tasks', content: tasks },
        ], { label: 'Project', panel: { gap: 'm' } }));
    }

    private showTables(): void {
        this.intro('Tables', 'Data display');

        const status = (text: string, type: ButtonType) => this.badge(text, { type });
        const users = this.table([
            ['1', 'Charlie Chaplin', status('Active', 'success')],
            ['2', 'Marilyn Monroe', status('Pending', 'warning')],
            ['3', 'Jim Carrey', status('Active', 'success')],
            ['4', 'John Wick', status('Inactive', 'danger')],
        ], { headers: ['ID', 'Name', 'Status'], className: 'w-full' });

        const topics = this.table([
            'Introduction to TypeScript',
            'Setting up your environment',
            'Basic types and interfaces',
            'Working with components',
            'Advanced patterns',
        ], { className: 'w-full' });

        this.append(this.card(this.grid([
            this.stack(this.heading('Basic Table') + users),
            this.stack(this.heading('Simple List') + topics),
        ], { columns: 2 })));

        const visits = this.table([
            ['Mon', '124', '318'],
            ['Tue', '156', '402'],
            ['Wed', '138', '351'],
            ['Thu', '172', '466'],
            ['Fri', '149', '392'],
        ], { headers: ['Day', 'Visits', 'Views'], className: ['table-striped', 'table-compact', 'w-full'] });

        const features = this.table([
            ['Zero dependencies', '✓'],
            ['TypeScript', '✓'],
            ['Dark mode', '✓'],
            ['Responsive', '✓'],
            ['Sticky menus', '✓'],
        ], { headers: ['Feature', 'Status'], className: ['table-compact', 'w-full'] });

        this.section('Compact Tables', this.grid([
            this.stack(this.heading('Striped Table', 3) + visits, 's'),
            this.stack(this.heading('Feature List', 3) + features, 's'),
        ], { columns: 2 }));
    }

    private showAlerts(): void {
        this.intro('Alerts & Toasts', 'Feedback messages');

        const alerts = this.variants.map(({ label, type }) => this.alert(label + ' alert message', { type }));
        this.section('Alert Types', alerts.join(''));

        const notify = (label: string, type: ToastType, message: string, duration?: number) =>
            this.button(label, { type, onclick: () => this.toast(message, { type, duration }) });

        this.section('Toast Notifications', this.flex([
            notify('Default', 'default', 'Default message'),
            notify('Primary', 'primary', 'Primary message'),
            notify('Success', 'success', 'Success!'),
            notify('Warning', 'warning', 'Warning!'),
            notify('Danger + Permanent', 'danger', 'Action failed. Dismiss when ready.', 0),
            this.button('Success + Sound', {
                type: 'success',
                onclick: () => {
                    this.toast('Success!', { type: 'success' });
                    this.sound({ type: 'success', long: true });
                },
            }),
        ]));

        const label = () => 'Alerts item: ' + this.alertsItemType;
        const cycleType = (button: HTMLButtonElement) => {
            const index = this.variants.findIndex(item => item.type === this.alertsItemType);
            this.alertsItemType = this.variants[(index + 1) % this.variants.length].type;
            button.textContent = label();
            this.updateMenus('alerts');
        };
        this.section('Menu Item Type',
            this.text('The Alerts item in the sidebar takes the same types') +
            this.button(label(), { onclick: cycleType })
        );
    }

    private showModals(): void {
        this.intro('Modals', 'Modal dialogs');

        this.section('Modal Examples', this.flex([
            this.button('Simple Modal', { onclick: () => this.simpleModal() }),
            this.button('Confirm Modal', { type: 'primary', onclick: () => this.confirmModal() }),
            this.button('Blocking Modal', { type: 'danger', onclick: () => this.blockingModal() }),
        ]));
    }

    private simpleModal(): void {
        this.modal(
            this.heading('Simple Modal') +
            this.text('This is a simple modal dialog.') +
            this.button('Close', { type: 'primary', onclick: () => this.closeModal() }),
            { gap: 'm' }
        );
    }

    private confirmModal(): void {
        const confirm = () => {
            this.closeModal();
            this.toast('Confirmed!', { type: 'success' });
        };
        this.modal(
            this.heading('Confirm Action') +
            this.text('Are you sure you want to proceed?') +
            this.flex([
                this.button('Cancel', { onclick: () => this.closeModal() }),
                this.button('Confirm', { type: 'primary', onclick: confirm }),
            ]),
            { gap: 'm' }
        );
    }

    private blockingModal(): void {
        const finish = (message: string, type: ToastType) => {
            this.closeModal();
            this.toast(message, { type });
        };
        this.modal(
            this.alert(this.icon(icons.warning) + ' Critical Action Required', { type: 'warning' }) +
            this.heading('System Update') +
            this.text('This is a blocking modal. You cannot close it by clicking outside.') +
            this.flex([
                this.button('Decline', { type: 'danger', onclick: () => finish('Update declined', 'default') }),
                this.button('Accept', { type: 'primary', onclick: () => finish('Update accepted!', 'success') }),
            ]),
            { gap: 'm', block: true }
        );
    }

    private showProgress(): void {
        this.intro('Progress', 'Loading and progress states');

        this.section('Progress Bars',
            this.stack(this.variants.map(({ label, type }, i) => this.progress(20 + i * 15, { type, 'aria-label': label })), 'm') +
            this.flex([
                this.progress(40, { id: 'upload', type: 'primary', 'aria-label': 'Upload', className: 'flex-1' }),
                this.span('40%', { id: 'upload-text' }),
                this.button('Add 20%', { onclick: () => {
                    const value = (Number(this.val('upload')) + 20) % 120;
                    this.setVal('upload', String(value));
                    this.updateText('upload-text', value + '%');
                } }),
            ], { gap: 's', className: ['flex-nowrap', 'items-center'] }) +
            this.code(`this.progress(40, { id: 'upload', type: 'primary', 'aria-label': 'Upload' });
this.setVal('upload', '60');`, { block: true, language: 'typescript' })
        );

        this.section('Loading Spinners', this.flex(this.variants.map(({ label, type }) =>
            this.spinner({ type, role: 'status', 'aria-label': label, style: { fontSize: 40 } })), { gap: 'l' }));

        this.section('Spinners in Context',
            this.text('A spinner takes its size and color from the text around it') +
            this.heading('Loading ' + this.spinner(), 1) +
            this.text('Checking the connection ' + this.spinner()) +
            this.flex(this.variants.map(({ type }) => this.button(this.spinner() + 'Saving', { type }))) +
            this.table([['Tasks', this.spinner()]], { className: 'table-compact' })
        );
    }

    private showForms(): void {
        this.intro('Forms', 'Labels, validation and native input controls.');

        this.section('Text Inputs',
            this.input({ id: 'text-input', label: 'Text Input', hint: 'Basic text input field', placeholder: 'Enter text…' }) +
            this.input({ id: 'email-input', label: 'Email Input', type: 'email', placeholder: 'user@example.com' }) +
            this.input({ id: 'password-input', label: 'Password Input', type: 'password', autocomplete: 'new-password' }) +
            this.textarea({ id: 'textarea', label: 'Textarea', placeholder: 'Enter long text…', rows: 4 })
        );

        this.section('Select Elements', this.select({
            id: 'country', label: 'Country', selected: 'us',
            options: [
                { value: 'us', text: 'United States' },
                { value: 'uk', text: 'United Kingdom' },
                { value: 'ca', text: 'Canada' },
            ],
        }));

        const checks = [1, 2, 3].map(i => this.checkbox({ id: 'check' + i, label: 'Option ' + i, checked: i === 1 }));
        this.section('Checkboxes & Radio Buttons',
            this.stack(checks, 's') +
            this.separator(0) +
            this.radioGroup({
                name: 'radio-example', selected: 'opt1', gap: 's', role: 'radiogroup', 'aria-label': 'Choose one',
                options: ['A', 'B', 'C'].map((letter, i) => ({ value: 'opt' + (i + 1), text: 'Option ' + letter })),
            })
        );

        this.showLoginForm();
        this.showSettings();
    }

    private showLoginForm(): void {
        const validate = () => {
            const email = this.get('login-email') as HTMLInputElement;
            const password = this.get('login-pass') as HTMLInputElement;
            if (!email.reportValidity() || !password.reportValidity()) return;
            password.value = '';
            this.toast('Form is valid', { type: 'success' });
        };

        this.section('Login Form',
            this.text('Validation demo only. Use sample values. Nothing is sent.') +
            this.input({ id: 'login-email', label: 'Email', type: 'email', autocomplete: 'off', required: true }) +
            this.input({
                id: 'login-pass', label: 'Password', type: 'password', hint: 'At least 8 characters',
                autocomplete: 'new-password', minlength: 8, required: true,
            }) +
            this.checkbox({ id: 'remember', label: 'Remember me' }) +
            this.button('Sign In', { type: 'primary', onclick: validate })
        );
    }

    private showSettings(): void {
        let theme: string = this.getTheme();
        const apply = () => {
            const dark = theme === 'dark' || (theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
            this.toggleTheme(dark ? 'dark' : 'light');
            this.toast('Theme applied');
        };

        this.section('User Settings',
            this.heading('Theme', 3, { id: 'theme-label' }) +
            this.radioGroup({
                name: 'theme', selected: theme, gap: 's', role: 'radiogroup', 'aria-labelledby': 'theme-label',
                onchange: el => { theme = el.value; },
                options: [
                    { value: 'light', text: 'Light' },
                    { value: 'dark', text: 'Dark' },
                    { value: 'auto', text: 'System' },
                ],
            }) +
            this.heading('Notifications', 3) +
            this.checkbox({ id: 'email-notif', label: 'Email notifications', checked: true }) +
            this.checkbox({ id: 'push-notif', label: 'Push notifications' }) +
            this.button('Apply Theme', { type: 'success', onclick: apply })
        );
    }

    private showComponents(): void {
        this.intro('All Components', 'Open a section to try its components.');

        const cards = this.buildMenus().sections.map(({ title, items }) => {
            const links = items.map(({ text, href }) => this.link(text, { href }));
            return this.card(this.heading(title) + this.stack(links, 's'), { gap: 'm' });
        });
        this.append(this.grid(cards, { columns: 3, gap: 'm' }));
    }

    private showLayouts(): void {
        this.intro('Layouts', 'Gap separates direct children. Padding sets the space inside the edge.');

        const content = ['First', 'Second', 'Third'].map(text => this.alert(text, { type: 'primary' })).join('');
        let gap: Spacing = 12;

        const preview = () => {
            const padding = Number(this.val('padding'));
            this.updateHtml('preview', this.card(content, { id: 'preview-card', gap, padding }));
            const value = typeof gap === 'string' ? `'${gap}'` : gap;
            document.querySelector('#source code')!.textContent = `this.card(content, { gap: ${value}, padding: ${padding} });`;
        };

        const setGap = (size: Spacing) => {
            this.get('gap-' + gap)?.setAttribute('aria-pressed', 'false');
            gap = size;
            this.get('gap-' + gap)?.setAttribute('aria-pressed', 'true');
            preview();
        };

        const applyPreset = (size: Spacing) => {
            setGap(size);
            const card = this.get('preview-card')!;
            const pixels = typeof size === 'number' ? size : parseFloat(getComputedStyle(card).rowGap);
            this.setSlider('gap', pixels);
        };

        const controls = [
            this.slider('Gap', gap, setGap),
            this.slider('Padding', 16, preview),
        ];
        const presets = this.gapOptions.map(size => this.button(String(size).toUpperCase(), {
            id: 'gap-' + size, 'data-gap': size,
            'aria-pressed': size === gap, 'aria-label': 'Set gap to ' + size,
            style: { paddingInline: 0, minWidth: 42 },
            onclick: () => applyPreset(size),
        }));

        this.section('Spacing playground',
            this.grid(controls, { columns: 2, gap: 'm' }) +
            this.flex(presets, { gap: 's' }) +
            this.div('', { id: 'preview' }) +
            this.code('', { id: 'source', block: true, 'aria-live': 'polite', style: { whiteSpace: 'pre-wrap' } }),
            'spacing'
        );
        preview();

        this.section('Layout Modes',
            this.ul(['Content only', 'Navigation bar', 'Sidebar', 'Navigation bar and sidebar'], { gap: 's' }) +
            this.link('Explore utility classes →', { href: '#utilities' })
        );
    }

    private slider(label: 'Gap' | 'Padding', value: number, onInput: (value: number) => void): string {
        const id = label.toLowerCase();
        const caption = `<label class="label" for="${id}">${label} · <span id="${id}-value">${value} px</span></label>`;
        const input = this.input({
            id, type: 'range', min: 0, max: 40, step: 0.5, value: String(value), 'aria-valuetext': value + ' px',
            oninput: el => {
                this.showPixels(el);
                onInput(Number(el.value));
            },
        });
        return this.stack([caption, input], 's');
    }

    private setSlider(id: string, pixels: number): void {
        const input = this.get(id) as HTMLInputElement;
        if (pixels > Number(input.max)) input.max = String(pixels);
        input.valueAsNumber = pixels;
        this.showPixels(input);
    }

    private showPixels(input: TextInputElement): void {
        const text = input.value + ' px';
        this.updateText(input.id + '-value', text);
        input.ariaValueText = text;
    }
}

// Expose the demo for the browser console.
Object.assign(window, { showcaseApp: new ShowcaseApp() });
