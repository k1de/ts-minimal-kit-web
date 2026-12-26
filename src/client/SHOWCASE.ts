// SHOWCASE.ts - Interactive component examples

import { ClientApp } from './static/client.js';
import type { NotificationType, Spacing, ThemeVariant } from './static/client.js';
import { iconGroups, icons } from './static/icons.js';
import { createSound } from './static/sound.js';

interface Server { name: string; region: string; cpu: number; memory: number; requests: number }

interface Metric {
    type: 'primary' | 'success' | 'warning';
    icon: string;
    label: string;
    value: string;
    note: string;
    chart: string;
    captions: string[];
}

class ShowcaseApp extends ClientApp {
    private readonly sound = createSound({ autoplayUnlock: true });
    private alertsItemType: NotificationType = 'danger';

    private readonly variants = [
        { type: 'default', label: 'Default' },
        { type: 'primary', label: 'Primary' },
        { type: 'success', label: 'Success' },
        { type: 'warning', label: 'Warning' },
        { type: 'danger', label: 'Danger' },
    ] as const;

    // In the order of the menus, like the methods below
    private readonly pages = {
        home: this.showHome, overview: this.showOverview, components: this.showComponents, layouts: this.showLayouts,
        typography: this.showTypography, buttons: this.showButtons, icons: this.showIcons,
        badges: this.showBadges, images: this.showImages, progress: this.showProgress,
        cards: this.showCards, grid: this.showGrid, flex: this.showFlex,
        tabs: this.showTabs, accordion: this.showAccordion, utilities: this.showUtilities,
        forms: this.showForms,
        alerts: this.showAlerts, modals: this.showModals,
        code: this.showCode, tables: this.showTables,
    };

    override start(): void {
        this.toggleStickyMenus(true);
        this.main({ gap: 'l' });
        this.overlay(this.flex([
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
        ], { direction: 'col', gap: 's', className: ['fixed', 'bottom-l', 'right-l', 'opacity-50'] }));
    }

    override onHashChange(hash: string): void {
        const page = Object.hasOwn(this.pages, hash) ? hash as keyof typeof this.pages : 'home';
        this.closeModal();
        this.clear();
        this.pages[page].call(this);
        this.updateMenus(page);
        window.scrollTo(0, 0);
    }

    /** The theme setting on the Forms page follows every other switch */
    override toggleTheme(theme?: ThemeVariant): ThemeVariant {
        const current = super.toggleTheme(theme);
        const radio = this.get('theme-' + current) as HTMLInputElement | null;
        if (radio) radio.checked = true;
        return current;
    }

    private intro(title: string, description: string): void {
        this.setTitle(`${title} · Showcase`);
        this.append(this.stack(this.heading(title, 1) + this.text(description, { className: 'text-secondary' }), 4));
    }

    private section(title: string, content: string): void {
        this.append(this.card(this.heading(title) + content, { gap: 'm' }));
    }

