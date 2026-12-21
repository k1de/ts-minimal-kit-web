// SHOWCASE.ts - Interactive component examples

import { ClientApp } from './static/client.js';
import type { AccordionItem, ButtonType, FlexDirection, NavItemType, Spacing, TextInputElement, ToastType } from './static/client.js';
import { createSound } from './static/sound.js';

class ShowcaseApp extends ClientApp {
    readonly sound = createSound({ autoplayUnlock: true });
    private alertsItemType: NavItemType = 'danger';

    private readonly mobile = matchMedia('(max-width: 768px)');
    private readonly variants = [
        { type: 'default', label: 'Default' },
        { type: 'primary', label: 'Primary' },
        { type: 'success', label: 'Success' },
        { type: 'warning', label: 'Warning' },
        { type: 'danger', label: 'Danger' },
    ] as const;
    private readonly gapOptions = [0, 's', 12, 'm', 'l'] as const;

    private readonly pages = {
        home: this.showHome, typography: this.showTypography, buttons: this.showButtons,
        badges: this.showBadges, code: this.showCode, images: this.showImages, cards: this.showCards,
        grid: this.showGrid, flex: this.showFlex, tabs: this.showTabs, accordion: this.showAccordion,
        utilities: this.showUtilities, tables: this.showTables, alerts: this.showAlerts, modals: this.showModals,
        progress: this.showProgress, forms: this.showForms, components: this.showComponents, layouts: this.showLayouts,
    };

    override start(): void {
        this.toggleStickyMenus(true);
        this.main({ gap: 'l' });
        const className = ['aspect-square', 'w-full', 'p-0'];
        this.overlay(
            this.flex([
                this.button('🌓', {
                    className,
                    'aria-label': 'Toggle theme',
                    onclick: () => this.toggleTheme(),
                }),
                this.button('☰', {
                    id: 'menu-toggle',
                    className,
                    'aria-label': 'Toggle navigation',
                    'aria-controls': 'nav sidebar',
                    onclick: () => this.toggleMenus(),
                }),
            ], { direction: 'col', className: ['fixed', 'bottom-l', 'right-l', 'opacity-50'], style: { width: 44 } }) +
            this.div('', { id: 'overlay-example' })
        );
        const resetMenus = () => {
            this.toggleNav(true);
            this.setSidebarVisible(!this.mobile.matches);
        };
        this.mobile.addEventListener('change', resetMenus);
        resetMenus();
        this.on('sidebar', 'click', event => {
            if (this.mobile.matches && event.target instanceof HTMLAnchorElement) this.setSidebarVisible(false);
        });
    }

    private toggleMenus(): void {
        const visible = Boolean(this.get('sidebar')!.hidden);
        this.toggleNav(visible);
        this.setSidebarVisible(visible);
        if (visible && this.mobile.matches) window.scrollTo(0, 0);
    }

    private setSidebarVisible(visible: boolean): void {
        this.toggleSidebar(visible);
        this.get('menu-toggle')!.ariaExpanded = String(visible);
    }

    override onHashChange(hash: string): void {
        const page = Object.hasOwn(this.pages, hash) ? hash as keyof typeof this.pages : 'home';
        this.closeModal();
        this.updateHtml('overlay-example', '');
        this.clear();
        this.pages[page].call(this);
        this.updateMenus(page);
        if (this.mobile.matches) this.setSidebarVisible(false);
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
        const item = (text: string, target: keyof typeof this.pages, type?: NavItemType) => ({
            text, active: page === target, type, href: `#${target}`,
        });
        return {
            items: [item('Home', 'home'), item('Components', 'components'), item('Layouts', 'layouts')],
            sections: [
                {
                    title: 'UI Elements',
                    items: [
                        item('Typography', 'typography'), item('Buttons', 'buttons'), item('Badges', 'badges'),
                        item('Images', 'images'), item('Progress', 'progress'),
                    ],
                },
                {
                    title: 'Layout',
                    items: [
                        item('Cards', 'cards'), item('Grid', 'grid'), item('Flex', 'flex'), item('Tabs', 'tabs'),
                        item('Accordion', 'accordion'), item('Utilities', 'utilities'),
                    ],
                },
                { title: 'Forms', items: [item('Inputs', 'forms')] },
                { title: 'Feedback', items: [item('Alerts', 'alerts', this.alertsItemType), item('Modals', 'modals')] },
                { title: 'Other', items: [item('Code', 'code'), item('Tables', 'tables')] },
            ],
        };
    }

    private updateMenus(page: string): void {
        const { items, sections } = this.buildMenus(page);
        this.nav({
            items, gap: 4, padding: 's',
            brand: this.link('ts-minimal-kit-web', { href: '#home' }),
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
        this.append(this.text('Created by tish & Claude', { className: 'text-muted', style: { fontSize: 14 } }));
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

        this.section('Dropdown Menu', this.dropdown('Actions', [
            { text: 'Edit', onclick: () => this.toast('Edit clicked') },
            { text: 'Delete', onclick: () => this.toast('Delete clicked', { type: 'danger' }) },
        ], { type: 'primary' }));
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
            this.heading('Product Title', 3) +
            this.badge('New', { type: 'success' }) +
            this.separator(0) +
            this.heading('Product description with inline badge', 3) +
            this.flex([this.span('Status:'), this.badge('Active', { type: 'primary' })])
        );
    }

    private showCards(): void {
        this.intro('Cards', 'Container components');

        this.append(this.card('This is a basic card with simple content.'));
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

        const notification = (badge: string, message: string) => this.flex([badge, this.escapeHtml(message)], {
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
        try {
            const embedded = this.get('utils.css');
            if (embedded) {
                source.textContent = embedded.textContent;
                return;
            }
            const response = await fetch('utils.css');
            if (!response.ok) throw new Error();
            source.textContent = await response.text();
        } catch {
            source.textContent = 'Could not load utils.css';
        } finally {
            spinner.remove();
        }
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

        const status = (text: string, type: ButtonType) => this.badge(text, { type, style: { whiteSpace: 'nowrap' } });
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
            ['Offline demo', '✓'],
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
            this.alert('⚠️ Critical Action Required', { type: 'warning' }) +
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

        const spinner = this.spinner({ className: 'mx-auto', role: 'status', 'aria-label': 'Loading' });
        this.section('Loading Spinner', this.div(spinner, { padding: 'l' }));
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