    private source(...lines: string[]): string {
        return this.code(this.escape(lines.join('\n')), {
            block: true, language: 'typescript', style: { whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' },
        });
    }

    // ========================================
    // MENUS
    // ========================================

    private buildMenus(page?: string) {
        const item = (icon: string, text: string, target: keyof typeof this.pages, type?: NotificationType) => ({
            text: this.icon(icon) + text, href: '#' + target, active: target === page, type,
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
        this.sidebar({ sections, brand: 'Showcase', gap: 's', className: 'sidebar-compact' });
    }

    // ========================================
    // MAIN PAGES
    // ========================================

    private showHome(): void {
        this.intro('ts-minimal-kit-web', 'A zero-dependency TypeScript kit for building web interfaces.');

        const card = (title: string, description: string, link: string, href: string) => this.card(
            this.heading(title) + this.text(description) + this.link(link, { href }),
            { gap: 'm' }
        );
        this.append(this.grid([
            card('Components', 'Explore controls, data tables and feedback.', 'Browse components →', '#components'),
            card('Layouts', 'Try gap and padding on a live card.', 'Open the playground →', '#layouts'),
            card('Forms', 'Try field labels, validation and settings.', 'Try the controls →', '#forms'),
        ], { columns: 3, gap: 'm' }));

        const title = this.heading('Project update', 3);
        const text = this.text('Changes saved locally.');
        this.section('Build a Card',
            this.source(
                "this.main({ gap: 'l' });",
                "this.append(this.card(title + text, { gap: 's' }));"
            ) +
            this.card(title + text, { gap: 's' })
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
        this.append(this.grid([
            this.metric({
                type: 'success', icon: icons.server, label: 'Servers', value: String(servers.length),
                note: this.icon(icons.warning, { style: { color: 'var(--warning)' } }) + ' 1 high load',
                chart: this.bars('success', servers.map(({ name, cpu }) => ({ title: `${name}: ${cpu}%`, value: cpu, warn: cpu > 90 }))),
                captions: ['CPU by server', `Average ${Math.round(sum('cpu') / servers.length)}%`],
            }),
            this.metric({
                type: 'primary', icon: icons.activity, label: 'Requests today', value: requests.toLocaleString('en'),
                note: '+4.2%<br>vs yesterday',
                chart: this.bars('primary', hours.map((value, hour) => ({ title: `${hour}:00: ${value.toLocaleString('en')}`, value }))),
                captions: ['By hour', 'Peak ' + Math.max(...hours).toLocaleString('en')],
            }),
            this.metric({
                type: 'warning', icon: icons.database, label: 'Storage', value: '6.4 TB',
                note: 'of 10 TB',
                chart: this.progress(6.4, { max: 10, type: 'warning', 'aria-label': 'Storage used', style: { marginBlock: 10 } }), // As tall as the bars
                captions: ['64% used', '3.6 TB free'],
            }),
        ], { columns: 3, gap: 'm' }));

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
        const regions = ['All', 'EU', 'US', 'Asia'].map(region => this.button(region, {
            'aria-pressed': region === filter.region,
            onclick: el => {
                filter.region = region;
                for (const button of el.parentElement!.children) button.ariaPressed = String(button === el);
                this.renderServers();
            },
        }));
        this.append(this.flex([
            this.div(this.icon(icons.search) + search, { className: 'input-icon' }),
            sort,
            this.button(direction(), {
                id: 'direction', className: 'btn-icon', 'aria-label': 'Reverse order', title: 'Reverse order',
                onclick: () => {
                    filter.down = !filter.down;
                    this.updateHtml('direction', direction());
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
            const title = this.span(name, { className: 'font-semibold', style: { color: 'var(--text)', whiteSpace: 'nowrap' } });
            const buttons = actions.map(([label, icon]) => this.button(this.icon(icon), {
                className: ['btn-icon', 'btn-ghost'], 'aria-label': `${label} ${name}`, title: label,
                onclick: () => this.toast(`${label}: ${name}`),
            }));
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

    private metric({ type, icon, label, value, note, chart, captions }: Metric): string {
        const number = this.div(value, { className: 'font-semibold', style: { fontSize: 24, lineHeight: 'var(--line)', color: 'var(--text)' } });
        return this.card(
            this.flex([
                this.icon(icon, { style: { fontSize: 44, strokeWidth: '1.2', color: `var(--${type})` } }),
                this.div(label + number),
                this.div(note, { className: ['ml-auto', 'text-right'] }),
            ], { gap: 's', className: ['flex-nowrap', 'items-center'], style: { fontSize: 14, lineHeight: 'var(--line)' } }) +
            chart +
            this.flex(captions.map(caption => this.span(caption)), {
                gap: 's', className: 'justify-between', style: { fontSize: 12, lineHeight: 'var(--line)' },
            }),
            { type, gap: 12 }
        );
    }

    private bars(type: Metric['type'], items: { title: string; value: number; warn?: boolean }[]): string {
        const max = Math.max(...items.map(({ value }) => value));
        return this.flex(items.map(({ title, value, warn }) => this.div('', {
            title, style: { flex: 1, height: value / max * 100 + '%', borderRadius: '2px 2px 0 0', background: `var(--${warn ? 'warning' : type})` },
        })), { gap: 2, className: ['flex-nowrap', 'items-end'], style: { height: 28 } });
    }

    /** The spinner is as large as the icon it replaces, so the button stays in place */
    private refresh(button: HTMLButtonElement): void {
        button.disabled = true;
        this.updateHtml(button.id, this.spinner() + 'Refresh');
        setTimeout(() => {
            if (!button.isConnected) return;
            button.disabled = false;
            this.updateHtml(button.id, this.icon(icons.refresh) + 'Refresh');
            this.toast('Data refreshed', { type: 'success' });
        }, 1000);
    }

    private showComponents(): void {
        this.intro('Components', 'Open a section to try its components.');

        const cards = this.buildMenus().sections.map(({ title, items }) => {
            const links = items.map(({ text, href }) => this.link(text, { href, className: ['flex', 'items-center', 'gap-s'] }));
            return this.card(this.heading(title) + this.stack(links, 's'), { gap: 'm' });
        });
        this.append(this.grid(cards, { columns: 3, gap: 'm' }));
    }

    private showLayouts(): void {
        this.intro('Layouts', 'Gap separates direct children. Padding sets the space inside the edge.');

        const content = ['First', 'Second', 'Third'].map(text => this.alert(text, { type: 'primary' })).join('');
        let gap: Spacing = 12;
        let padding = 16;

        // The controls and the preview follow the two values above
        const update = () => {
            const value = typeof gap === 'string' ? `'${gap}'` : gap;
            this.updateHtml('preview',
                this.card(content, { id: 'preview-card', gap, padding }) +
                this.source(`this.card(content, { gap: ${value}, padding: ${padding} });`)
            );
            const pixels = parseFloat(getComputedStyle(this.get('preview-card')!).rowGap); // A preset moves the slider to its size
            for (const [id, size] of [['gap', pixels], ['padding', padding]] as const) {
                this.setVal(id, String(size));
                this.updateText(id + '-value', size + ' px');
            }
            for (const button of this.get('presets')!.children) button.ariaPressed = String(button.id === 'gap-' + gap);
        };

        const slider = (id: string, label: string, set: (value: number) => void) => this.input({
            id, type: 'range', max: 48, step: 2, label: `${label} · ${this.span('', { id: id + '-value' })}`,
            oninput: el => { set(Number(el.value)); update(); },
        });
        const presets = ([0, 's', 12, 'm', 'l'] as const).map(size => this.button(String(size).toUpperCase(), {
            id: 'gap-' + size, className: 'btn-icon', 'aria-label': 'Set gap to ' + size,
            onclick: () => { gap = size; update(); },
        }));

        this.section('Spacing Playground',
            this.grid([
                slider('gap', 'Gap', value => { gap = value; }),
                slider('padding', 'Padding', value => { padding = value; }),
            ], { columns: 2, gap: 'm' }) +
            this.flex(presets, { id: 'presets', gap: 's' }) +
            this.div('', { id: 'preview', gap: 'm' })
        );
        update();
    }

    // ========================================
    // UI ELEMENTS
    // ========================================

    private showTypography(): void {
        this.intro('Typography', 'The page title is a heading of level 1.');

        this.section('Headings',
            this.heading('Heading 2', 2) +
            this.heading('Heading 3', 3)
        );

        this.section('Text',
            this.text(`Body text with a ${this.link('link', { href: '#home' })} and ${this.code('code')}`) +
            this.text('Secondary text', { className: 'text-secondary' }) +
            this.text('Muted text', { className: 'text-muted' })
        );

        this.section('Lists',
            this.ul(['First item', 'Second item', 'Third item']) +
            this.ol(['Step one', 'Step two', 'Step three'])
        );
    }

    private showButtons(): void {
        this.intro('Buttons', 'Actions with a label, an icon or a menu.');

        this.section('Button Variants', this.flex(this.variants.map(({ label, type }) =>
            this.button(label, { type, onclick: () => this.toast(label + ' clicked', { type }) })
        )));

        const actions = [['Edit', icons.edit], ['Copy link', icons.link], ['Delete', icons.trash]] as const;
        const tools = (...className: string[]) => actions.map(([label, icon]) => this.button(this.icon(icon), {
            className: ['btn-icon', ...className], 'aria-label': label, title: label,
            onclick: () => this.toast(label + ' clicked'),
        }));
        this.section('Buttons with Icons',
            this.flex([
                this.button(this.icon(icons.plus) + 'Create', { type: 'primary', onclick: () => this.toast('Created') }),
                this.button(this.icon(icons.download) + 'Download', { onclick: () => this.toast('Downloaded') }),
                this.button(this.icon(icons.refresh) + 'Refresh', { onclick: el => this.refresh(el) }),
            ]) +
            this.flex([...tools(), ...tools('btn-ghost')], { gap: 's' }) +
            this.source(
                "this.button(this.icon(icons.plus) + 'Create', { type: 'primary' });",
                "this.button(this.icon(icons.edit), { className: ['btn-icon', 'btn-ghost'], 'aria-label': 'Edit' });"
            )
        );

        this.section('Dropdown Menu', this.dropdown('Actions', [
            { text: this.icon(icons.edit) + 'Edit', onclick: () => this.toast('Edit clicked') },
            { text: this.icon(icons.trash) + 'Delete', onclick: () => this.toast('Delete clicked', { type: 'danger' }) },
        ], { type: 'primary' }));
    }

    private showIcons(): void {
        this.intro('Icons', 'Outlines from icons.ts, or your own on a 24 × 24 field.');

        this.section('Icons in Context',
            this.text('An icon takes its size and color from the text around it.') +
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
            this.source(
                `const heart = '<svg viewBox="0 0 16 16"><path d="..."/></svg>';`,
                "this.button(this.icon(heart) + 'Like', { type: 'danger' });",
                "this.button(this.image('photo.jpg', { className: ['icon', 'rounded-ellipse'] }) + 'Profile');"
            )
        );

        // Blocks with their own spacing: columns start level, a title keeps the first two icons with it
        const block = (content: string, paddingBottom: number) => this.div(content, { style: { breakInside: 'avoid', paddingBottom } });
        const groups = Object.entries(iconGroups).map(([group, set]) => {
            const title = this.heading(group, 3, { style: { textTransform: 'capitalize', paddingBottom: 6 } });
            const rows = Object.entries(set).map(([name, icon], i, { length }) => block(this.icon(icon) + ' ' + name, i < length - 1 ? 6 : 20));
            return block(title + rows.slice(0, 2).join(''), 0) + rows.slice(2).join('');
        });
        this.section('All Icons',
            this.source("import { icons } from './static/icons.js';", 'this.icon(icons.bell);') +
            this.div(groups.join(''), { style: { columns: '9rem' } })
        );
    }

    private showBadges(): void {
        this.intro('Badges', 'Small status indicators.');

        const badges = (hollow = false) => this.flex(this.variants.map(({ label, type }) => this.badge(label, { type, hollow })));
        this.section('Badge Variants',
            badges() + badges(true) +
            this.source("this.badge('Success', { type: 'success', hollow: true });")
        );

        this.section('Badges in Context',
            this.text('A badge is as tall as the line of text around it.') +
            this.heading('Errors ' + this.badge('3', { type: 'danger' }), 1) +
            this.heading('Product title ' + this.badge('New', { type: 'success' }), 3) +
            this.text('Status: ' + this.badge('Active', { type: 'primary' })) +
            this.text(this.badge('', { type: 'success' }) + ' Online: a badge without a label is a dot') +
            this.table([['Tasks', this.badge('5')]], { className: 'table-compact' })
        );
    }

    /** A sample landscape in place of a photo */
    private picture(index: number): string {
        const color = ['#5577ff', '#2f9e44', '#e03131'][index % 3];
        return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
            <rect width="400" height="300" fill="#fafafa"/>
            <rect width="400" height="300" fill="${color}" opacity=".12"/>
            <circle cx="${314 - 33 * index}" cy="86" r="44" fill="#e67700"/>
            <path d="M0 185 L${90 + index * 36} 68 L270 213 L330 142 L400 196 V300 H0Z" fill="${color}" opacity=".45"/>
            <path d="M0 189 Q92 249 200 209 T400 160 V300 H0Z" fill="${color}"/>
            <path d="M0 238 Q114 207 215 254 T400 217 V300 H0Z" fill="#fafafa" opacity=".32"/>
        </svg>`);
    }

    private showImages(): void {
        this.intro('Images', 'Responsive images, grids and keyboard actions.');

        this.section('Basic Image', this.image(this.picture(0), { alt: 'Sun above the mountains', style: { borderRadius: 12 } }));

        this.section('Image Grid', this.grid([1, 2, 3].map(i =>
            this.image(this.picture(i), { alt: 'Landscape ' + i, className: 'w-full', style: { borderRadius: 12 } })
        ), { columns: 3, gap: 'm' }));

        this.section('Clickable Images',
            this.text('Use Tab and Enter to select a landscape.') +
            this.flex([4, 5, 6].map(i => this.image(this.picture(i), {
                alt: 'Choose landscape ' + i, style: { width: 120, aspectRatio: 1, objectFit: 'cover', borderRadius: 12 },
                onclick: () => this.toast(`Landscape ${i} selected`),
            })))
        );
    }

    private showProgress(): void {
        this.intro('Progress', 'Loading and progress states.');

        const add = () => {
            const value = (Number(this.val('upload')) + 20) % 120;
            this.setVal('upload', String(value));
            this.updateText('upload-text', value + '%');
        };
        this.section('Progress Bars',
            this.stack(this.variants.map(({ label, type }, i) => this.progress(20 + i * 15, { type, 'aria-label': label }))) +
            this.flex([
                this.progress(40, { id: 'upload', type: 'primary', 'aria-label': 'Upload', className: 'flex-1' }),
                this.span('40%', { id: 'upload-text' }),
                this.button('Add 20%', { onclick: add }),
            ], { gap: 's', className: ['flex-nowrap', 'items-center'] }) +
            this.source(
                "this.progress(40, { id: 'upload', type: 'primary', 'aria-label': 'Upload' });",
                "this.setVal('upload', '60');"
            )
        );

        this.section('Loading Spinners', this.flex(this.variants.map(({ label, type }) =>
            this.spinner({ type, role: 'status', 'aria-label': label, style: { fontSize: 40 } })
        ), { gap: 'l' }));

        this.section('Spinners in Context',
            this.text('A spinner takes its size and color from the text around it.') +
            this.heading('Loading ' + this.spinner(), 1) +
            this.text('Checking the connection ' + this.spinner()) +
            this.flex(this.variants.map(({ type }) => this.button(this.spinner() + 'Saving', { type }))) +
            this.table([['Tasks', this.spinner()]], { className: 'table-compact' })
        );
    }

    // ========================================
    // LAYOUT
    // ========================================

    private showCards(): void {
        this.intro('Cards', 'Containers for any content.');

        this.append(this.card('This is a basic card with simple content.'));

        this.append(this.grid(this.variants.map(({ label, type }) =>
            this.card(this.heading(label, 3) + this.text(`type: '${type}'`, { className: 'text-secondary' }), { type, gap: 's' })
        ), { columns: 5, gap: 'm' }));

        this.section('Card with Elements',
            this.text('A card spaces its children with a gap.') +
            this.flex([this.badge('New', { type: 'success' }), this.badge('Featured', { type: 'primary' })], { gap: 's' }) +
            this.separator(0) +
            this.button('View Details', { type: 'primary', onclick: () => this.toast('Details opened') })
        );
    }

    private showGrid(): void {
        this.intro('Grid', 'Equal columns that become one on a phone.');

        const cards = (count: number) => Array.from({ length: count }, (_, i) =>
            this.card(String(i + 1), { padding: 'm', className: 'text-center' })
        );
        this.section('3 Columns',
            this.grid(cards(4), { columns: 3, gap: 'm' }) +
            this.source("this.grid(cards, { columns: 3, gap: 'm' });")
        );
        this.section('8 Columns',
            this.grid(cards(8), { columns: 8, gap: 's' }) +
            this.source("this.grid(cards, { columns: 8, gap: 's' });")
        );
    }

    private showFlex(): void {
        this.intro('Flex', 'Rows and columns of any content.');

        const stats = ([
            ['1,234', 'Users', 'primary'],
            ['567', 'Orders', 'success'],
            ['89%', 'Capacity', 'warning'],
        ] as const).map(([value, label, type]) => this.card(
            this.heading(value, 3) + this.text(label, { className: 'text-secondary' }),
            { type, className: ['text-center', 'flex-1'] }
        ));
        this.section('Stats Row',
            this.flex(stats) +
            this.source("this.flex(cards); // Each card has className: 'flex-1'")
        );

        this.section('Action Buttons',
            this.flex([
                this.button('Save', { type: 'primary', onclick: () => this.toast('Saved') }),
                this.button('Cancel', { onclick: () => this.toast('Cancelled') }),
                this.button('Preview', { className: 'ml-auto', onclick: () => this.go('#cards') }),
            ], { gap: 's' }) +
            this.source("this.flex(buttons, { gap: 's' }); // The last one has className: 'ml-auto'")
        );

        const notifications = ([
            ['New', 'success', 'New message from Admin'],
            ['Alert', 'warning', 'System maintenance scheduled'],
            ['Info', 'primary', 'Profile updated successfully'],
        ] as const).map(([label, type, message]) => this.text(this.badge(label, { type }) + ' ' + message));
        this.section('Notification List',
            this.flex(notifications, { direction: 'col', gap: 's' }) +
            this.source("this.flex(messages, { direction: 'col', gap: 's' });")
        );
    }

    private showTabs(): void {
        this.intro('Tabs', 'Several views in one place.');

        const overview = this.heading('Project Overview', 3) +
            this.text('This section contains general project information.') +
            this.separator(0) +
            this.flex([
                this.badge('Active', { type: 'success' }),
                this.badge('3 members', { type: 'primary' }),
                this.badge('Updated today'),
            ], { gap: 's' });

        const tasks = this.heading('Task List', 3) +
            this.table(['Complete documentation', 'Review pull requests', 'Update dependencies']) +
            this.button('Add Task', { type: 'primary', onclick: () => this.toast('Task added') });

        this.section('Tab Navigation', this.tabs([
            { label: 'Overview', content: overview },
            { label: 'Tasks', content: tasks },
        ], { 'aria-label': 'Project', panel: { gap: 'm' } }));
    }

    private showAccordion(): void {
        this.intro('Accordion', 'Sections that open on demand.');

        this.section('Compact Accordion',
            this.accordion([
                {
                    title: 'What is TypeScript?',
                    content: 'TypeScript is a typed superset of JavaScript that compiles to plain JavaScript.',
                    open: true,
                },
                {
                    title: 'Why use this kit?',
                    content: 'Zero dependencies, full TypeScript support and a minimal footprint.',
                },
                {
                    title: 'How to get started?',
                    content: 'Extend the ClientApp class:' + this.source('class App extends ClientApp { }'),
                    contentOptions: { gap: 's' },
                },
            ], { className: 'accordion-compact' }) +
            this.source("this.accordion(items, { className: 'accordion-compact' });")
        );

        this.section('Rich Content', this.accordion([
            {
                title: 'Features',
                content: this.ul(['Component-based architecture', 'Dark and light themes', 'Responsive design', 'Hash navigation']),
            },
            {
                title: 'Badges',
                content: this.flex(this.variants.map(({ label, type }) => this.badge(label, { type })), { gap: 's' }),
            },
            {
                title: 'API Example',
                content: this.source(
                    "const users = await this.apiGet('/api/users');",
                    "await this.apiPost('/api/users', { data: { name: 'John' } });"
                ),
            },
        ]));
    }

    private showUtilities(): void {
        this.intro('Utilities', 'CSS classes with autocomplete in className.');

        this.section('Usage Patterns', this.source(
            '// One class, several or by condition',
            "this.text('Total', { className: 'text-muted' });",
            "this.flex(actions, { className: ['items-center', 'w-full'], gap: 's' });",
            "this.button('Save', { className: ['ml-auto', busy && 'opacity-50'] });"
        ));

        this.section('Position Utilities',
            this.button('Show Centered Card', { type: 'primary', onclick: () => this.toggle('centered', true) }) +
            this.source("this.card(content, { className: ['fixed', 'center', 'z-high'], style: { width: 'min(90vw, 360px)' } });") +
            this.card(
                this.heading('Centered Card') +
                this.text('It stays in the middle of the window.') +
                this.button('Close', { onclick: () => this.toggle('centered', false) }),
                { id: 'centered', hidden: true, gap: 'm', className: ['fixed', 'center', 'z-high'], style: { width: 'min(90vw, 360px)' } }
            )
        );

        this.section('All Utilities', this.div(this.spinner({ role: 'status', 'aria-label': 'Loading' }), { id: 'utilities-source' }));
        void this.loadUtilities();
    }

    private async loadUtilities(): Promise<void> {
        const target = this.get('utilities-source');
        const result = await this.apiResult<string>('utils.css').catch(() => null);
        if (!target?.isConnected) return;
        this.updateHtml('utilities-source', result?.ok
            ? this.code(this.escape(result.data ?? ''), { block: true, language: 'css', style: { maxHeight: 400 } })
            : this.alert('Could not load utils.css', { type: 'danger' }));
    }

    // ========================================
    // FORMS
    // ========================================

    private showForms(): void {
        this.intro('Forms', 'Labels, validation and native input controls.');

        this.section('Text Inputs',
            this.input({ id: 'text-input', label: 'Text Input', hint: 'Basic text input field', placeholder: 'Enter text…' }) +
            this.input({ id: 'email-input', label: 'Email Input', type: 'email', placeholder: 'user@example.com' }) +
            this.input({ id: 'password-input', label: 'Password Input', type: 'password', autocomplete: 'new-password' }) +
            this.textarea({ id: 'textarea', label: 'Textarea', placeholder: 'Enter long text…', rows: 4 })
        );

        this.section('Select', this.select({
            id: 'country', label: 'Country', selected: 'us',
            options: [
                { value: 'us', text: 'United States' },
                { value: 'uk', text: 'United Kingdom' },
                { value: 'ca', text: 'Canada' },
            ],
        }));

        this.section('Checkboxes & Radio Buttons',
            this.stack([1, 2, 3].map(i => this.checkbox({ id: 'option-' + i, label: 'Option ' + i, checked: i === 1 })), 's') +
            this.separator(0) +
            this.radioGroup({
                name: 'option', selected: 'A', gap: 's', 'aria-label': 'Choose one',
                options: ['A', 'B', 'C'].map(value => ({ value, text: 'Option ' + value })),
            })
        );

        const signIn = () => {
            const fields = ['login-email', 'login-password'].map(id => this.get(id) as HTMLInputElement);
            if (!fields.every(field => field.reportValidity())) return;
            this.setVal('login-password', '');
            this.toast('Form is valid', { type: 'success' });
        };
        this.section('Login Form',
            this.text('Validation demo only. Use sample values. Nothing is sent.') +
            this.input({ id: 'login-email', label: 'Email', type: 'email', autocomplete: 'off', required: true }) +
            this.input({
                id: 'login-password', label: 'Password', type: 'password', hint: 'At least 8 characters',
                autocomplete: 'new-password', minlength: 8, required: true,
            }) +
            this.checkbox({ id: 'remember', label: 'Remember me' }) +
            this.button('Sign In', { type: 'primary', onclick: signIn })
        );

        this.section('User Settings',
            this.heading('Theme', 3, { id: 'theme-label' }) +
            this.radioGroup({
                name: 'theme', selected: this.getTheme(), gap: 's', 'aria-labelledby': 'theme-label',
                options: [{ value: 'light', text: 'Light' }, { value: 'dark', text: 'Dark' }],
                onchange: el => this.toggleTheme(el.value as ThemeVariant),
            }) +
            this.heading('Notifications', 3) +
            this.stack([
                this.checkbox({ id: 'email-notifications', label: 'Email notifications', checked: true }),
                this.checkbox({ id: 'push-notifications', label: 'Push notifications' }),
            ], 's')
        );
    }

    // ========================================
    // FEEDBACK
    // ========================================

    private showAlerts(): void {
        this.intro('Alerts & Toasts', 'Messages on the page and above it.');

        this.section('Alert Types', this.variants.map(({ label, type }) => this.alert(label + ' alert message', { type })).join(''));

        this.section('Toast Notifications', this.flex([
            ...this.variants.map(({ label, type }) =>
                this.button(label, { type, onclick: () => this.toast(label + ' message', { type }) })
            ),
            this.button('Permanent', { onclick: () => this.toast('Stays until dismissed', { duration: 0 }) }),
            this.button('With Sound', {
                onclick: () => {
                    this.toast('Success!', { type: 'success' });
                    this.sound({ type: 'success', long: true });
                },
            }),
        ]));

        this.section('Menu Item Types',
            this.text('The Alerts item in the sidebar takes the same types.') +
            this.flex(this.variants.map(({ label, type }) => this.button(label, {
                type, onclick: () => {
                    this.alertsItemType = type;
                    this.updateMenus('alerts');
                    this.toast('Alerts item: ' + label, { type });
                },
            })))
        );
    }

    private showModals(): void {
        this.intro('Modals', 'Dialogs above the page.');

        const finish = (message: string, type?: NotificationType) => {
            this.closeModal();
            this.toast(message, { type });
        };

        const simple = () => this.modal(
            this.heading('Simple Modal') +
            this.text('Close it with the button, Escape or a click outside.') +
            this.button('Close', { type: 'primary', onclick: () => this.closeModal() }),
            { gap: 'm' }
        );

        const confirm = () => this.modal(
            this.heading('Confirm Action') +
            this.text('Are you sure you want to proceed?') +
            this.flex([
                this.button('Cancel', { onclick: () => this.closeModal() }),
                this.button('Confirm', { type: 'primary', onclick: () => finish('Confirmed', 'success') }),
            ], { gap: 's' }),
            { gap: 'm' }
        );

        const blocking = () => this.modal(
            this.alert(this.icon(icons.warning) + ' Critical action required', { type: 'warning' }) +
            this.heading('System Update') +
            this.text('Only the buttons close this modal.') +
            this.flex([
                this.button('Decline', { onclick: () => finish('Update declined') }),
                this.button('Accept', { type: 'primary', onclick: () => finish('Update accepted', 'success') }),
            ], { gap: 's' }),
            { gap: 'm', block: true }
        );

        this.section('Modal Examples', this.flex([
            this.button('Simple Modal', { onclick: simple }),
            this.button('Confirm Modal', { onclick: confirm }),
            this.button('Blocking Modal', { onclick: blocking }),
        ]));
    }

    // ========================================
    // OTHER
    // ========================================

    private showCode(): void {
        this.intro('Code', 'Inline code and code blocks.');

        this.section('Inline Code', this.text(`Use inline code like ${this.code('const x = 42')} within text.`));

        this.section('Block Code', this.source(
            'function greet(name: string): string {',
            '    return `Hello, ${name}!`;',
            '}',
            '',
            "console.log(greet('World'));"
        ));
    }

    private showTables(): void {
        this.intro('Tables', 'Rows of text, numbers and components.');

        const status = (text: string, type: NotificationType) => this.badge(text, { type });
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
        ], { headers: ['Day', 'Visits', 'Views'], className: ['table-compact', 'table-striped', 'table-numbers', 'w-full'] });

        const features = this.table(
            ['Zero dependencies', 'TypeScript', 'Dark mode', 'Responsive', 'Sticky menus']
                .map(feature => [feature, this.icon(icons.check, { 'aria-label': 'Yes' })]),
            { headers: ['Feature', 'Status'], className: ['table-compact', 'w-full'] }
        );

        this.section('Compact Tables',
            this.grid([
                this.stack(this.heading('Striped Numbers', 3) + visits, 's'),
                this.stack(this.heading('Feature List', 3) + features, 's'),
            ], { columns: 2 }) +
            this.source("this.table(rows, { headers, className: ['table-compact', 'table-striped', 'table-numbers', 'w-full'] });")
        );
    }
}

// Expose the demo for the browser console.
Object.assign(window, { showcaseApp: new ShowcaseApp() });
