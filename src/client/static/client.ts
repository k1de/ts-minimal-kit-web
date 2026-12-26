// client.ts - Minimal UI framework

/**
 * MINIMAL UI FRAMEWORK
 *
 * Lightweight TypeScript UI framework with zero dependencies
 * Interactive components attach handlers when inserted
 * Methods return HTML strings for efficient rendering
 *
 * Usage: Extend ClientApp and override start() method
 */

// ========================================
// TYPES
// ========================================

// Utility Types
// ----------------------------------------

/** Utility classes from utils.css and component modifiers from styles.css. */
type UtilityClass =
    // Display
    | 'block'
    | 'inline-block'
    // Layout
    | 'stack'
    | 'flex'
    | 'flex-col'
    | 'flex-row'
    | 'flex-wrap'
    | 'flex-nowrap'
    | 'flex-1'
    // Alignment
    | 'items-start'
    | 'items-center'
    | 'items-end'
    | 'justify-start'
    | 'justify-center'
    | 'justify-end'
    | 'justify-between'
    // Gap
    | 'gap-0'
    | 'gap-s'
    | 'gap-m'
    | 'gap-l'
    // Margin
    | 'm-0'
    | 'mt-0'
    | 'mt-s'
    | 'mt-m'
    | 'mt-l'
    | 'mb-0'
    | 'mb-s'
    | 'mb-m'
    | 'mb-l'
    | 'ml-auto'
    | 'mr-auto'
    | 'mx-auto'
    // Padding
    | 'p-0'
    | 'p-s'
    | 'p-m'
    | 'p-l'
    // Sizing
    | 'w-full'
    | 'w-fit'
    | 'h-full'
    | 'aspect-square'
    | 'rounded-ellipse'
    | 'rounded-pill'
    // Text & Typography
    | 'text-left'
    | 'text-center'
    | 'text-right'
    | 'text-secondary'
    | 'text-muted'
    | 'font-semibold'
    | 'font-bold'
    | 'truncate'
    // Overflow
    | 'overflow-auto'
    | 'overflow-hidden'
    | 'scroll-x'
    | 'scroll-y'
    // Interaction
    | 'cursor-pointer'
    | 'cursor-not-allowed'
    | 'opacity-50'
    // Position
    | 'relative'
    | 'absolute'
    | 'fixed'
    // Offsets
    | 'top-0'
    | 'top-s'
    | 'top-m'
    | 'top-l'
    | 'bottom-0'
    | 'bottom-s'
    | 'bottom-m'
    | 'bottom-l'
    | 'left-0'
    | 'left-s'
    | 'left-m'
    | 'left-l'
    | 'right-0'
    | 'right-s'
    | 'right-m'
    | 'right-l'
    // Centering
    | 'center-x'
    | 'center-y'
    | 'center'
    // Z-index
    | 'z-low'
    | 'z-mid'
    | 'z-high'
    // Shadow
    | 'shadow-none'
    | 'shadow'
    // Component-Specific
    | 'accordion-compact'
    | 'btn-ghost'
    | 'btn-icon'
    | 'icon'
    | 'input-icon'
    | 'nav-compact'
    | 'sidebar-compact'
    | 'table-center'
    | 'table-right'
    | 'table-numbers'
    | 'table-compact'
    | 'table-striped';

/** ClassName value with autocomplete (string & {}) trick prevents union collapse */
type ClassNameValue = UtilityClass | (string & {});

/** ClassName with conditional support (allow false/undefined/null for: isActive && 'active') */
type ClassNameOptions = ClassNameValue | (ClassNameValue | false | undefined | null)[] | undefined;

// Use the same keys for TypeScript and runtime conversion. A number is not
// necessarily a length (e.g. opacity, zIndex, lineHeight or flexGrow).
const spacingProperties = [
    'gap', 'columnGap', 'rowGap', 'gridGap', 'gridColumnGap', 'gridRowGap',
    'padding', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
    'paddingBlock', 'paddingBlockStart', 'paddingBlockEnd', 'paddingInline', 'paddingInlineStart', 'paddingInlineEnd',
] as const;
const marginProperties = [
    'margin', 'marginTop', 'marginRight', 'marginBottom', 'marginLeft',
    'marginBlock', 'marginBlockStart', 'marginBlockEnd', 'marginInline', 'marginInlineStart', 'marginInlineEnd',
] as const;
const spacingKeys = new Set<string>([...spacingProperties, ...marginProperties]);
const signedLengths = [
    ...marginProperties,
    'top', 'right', 'bottom', 'left', 'inset', 'insetBlock', 'insetBlockStart', 'insetBlockEnd',
    'insetInline', 'insetInlineStart', 'insetInlineEnd', 'letterSpacing', 'wordSpacing', 'textIndent', 'outlineOffset',
] as const;
const lengthProperties = [
    ...spacingProperties, ...signedLengths,
    'width', 'height', 'minWidth', 'minHeight', 'maxWidth', 'maxHeight',
    'inlineSize', 'blockSize', 'minInlineSize', 'minBlockSize', 'maxInlineSize', 'maxBlockSize',
    'fontSize', 'flexBasis', 'columnWidth', 'outlineWidth', 'borderSpacing',
    'borderWidth', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth',
    'borderBlockWidth', 'borderBlockStartWidth', 'borderBlockEndWidth',
    'borderInlineWidth', 'borderInlineStartWidth', 'borderInlineEndWidth',
    'borderRadius', 'borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius',
    'borderStartStartRadius', 'borderStartEndRadius', 'borderEndStartRadius', 'borderEndEndRadius',
] as const satisfies readonly (keyof CSSStyleDeclaration)[];
const lengthKeys = new Set<string>(lengthProperties);
const signedKeys = new Set<string>(signedLengths);
type UnitlessProperty =
    | 'opacity' | 'zIndex' | 'lineHeight' | 'fontWeight' | 'order' | 'flex' | 'flexGrow' | 'flexShrink'
    | 'aspectRatio' | 'columnCount' | 'scale' | 'animationIterationCount';

/** CSS strings keep their native syntax. Only known numeric properties accept numbers. */
type StyleObject = Partial<{
    [K in keyof CSSStyleDeclaration as CSSStyleDeclaration[K] extends Function ? never : K]:
        CSSStyleDeclaration[K] | (K extends typeof lengthProperties[number] | UnitlessProperty ? number : never);
}>;

/** Style options as string or object */
type StyleOptions = string | StyleObject | undefined;

/** Generic event handler; el is the element the handler is bound to (radioGroup: the changed radio) */
type EventHandler<T extends HTMLElement = HTMLElement, E extends Event = Event> = (el: T, e: E) => void;

/** Form input element types */
type InputElement = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
type TextInputElement = HTMLInputElement | HTMLTextAreaElement;

/** Normalized attributes (className and style as strings) */
type NormalizedAttrs = { className?: string; style?: string };

const bindingKey = Symbol('binding');
type Binding = (el: HTMLElement) => void;

/** How toggle() opens and closes the menu of a dropdown */
const menus = new WeakMap<HTMLElement, (open?: boolean) => void>();

/**
 * A dropdown or a toast inside takes its clicks itself, the element around does not act on them
 * Checked by the dispatch path: the click may have removed its target already
 */
function isInnerClick(el: HTMLElement, event: Event): boolean {
    const path = event.composedPath();
    return path.slice(0, path.indexOf(el)).some((node) => node instanceof Element && node.matches('.dropdown, #toast'));
}

// Simple Types
// ----------------------------------------

type FlexDirection = 'col' | 'row';
type GridColumns = 2 | 3 | 4 | 5 | 6 | 7 | 8;
type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;
type Layout = 'default' | 'nav' | 'nav-sidebar' | 'sidebar';
type NotificationType = 'danger' | 'default' | 'primary' | 'success' | 'warning';
type SpacingPreset = 'l' | 'm' | 's';
type CssLength = number | `${number}${'px' | 'rem' | 'em' | '%'}`;
type Spacing = SpacingPreset | CssLength;
type ThemeVariant = 'dark' | 'light';
type QueryParams = Record<string, string | number | boolean | null | undefined>;

// Other names of the same set, for imports in apps
type AlertType = NotificationType;
type ButtonType = NotificationType;
type NavItemType = NotificationType;
type ToastType = NotificationType;

function isPreset(value: unknown): value is SpacingPreset {
    return value === 's' || value === 'm' || value === 'l';
}

function pixels(value: number, property: string, signed = false): string {
    if (!Number.isFinite(value) || (!signed && value < 0)) {
        throw new RangeError(`Invalid ${property}: ${value}`);
    }
    return `${value}px`;
}

/** Strict component options, including values supplied by JavaScript or JSON. */
function resolveSpacing(value: Spacing, property: string): string {
    if (isPreset(value)) return `var(--space-${value})`;
    if (typeof value === 'number') return pixels(value, property);
    const match = typeof value === 'string' && /^(\d+|\d*\.\d+)(?:px|rem|em|%)$/.exec(value);
    if (!match || !Number.isFinite(Number(match[1]))) {
        throw new TypeError(`Invalid ${property}. Use a preset, a non-negative number or a length in px, rem, em or %.`);
    }
    return value;
}

/** Later styles win */
function joinStyles(...styles: (string | undefined)[]): string | undefined {
    return styles.filter(Boolean).join('; ') || undefined;
}

function styleValue(key: string, value: unknown): string {
    if (spacingKeys.has(key) && isPreset(value)) return resolveSpacing(value, key);
    if (typeof value === 'number') {
        if (lengthKeys.has(key)) return pixels(value, key, signedKeys.has(key));
        if (!Number.isFinite(value)) throw new RangeError(`Invalid ${key}: ${value}`);
    }
    return String(value);
}

interface ApiResult<T> {
    ok: boolean;
    status: number;
    data: T | undefined;
}

/** API request configuration */
interface ApiConfig {
    method?: string;
    data?: unknown;
    params?: QueryParams;
    signal?: AbortSignal;
    headers?: Record<string, string>;
}

// ========================================
// INTERFACES
// ========================================

// Base Interfaces
// ----------------------------------------

/** Styling options without event handlers */
interface StylingOptions {
    id?: string;
    className?: ClassNameOptions;
    style?: StyleOptions;
    title?: string;
    role?: string;
    hidden?: boolean;
    tabindex?: number;
    [key: `aria-${string}`]: string | number | boolean | undefined;
    [key: `data-${string}`]: string | number | boolean | undefined;
    attrs?: Record<string, string | number | boolean | undefined>;
}

/** Base options for all UI components */
interface BaseOptions<T extends HTMLElement = HTMLElement> extends StylingOptions {
    onclick?: EventHandler<T>;
}

/** Base options for text input elements (input, textarea) */
interface FieldOptions extends StylingOptions, LayoutSpacing {
    label?: string;
    hint?: string;
    disabled?: boolean;
    required?: boolean;
    name?: string;
    autofocus?: boolean;
    autocomplete?: string;
}

interface TextInputBaseOptions extends FieldOptions {
    readonly?: boolean;
    maxlength?: number;
    minlength?: number;
    onchange?: EventHandler<TextInputElement>;
    oninput?: EventHandler<TextInputElement>;
    onfocus?: EventHandler<TextInputElement, FocusEvent>;
    onblur?: EventHandler<TextInputElement, FocusEvent>;
    onkeydown?: EventHandler<TextInputElement, KeyboardEvent>;
}

/** Base options for check input elements (checkbox, radio) */
interface CheckInputBaseOptions extends StylingOptions, LayoutSpacing {
    disabled?: boolean;
    required?: boolean;
    onchange?: EventHandler<HTMLInputElement>;
}

/** Base options for select elements */
interface SelectInputBaseOptions extends FieldOptions {
    onchange?: EventHandler<HTMLSelectElement>;
}

/** Navigation item options */
interface NavItemOptions extends BaseOptions<HTMLAnchorElement> {
    href?: string;
    active?: boolean; // Current page: class active + aria-current="page"
    type?: NotificationType;
}

// Layout Interfaces
// ----------------------------------------

interface LayoutSpacing {
    gap?: Spacing;
    padding?: Spacing;
}

interface LayoutOptions extends BaseOptions, LayoutSpacing {}

/** Card options. A type paints a gradient of its color. */
interface CardOptions extends LayoutOptions {
    type?: NotificationType;
}

interface ModalOptions extends LayoutOptions {
    block?: boolean;
}

/** Navigation item configuration */
interface NavItem extends NavItemOptions {
    text: string;
}

type MenuOptions = LayoutSpacing & Pick<StylingOptions, 'className' | 'style'>;

/** Navigation bar options */
interface NavOptions extends MenuOptions {
    brand?: string;
    items?: NavItem[];
}

/** Sidebar section configuration */
interface SidebarSection extends LayoutSpacing {
    title?: string;
    items: NavItem[];
}

/** Sidebar options */
interface SidebarOptions extends MenuOptions {
    brand?: string;
    sections: SidebarSection[];
}

// Form Interfaces
// ----------------------------------------

/** Checkbox options */
interface CheckboxOptions extends CheckInputBaseOptions {
    name?: string;
    value?: string;
    label: string;
    checked?: boolean;
}

/** Form input options */
interface InputOptions extends TextInputBaseOptions {
    min?: string | number;
    max?: string | number;
    step?: string | number;
    pattern?: string;
    type?: string;
    placeholder?: string;
    value?: string;
}

/** Radio group options */
interface RadioGroupOptions extends CheckInputBaseOptions {
    name: string;
    options: SelectOption[];
    selected?: string;
}

/** Select option configuration */
interface SelectOption {
    value: string;
    text: string;
}

/** Select dropdown options */
interface SelectOptions extends SelectInputBaseOptions {
    options: SelectOption[];
    selected?: string;
}

/** Textarea options */
interface TextareaOptions extends TextInputBaseOptions {
    placeholder?: string;
    value?: string;
    rows?: number;
}

// Button & Action Interfaces
// ----------------------------------------

/** Badge options */
interface BadgeOptions extends BaseOptions {
    type?: NotificationType;
    hollow?: boolean;
}

/** Button options */
interface ButtonOptions extends BaseOptions<HTMLButtonElement> {
    disabled?: boolean;
    autofocus?: boolean;
    type?: NotificationType;
}

/** Style the trigger with button options and space the menu with gap and padding. */
type DropdownOptions = Omit<ButtonOptions, 'onclick'> & LayoutSpacing;

/** Dropdown item configuration */
interface DropdownItem extends BaseOptions<HTMLButtonElement> {
    disabled?: boolean;
    text: string;
}

// Component Interfaces
// ----------------------------------------

/** Accordion item configuration */
interface AccordionItem {
    title: string;
    content: string;
    open?: boolean;
    titleOptions?: StylingOptions;
    contentOptions?: StylingOptions & LayoutSpacing;
}

/** Code block/inline options */
interface CodeOptions extends StylingOptions {
    language?: string;
    block?: boolean;
}

/** Flex container options */
interface FlexOptions extends LayoutOptions {
    direction?: FlexDirection;
}

/** Grid layout options */
interface GridOptions extends LayoutOptions {
    columns?: GridColumns;
}

/** Canvas options */
interface CanvasOptions extends BaseOptions<HTMLCanvasElement> {
    width?: number;
    height?: number;
}

/** Image options */
interface ImageOptions extends BaseOptions<HTMLImageElement> {
    width?: number;
    height?: number;
    alt?: string;
    loading?: 'lazy' | 'eager';
}

/** Link options */
interface LinkOptions extends BaseOptions<HTMLAnchorElement> {
    rel?: string;
    download?: string | boolean;
    href: string;
    target?: string;
}

/** Tab item configuration */
interface TabItem {
    label: string;
    content: string;
}

/** Tab button options */
interface TabButtonOptions extends Pick<StylingOptions, 'className' | 'style'> {
    padding?: Spacing;
}

/** Tab panel options */
type TabPanelOptions = TabButtonOptions & LayoutSpacing;

/** Tabs options */
interface TabsOptions extends LayoutOptions {
    activeIndex?: number;
    tab?: TabButtonOptions;
    panel?: TabPanelOptions;
    onchange?: EventHandler<HTMLDivElement>;
}

/** Table options */
interface TableOptions extends BaseOptions<HTMLTableElement> {
    headers?: string[];
    styles?: (StyleOptions | undefined)[];
}

// Feedback Interfaces
// ----------------------------------------

/** Alert options */
interface AlertOptions extends BaseOptions {
    type?: NotificationType;
}

/** Spinner options */
interface SpinnerOptions extends BaseOptions {
    type?: NotificationType;
}

/** Progress bar options */
interface ProgressOptions extends BaseOptions {
    type?: NotificationType;
    max?: number; // 100 by default
}

/** Toast notification options */
interface ToastOptions {
    type?: NotificationType;
    duration?: number; // Use 0 or Infinity for permanent toast
}

// ========================================
// MAIN CLASS
// ========================================

/**
 * Minimal App Skeleton
 *
 * Base class for building web applications with a consistent UI framework
 * Extend this class and override the start() method to build your app
 */
class ClientApp {
    // ========================================
    // PROPERTIES
    // ========================================

    // DOM Containers
    private appContainer: HTMLElement;
    private mainContainer: HTMLElement;
    private modalContainer: HTMLElement;
    private navContainer: HTMLElement;
    private overlayContainer: HTMLElement;
    private sidebarContainer: HTMLElement;
    private toastContainer: HTMLElement;
    /** Marks the toast container's place while a modal holds it */
    private toastAnchor = document.createComment('toast');
    private modalAbort?: AbortController;
    private modalHidden = false;
    private modalTitle?: string;

    /** Attributes where an empty value differs from none: alt="" marks a decorative image, value="" an empty choice */
    private static readonly emptyValueAttrs = new Set(['alt', 'value']);

    // State
    private bindings = new Map<string, Binding[]>();
    private bindingCounter = 0;
    private elementIdCounter = 0;
    private menuStyles: { nav?: string; sidebar?: string } = {};
    private navInitialized = false;
    private sidebarInitialized = false;

    // ========================================
    // CONSTRUCTOR & LIFECYCLE
    // ========================================

    constructor() {
        this.appContainer = this.get('app')!;
        this.mainContainer = this.get('main')!;
        this.modalContainer = this.get('modal')!;
        this.navContainer = this.get('nav')!;
        this.overlayContainer = this.get('overlay')!;
        this.sidebarContainer = this.get('sidebar')!;
        this.toastContainer = this.get('toast')!;

        // Sticky menus and toasts start below the nav: CSS follows its height, 0 while hidden
        if (this.navContainer) new ResizeObserver(([entry]) => {
            document.documentElement.style.setProperty('--nav-height', entry.borderBoxSize[0].blockSize + 'px');
        }).observe(this.navContainer, { box: 'border-box' });

        // Ensures child classes initialize before start
        queueMicrotask(() => this.init());
    }

    /** Start the app - override this in your app */
    protected start(): void {
        // Override this method in your app
        console.log('Override start() method to begin.');
    }

    /** Override this to handle hash changes in your app */
    protected onHashChange?(hash: string): void;

    /** Initialize the app */
    private init(): void {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.init(), { once: true });
            return;
        }
        this.start();
        const navigate = () => this.onHashChange?.(this.getHash());
        window.addEventListener('hashchange', navigate);
        navigate();
    }

    // ========================================
    // PRIVATE UTILITIES
    // ========================================

    /** A marker belongs to this render, even when ids are reused */
    private prepare(options: StylingOptions & { [bindingKey]?: string }, bind: Binding): void {
        const marker = options[bindingKey] ??= String(++this.bindingCounter);
        // The kit binds on insertion. When the task ends, bind markup assigned directly and drop the unused
        if (!this.bindings.size) setTimeout(() => {
            this.bind(document);
            this.bindings.clear();
        });
        const list = this.bindings.get(marker) ?? [];
        list.push(bind);
        this.bindings.set(marker, list);
    }

    /** Attach handlers at once. Only needed for markup you insert yourself outside the document. */
    bind(root: ParentNode): void {
        for (const el of root.querySelectorAll<HTMLElement>('[data-kit-bind]')) {
            const bindings = this.bindings.get(el.dataset.kitBind!);
            delete el.dataset.kitBind;
            if (!bindings) console.warn('Handlers expired, insert markup right after building it:', el);
            bindings?.forEach((bind) => bind(el));
        }
    }

    private render(el: HTMLElement, html: string, append = false): void {
        html = String(html ?? '');
        const interactive = html.includes('data-kit-bind=');
        if (!append) {
            el.innerHTML = html;
            if (interactive) this.bind(el);
        } else if (interactive) {
            const template = document.createElement('template');
            template.innerHTML = html;
            this.bind(template.content);
            el.append(template.content);
        } else {
            el.insertAdjacentHTML('beforeend', html);
        }
    }

    private applyMenuLayout(el: HTMLElement, name: 'nav' | 'sidebar', options: MenuOptions): void {
        // A style stays until the next one, everything else describes this render
        const own = options.style == null ? this.menuStyles[name] : this.normalizeStyle(options.style);
        const { className, style } = this.normalizeLayout({ ...options, style: own }, name === 'nav' ? 'native' : 'stack');
        this.menuStyles[name] = own; // After the checks, a rejected call leaves no trace
        el.className = [name, className].filter(Boolean).join(' ');
        if (style) el.setAttribute('style', style);
        else el.removeAttribute('style');
    }

    /** Escaping can't disarm a javascript: link. Browsers ignore control characters and line breaks in the scheme. */
    private isScriptUrl(url: string): boolean {
        return /^javascript:/i.test(url.replace(/[\x00-\x20]/g, ''));
    }

    private buildAttrs<T extends object>(options: T & StylingOptions & { [bindingKey]?: string }, mainClass?: string): string {
        const { className, ...rest } = options;
        const values: Record<string, unknown> = rest;
        const classes = [mainClass, className].filter(Boolean).join(' ');
        if (classes) values.class = classes;

        let result = options[bindingKey] ? ` data-kit-bind="${options[bindingKey]}"` : '';
        for (const [key, value] of Object.entries(values)) {
            if (value == null || typeof value === 'function') continue;
            const name = key.toLowerCase();
            if (name === 'data-kit-bind' || !/^(?!on)[a-z_:][a-z0-9_.:-]*$/.test(name)) {
                throw new TypeError('Invalid attribute name');
            }
            if (value === '' && !ClientApp.emptyValueAttrs.has(name)) continue;
            if (typeof value === 'boolean' && name !== 'value' && !/^(aria|data)-/.test(name)) {
                if (value) result += ` ${key}`;
                continue;
            }
            const text = String(value);
            if (name === 'href' && this.isScriptUrl(text)) {
                console.error('Invalid URL:', text);
                continue;
            }
            result += ` ${key}="${this.escape(text)}"`;
        }
        return result;
    }

    /** No type is the same as 'default': the plain look, no extra class */
    private typeClass(name: string, type: NotificationType = 'default'): string {
        return type === 'default' ? name : `${name} ${name}-${type}`;
    }

    private createNavItem(options: NavItem, id: string, mainClass: string): string {
        const { text, active, type, ...baseOptions } = options;
        const item = this.normalizeOptions(baseOptions);
        item.id ||= id;
        this.processEvent(item, 'nav');
        if (!item.href) item.href = '#';
        if (active) item['aria-current'] = 'page';
        const typeClass = this.typeClass(mainClass, type);
        const attrs = this.buildAttrs(item, active ? `${typeClass} active` : typeClass);
        return `<li><a${attrs}>${text}</a></li>`;
    }

    /** Normalize options className and style to string. `attrs` override defaults, options override `attrs` */
    private normalizeOptions<T extends StylingOptions>(options?: T): T & NormalizedAttrs {
        const { attrs, ...own } = options ?? ({} as T);
        const normalizedOptions: StylingOptions = { ...attrs, ...own };

        if (Array.isArray(normalizedOptions.className)) {
            normalizedOptions.className = normalizedOptions.className.filter(Boolean).join(' ') || undefined;
        }
        if (normalizedOptions.style) {
            normalizedOptions.style = this.normalizeStyle(normalizedOptions.style);
        }

        return normalizedOptions as T & NormalizedAttrs;
    }

    /** Consume layout options before building attributes. Explicit styles keep precedence. */
    private normalizeLayout<T extends StylingOptions & LayoutSpacing>(
        options: T,
        layout: 'stack' | 'native' = 'stack'
    ) {
        const { gap, padding, ...attrs } = options;
        const result = this.normalizeOptions(attrs);
        const classes: string[] = [];
        const styles: string[] = [];
        if (gap !== undefined && layout === 'stack') classes.push('stack');
        for (const property of ['gap', 'padding'] as const) {
            const size = property === 'gap' ? gap : padding;
            if (size === undefined) continue;
            if (isPreset(size)) classes.push(`${property === 'gap' ? 'gap' : 'p'}-${size}`);
            else styles.push(`${property}: ${resolveSpacing(size, property)}`);
        }
        if (classes.length) result.className = [...classes, result.className].filter(Boolean).join(' ');
        if (styles.length) result.style = joinStyles(...styles, result.style);
        return result;
    }

    /** Normalize style to string */
    private normalizeStyle(style: StyleOptions): string | undefined {
        if (!style) return undefined;

        if (typeof style === 'string') return style;

        // Convert object to CSS string
        const cssString = Object.entries(style)
            .filter(([_, value]) => value !== undefined && value !== null)
            .map(([key, value]) => {
                // camelCase -> kebab-case
                const cssKey = key.replace(/[A-Z]/g, (match) => `-${match.toLowerCase()}`);
                return `${cssKey}: ${styleValue(key, value)}`;
            })
            .join('; ');

        return cssString || undefined;
    }

    private processEvent(options: StylingOptions, prefix: string, event = 'click'): void {
        const key = 'on' + event;
        const attrs = options as Record<string, unknown>;
        const handler = attrs[key];
        if (typeof handler !== 'function') return;
        options.id ||= this.generateId(prefix);
        this.prepare(options, (el) => {
            const click = event === 'click';
            if (click && el.tagName !== 'BUTTON' && el.tagName !== 'A') el.classList.add('cursor-pointer');
            el.addEventListener(event, (e) => {
                if (click && isInnerClick(el, e)) return;
                if (click && el.tagName === 'A') e.preventDefault();
                handler(el, e);
            });
        });
        delete attrs[key];
    }

    /** Always there for updateText and updateHtml, hidden while empty */
    private menuBrand(name: 'nav' | 'sidebar', brand?: string): string {
        return `<div id="${name}-brand" class="${name}-brand">${brand ?? ''}</div>`;
    }

    private setMenuHtml(container: HTMLElement, html: string): void {
        const focusedId = container.contains(document.activeElement) ? document.activeElement!.id : '';
        this.render(container, html);
        if (focusedId) container.querySelector<HTMLElement>(`#${CSS.escape(focusedId)}`)?.focus({ preventScroll: true });
    }

    /** Update layout based on visible components */
    private updateLayout(): void {
        const nav = this.navContainer?.hidden === false;
        const sidebar = this.sidebarContainer?.hidden === false;
        let layout: Layout = 'default';
        if (nav && sidebar) layout = 'nav-sidebar';
        else if (nav) layout = 'nav';
        else if (sidebar) layout = 'sidebar';
        this.appContainer.dataset.layout = layout;
    }

    // ========================================
    // NAVIGATION
    // ========================================

    /** Get current hash without # */
    getHash(): string {
        return window.location.hash.slice(1);
    }

    /** Get single query parameter value */
    getParam(key: string): string | null {
        return this.getParams().get(key);
    }

    /** Get all query parameters as URLSearchParams object */
    getParams(): URLSearchParams {
        return new URLSearchParams(window.location.search);
    }

    /** Navigate (URL-based) */
    go(url?: string, newTab?: boolean): void {
        if (!url) {
            newTab ? window.open(location.href, '_blank', 'noopener') : location.reload();
            return;
        }

        try {
            const { href } = new URL(url, location.href);
            if (this.isScriptUrl(href)) throw new TypeError('Script URL');

            newTab ? window.open(href, '_blank', 'noopener') : (location.href = href);
        } catch {
            console.error('Invalid URL:', url);
        }
    }

    /** Scroll to element by ID */
    scrollToElement(elementId: string, smooth: boolean = true): boolean {
        const element = this.get(elementId);
        if (!element) {
            return false;
        }
        element.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
        return true;
    }

    // ========================================
    // LAYOUT
    // ========================================

    /** Create or rebuild navigation bar; shown by the first call unless toggleNav() came first */
    nav(options: NavOptions = {}): void {
        const { brand, items = [], ...baseOptions } = options;

        const navItems = items.map((item, i) => this.createNavItem(item, `nav-item-${i}`, 'nav-item')).join('');

        // Apply className and style to nav element
        this.applyMenuLayout(this.navContainer, 'nav', baseOptions);

        // Set inner content (the menu is replaced, so keep its horizontal scroll)
        const scrollLeft = this.navContainer.querySelector('.nav-menu')?.scrollLeft ?? 0;
        const html = `
            ${this.menuBrand('nav', brand)}
            <ul class="nav-menu">${navItems}</ul>
        `;
        this.setMenuHtml(this.navContainer, html);
        this.navContainer.querySelector('.nav-menu')!.scrollLeft = scrollLeft;

        if (!this.navInitialized) this.toggleNav(true);
    }

    /** Create or rebuild sidebar; shown by the first call unless toggleSidebar() came first */
    sidebar(options: SidebarOptions): void {
        const { brand, sections, ...baseOptions } = options;

        const content = sections
            .map((section, i) => {
                const sectionAttrs = this.buildAttrs(
                    this.normalizeLayout({ gap: section.gap, padding: section.padding }), 'sidebar-section'
                );
                const items = section.items
                    .map((item, j) => this.createNavItem(item, `sidebar-${i}-${j}`, 'sidebar-item'))
                    .join('');

                const title = String(section.title ?? '');
                return `
                <div${sectionAttrs}>
                    ${title ? `<div class="sidebar-title">${title}</div>` : ''}
                    <ul class="sidebar-menu">${items}</ul>
                </div>
            `;
            })
            .join('');

        // Apply className and style to sidebar element
        this.applyMenuLayout(this.sidebarContainer, 'sidebar', baseOptions);

        // Set inner content
        this.setMenuHtml(this.sidebarContainer, this.menuBrand('sidebar', brand) + content);

        if (!this.sidebarInitialized) this.toggleSidebar(true);
    }

    /** Toggle navigation bar visibility */
    toggleNav(visible = !!this.navContainer.hidden): void {
        this.navInitialized = true;
        this.navContainer.hidden = !visible;
        this.updateLayout();
    }

    /** Toggle sidebar visibility */
    toggleSidebar(visible = !!this.sidebarContainer.hidden): void {
        this.sidebarInitialized = true;
        this.sidebarContainer.hidden = !visible;
        this.updateLayout();
    }

    /** Toggle sticky menus that stay in view while the page scrolls */
    toggleStickyMenus(sticky?: boolean): void {
        document.documentElement.classList.toggle('sticky-menus', sticky);
    }

    // ========================================
    // CONTENT MANAGEMENT
    // ========================================

    private applyLayout(el: HTMLElement, { gap, padding }: LayoutSpacing): void {
        const spacing = gap === undefined ? '' : resolveSpacing(gap, 'gap');
        const inset = padding === undefined ? '' : resolveSpacing(padding, 'padding');
        el.classList.toggle('stack', gap !== undefined);
        el.style.gap = spacing;
        el.style.padding = inset;
    }

    /** Configure direct children across append()/html() calls. main() restores CSS defaults. */
    main(options: LayoutSpacing = {}): void {
        this.applyLayout(this.mainContainer, options);
    }

    /** Append HTML content */
    append(content: string): void {
        this.render(this.mainContainer, content, true);
    }

    /** Clear main content */
    clear(): void {
        this.mainContainer.innerHTML = '';
    }

    /** Set main HTML content (replaces existing) */
    html(content: string): void {
        this.render(this.mainContainer, content);
    }

    /** Set overlay HTML content (replaces existing) */
    overlay(content: string, options: LayoutSpacing = {}): void {
        this.applyLayout(this.overlayContainer, options);
        this.render(this.overlayContainer, content);
    }

    /** Set page title */
    setTitle(title: string): void {
        document.title = title;
    }

    /** Escape plain text and convert its line breaks to <br> tags */
    br(text: string): string {
        return this.escape(text).replace(/\r?\n/g, '<br>');
    }

    // ========================================
    // BASIC HTML ELEMENTS
    // ========================================

    /** Create a div element */
    div(content: string, options: LayoutOptions = {}): string {
        const normalizedOptions = this.normalizeLayout(options);
        this.processEvent(normalizedOptions, 'div');
        const attrs = this.buildAttrs(normalizedOptions);
        return `<div${attrs}>${content}</div>`;
    }

    /** Create a link element */
    link(text: string, options: LinkOptions): string {
        const normalizedOptions = this.normalizeOptions(options);
        this.processEvent(normalizedOptions, 'link');
        if (normalizedOptions.target === '_blank') normalizedOptions.rel = 'noopener ' + (normalizedOptions.rel || '');
        const attrs = this.buildAttrs(normalizedOptions);
        return `<a${attrs}>${text}</a>`;
    }

    /** Create an ordered list */
    ol(items: string[], options: LayoutOptions = {}): string {
        return this.buildList('ol', items, options);
    }

    /** Create a span element */
    span(content: string, options?: BaseOptions): string {
        const normalizedOptions = this.normalizeOptions(options);
        this.processEvent(normalizedOptions, 'span');
        const attrs = this.buildAttrs(normalizedOptions);
        return `<span${attrs}>${content}</span>`;
    }

    /** Create an unordered list */
    ul(items: string[], options: LayoutOptions = {}): string {
        return this.buildList('ul', items, options);
    }

    private buildList(tag: 'ol' | 'ul', items: string[], options: LayoutOptions): string {
        const normalizedOptions = this.normalizeLayout(options);
        this.processEvent(normalizedOptions, tag);
        const listItems = items.map((item) => `<li>${item}</li>`).join('');
        const attrs = this.buildAttrs(normalizedOptions);
        return `<${tag}${attrs}>${listItems}</${tag}>`;
    }

    // ========================================
    // TYPOGRAPHY
    // ========================================

    /** Create inline or block code */
    code(content: string, options: CodeOptions = {}): string {
        const { language, block = false, ...baseOptions } = options;
        const normalizedOptions = this.normalizeOptions(baseOptions);

        if (block) {
            // Block code with <pre><code>
            const codeClass = language ? `language-${language}` : undefined;
            const codeAttrs = this.buildAttrs({ className: codeClass });
            const preAttrs = this.buildAttrs(normalizedOptions, 'code-block');
            return `<pre${preAttrs}><code${codeAttrs}>${content}</code></pre>`;
        } else {
            // Inline code
            const attrs = this.buildAttrs(normalizedOptions, 'code');
            return `<code${attrs}>${content}</code>`;
        }
    }

    /** Create a heading */
    heading(text: string, level: HeadingLevel = 2, options?: BaseOptions): string {
        const normalizedOptions = this.normalizeOptions(options);
        this.processEvent(normalizedOptions, 'heading');
        const attrs = this.buildAttrs(normalizedOptions);
        if (!Number.isInteger(level) || level < 1 || level > 6) throw new RangeError('Invalid heading level');
        return `<h${level}${attrs}>${text}</h${level}>`;
    }

    /** Create a separator (horizontal rule) */
    separator(size: Spacing = 'm', options?: StylingOptions): string {
        const normalizedOptions = this.normalizeOptions(options);
        normalizedOptions.style = joinStyles(`margin-block: ${resolveSpacing(size, 'separator')}`, normalizedOptions.style);
        const attrs = this.buildAttrs(normalizedOptions);
        return `<hr${attrs}>`;
    }

    /** Create a spacer */
    spacer(size: Spacing = 'm', options?: StylingOptions): string {
        const normalizedOptions = this.normalizeOptions(options);
        normalizedOptions.style = joinStyles(`height: ${resolveSpacing(size, 'spacer')}`, normalizedOptions.style);
        const attrs = this.buildAttrs(normalizedOptions);
        return `<div${attrs}></div>`;
    }

    /** Create a paragraph */
    text(content: string, options?: BaseOptions): string {
        const normalizedOptions = this.normalizeOptions(options);
        this.processEvent(normalizedOptions, 'text');
        const attrs = this.buildAttrs(normalizedOptions);
        return `<p${attrs}>${content}</p>`;
    }

    // ========================================
    // COMPONENTS
    // ========================================

    /** Create an accordion */
    accordion(items: AccordionItem[], options: LayoutOptions = {}): string {
        const normalizedOptions = this.normalizeLayout(options);
        normalizedOptions.id ||= this.generateId('accordion');
        this.processEvent(normalizedOptions, 'accordion');

        const accordionItems = items
            .map((item, index) => {
                const detailsAttrs = this.buildAttrs({
                    id: `${normalizedOptions.id}-item-${index}`,
                    className: 'accordion-item',
                    open: item.open,
                });
                const titleAttrs = this.buildAttrs(this.normalizeOptions(item.titleOptions), 'accordion-title');
                const contentAttrs = this.buildAttrs(this.normalizeLayout(item.contentOptions ?? {}), 'accordion-content');
                return `
                    <details${detailsAttrs}>
                        <summary${titleAttrs}>${item.title}</summary>
                        <div${contentAttrs}>${item.content}</div>
                    </details>
                `;
            })
            .join('');

        const attrs = this.buildAttrs(normalizedOptions, 'accordion');

        return `<div${attrs}>${accordionItems}</div>`;
    }

    /** Create a card container */
    card(content: string, options: CardOptions = {}): string {
        const { type, ...baseOptions } = options;
        const normalizedOptions = this.normalizeLayout(baseOptions);
        this.processEvent(normalizedOptions, 'card');
        const attrs = this.buildAttrs(normalizedOptions, this.typeClass('card', type));
        return `<div${attrs}>${content}</div>`;
    }

    /** Vertical group, with an optional shorthand for the gap. */
    stack(content: string | readonly string[], options: Spacing | LayoutOptions = 'm'): string {
        const settings = typeof options === 'object' && options !== null ? options : { gap: options };
        const { gap = 'm', ...attrs } = settings;
        return this.div(Array.isArray(content) ? content.join('') : String(content ?? ''), { ...attrs, gap });
    }

    /** Create a flex container */
    flex(items: string[], options: FlexOptions = {}): string {
        const { gap = 'm', direction = 'row', ...baseOptions } = options;
        const normalizedOptions = this.normalizeLayout({ ...baseOptions, gap }, 'native');
        this.processEvent(normalizedOptions, 'flex');
        const attrs = this.buildAttrs(normalizedOptions, `flex flex-${direction}`);
        return `<div${attrs}>${items.join('')}</div>`;
    }

    /** Create a grid layout */
    grid(items: string[], options: GridOptions = {}): string {
        const { columns = 3, ...baseOptions } = options;
        const normalizedOptions = this.normalizeLayout(baseOptions, 'native');
        this.processEvent(normalizedOptions, 'grid');
        const attrs = this.buildAttrs(normalizedOptions, `grid grid-${columns}`);
        return `<div${attrs}>${items.join('')}</div>`;
    }

    /** Create a canvas element */
    canvas(options?: CanvasOptions): string {
        const normalizedOptions = this.normalizeOptions(options);
        normalizedOptions.id ||= this.generateId('canvas');
        this.processEvent(normalizedOptions, 'canvas');
        const attrs = this.buildAttrs(normalizedOptions);
        return `<canvas${attrs}></canvas>`;
    }

    /** Create an image element */
    image(src: string, options?: ImageOptions): string {
        const normalizedOptions = this.normalizeOptions({ ...options, src });
        normalizedOptions.alt ??= '';
        normalizedOptions.loading ??= 'lazy';
        if (normalizedOptions.onclick) {
            normalizedOptions.role ??= 'button';
            normalizedOptions.tabindex ??= 0;
            this.prepare(normalizedOptions, (el) => el.addEventListener('keydown', (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    el.click();
                }
            }));
        }
        this.processEvent(normalizedOptions, 'img');
        const attrs = this.buildAttrs(normalizedOptions);
        return `<img${attrs}>`;
    }

    /** Create an icon from an outline on a 24 x 24 field (see icons.ts) or a whole <svg> copied from any set.
     *  Its size and color come from the text around it. */
    icon(content: string, options: BaseOptions = {}): string {
        const normalizedOptions = this.normalizeOptions(options);
        if (normalizedOptions['aria-label'] || normalizedOptions['aria-labelledby']) normalizedOptions.role ??= 'img';
        else normalizedOptions['aria-hidden'] ??= true;
        this.processEvent(normalizedOptions, 'icon');
        const attrs = this.buildAttrs(normalizedOptions, 'icon');
        const svg = String(content).includes('<svg')
            ? content
            : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor">${content}</svg>`;
        return `<span${attrs}>${svg}</span>`;
    }

    /** Create a spinner. Like an icon, it takes its size and color from the text around it. */
    spinner(options: SpinnerOptions = {}): string {
        const { type, ...baseOptions } = options;
        const normalizedOptions = this.normalizeOptions(baseOptions);
        this.processEvent(normalizedOptions, 'spinner');
        const attrs = this.buildAttrs(normalizedOptions, this.typeClass('spinner', type));
        return `<span${attrs}></span>`;
    }

    /** Create a progress bar. Update it with setVal(id, '70'). */
    progress(value: number, options: ProgressOptions = {}): string {
        const { type, ...baseOptions } = options;
        const normalizedOptions = this.normalizeOptions({ ...baseOptions, value });
        normalizedOptions.max ??= 100;
        this.processEvent(normalizedOptions, 'progress');
        const attrs = this.buildAttrs(normalizedOptions, this.typeClass('progress', type));
        return `<progress${attrs}></progress>`;
    }

    /** Create a table */
    table(rows: string[] | string[][], options: TableOptions = {}): string {
        const { headers, styles, id, hidden, ...tableOptions } = options;
        const wrapper = { id: id || this.generateId('table'), hidden };
        const tableId = `${wrapper.id}-table`;
        const normalizedOptions = this.normalizeOptions({ ...tableOptions, id: tableId });
        this.processEvent(normalizedOptions, 'table');

        // Normalize rows to string[][]
        const normalizedRows: string[][] = Array.isArray(rows[0])
            ? (rows as string[][])
            : (rows as string[]).map((item) => [item]);

        // Build colgroup if styles specified
        const colgroup = styles
            ? `<colgroup>${styles.map((style) => `<col${this.buildAttrs(this.normalizeOptions({ style }))}>`).join('')}</colgroup>`
            : '';

        const headerRow = headers ? headers.map((h) => `<th scope="col">${h}</th>`).join('') : '';
        const bodyRows = normalizedRows
            .map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join('')}</tr>`)
            .join('');

        const tableAttrs = this.buildAttrs(normalizedOptions, 'table');

        return `
            <div${this.buildAttrs(wrapper, 'table-wrapper')}>
                <table${tableAttrs}>
                    ${colgroup}
                    ${headers ? `<thead><tr>${headerRow}</tr></thead>` : ''}
                    <tbody${this.buildAttrs({ id: `${tableId}-body` })}>${bodyRows}</tbody>
                </table>
            </div>
        `;
    }

    /** Create tabs with a single keyboard entry point. */
    tabs(items: TabItem[], options: TabsOptions = {}): string {
        const { gap, tab, panel, activeIndex = 0, onchange, ...base } = options;
        const { 'aria-label': label, 'aria-labelledby': labelledby, ...group } = this.normalizeLayout(base);
        const name = { 'aria-label': label ?? 'Tabs', 'aria-labelledby': labelledby };
        const row = this.normalizeLayout({ gap, role: 'tablist', ...name }, 'native');
        const button = this.normalizeLayout({ ...tab }, 'native');
        const area = this.normalizeLayout({ ...panel, padding: panel?.padding ?? 'm' });
        const index = Number.isInteger(activeIndex) ? Math.max(0, Math.min(activeIndex, items.length - 1)) : 0;
        const id = group.id ||= this.generateId('tabs');
        group['data-active-index'] = index;
        this.prepare(group, (el) => this.bindTabs(el, index));
        this.processEvent(group, 'tabs');
        if (onchange) this.prepare(group, (el) => el.addEventListener('change', (event) => {
            if (event.target === el) onchange(el as HTMLDivElement, event);
        }));

        const buttons = items.map((item, i) => {
            const active = i === index;
            const attrs = this.buildAttrs({
                ...button, id: `${id}-tab-${i}`, type: 'button', role: 'tab', tabindex: active ? 0 : -1,
                'aria-controls': `${id}-panel-${i}`, 'aria-selected': active,
            }, active ? 'tab active' : 'tab');
            return `<button${attrs}>${item.label}</button>`;
        });
        const panels = items.map((item, i) => {
            const attrs = this.buildAttrs({
                ...area, id: `${id}-panel-${i}`, role: 'tabpanel', tabindex: 0,
                'aria-labelledby': `${id}-tab-${i}`, hidden: i !== index,
            }, 'tab-panel');
            return `<div${attrs}>${item.content}</div>`;
        });
        return `<div${this.buildAttrs(group)}>
            <div${this.buildAttrs(row, 'tabs')}>${buttons.join('')}</div>${panels.join('')}</div>`;
    }

    private bindTabs(group: HTMLElement, active: number): void {
        const buttons = group.querySelectorAll<HTMLButtonElement>(':scope > .tabs > .tab');
        const panels = group.querySelectorAll<HTMLElement>(':scope > .tab-panel');
        const select = (index: number, selected: boolean) => {
            const tab = buttons[index];
            tab.classList.toggle('active', selected);
            tab.setAttribute('aria-selected', String(selected));
            tab.tabIndex = selected ? 0 : -1;
            panels[index].hidden = !selected;
        };
        buttons.forEach((button, i) => {
            button.addEventListener('click', () => {
                select(active, false);
                select(i, true);
                active = i;
                group.dataset.activeIndex = String(i);
                group.dispatchEvent(new Event('change'));
            });
            button.addEventListener('keydown', (event) => {
                const shown = [...buttons].filter((tab) => !tab.hidden); // toggle() can hide one
                const at = shown.indexOf(button);
                let next: number;
                switch (event.key) {
                    case 'ArrowLeft': next = at - 1; break;
                    case 'ArrowRight': next = at + 1; break;
                    case 'Home': next = 0; break;
                    case 'End': next = -1; break;
                    default: return;
                }
                event.preventDefault();
                const tab = shown.at(next % shown.length)!;
                tab.focus();
                tab.click();
            });
        });
    }

    // ========================================
    // FORMS
    // ========================================

    /** Optional label and hint stay with their control. */
    private field<T extends FieldOptions>(options: T, tag: 'input' | 'textarea' | 'select', content = ''): string {
        const { label: caption, hint: description, gap, padding, ...base } = options;
        const label = String(caption ?? '');
        const hint = String(description ?? '');
        const control: StylingOptions & { type?: string } = this.normalizeOptions(base);
        if (tag === 'input') control.type ??= 'text';
        if (label || hint) control.id ||= this.generateId(tag);
        const id = control.id || '';
        const hintId = `${id}-hint`;
        if (hint) control['aria-describedby'] = [control['aria-describedby'], hintId].filter(Boolean).join(' ');
        for (const event of ['change', 'input', 'focus', 'blur', 'keydown']) {
            this.processEvent(control, tag, event);
        }
        const attrs = this.buildAttrs(control, tag);
        const element = tag === 'input' ? `<input${attrs}>` : `<${tag}${attrs}>${content}</${tag}>`;
        if (!label && !hint && gap === undefined && padding === undefined) return element;
        const title = label ? `<label class="label" for="${this.escape(id)}">${label}</label>` : '';
        const note = hint ? this.text(hint, { className: 'sublabel', id: hintId }) : '';
        return this.stack(title + note + element, { className: 'field', gap: gap === undefined ? 's' : gap, padding });
    }

    /** Create a checkbox */
    checkbox(options: CheckboxOptions): string {
        const { label, checked, onchange, name, value, disabled, required, ...base } = options;
        const container = this.normalizeLayout(base, 'native');
        container.id ||= this.generateId('checkbox');
        const id = `${container.id}-input`;
        const input = { id, type: 'checkbox', name, value, disabled, checked, required, onchange };
        this.processEvent(input, 'checkbox', 'change');
        return `<div${this.buildAttrs(container, 'checkbox')}><input${this.buildAttrs(input)}>
            <label for="${this.escape(id)}">${label}</label></div>`;
    }

    /** Create an input field */
    input(options: InputOptions = {}): string {
        return this.field(options, 'input');
    }

    /** Create a radio button group */
    radioGroup(options: RadioGroupOptions): string {
        const { name, options: items, selected, onchange, disabled, required, ...base } = options;
        const group = this.normalizeLayout(base);
        group.role ??= 'radiogroup';
        if (onchange) {
            group.id ||= this.generateId('radio');
            this.prepare(group, (el) => el.addEventListener('change', (event) => {
                const radio = event.target as HTMLInputElement;
                if (radio.type === 'radio' && radio.name === name) onchange(radio, event); // Not a field inside an option
            }));
        }
        const radios = items.map(({ value, text }) => {
            const id = `${name}-${value}`;
            const input = { id, type: 'radio', name, value, checked: selected === value, disabled, required };
            return `<div class="radio"><input${this.buildAttrs(input)}>
                <label for="${this.escape(id)}">${text}</label></div>`;
        });
        return `<div${this.buildAttrs(group, 'radio-group')}>${radios.join('')}</div>`;
    }

    /** Create a select dropdown */
    select(options: SelectOptions): string {
        const { options: items, selected, ...base } = options;
        const content = items.map(({ value, text }) => {
            const attrs = this.buildAttrs({ value, selected: value === selected });
            return `<option${attrs}>${text}</option>`;
        });
        return this.field(base, 'select', content.join(''));
    }

    /** Create a textarea */
    textarea(options: TextareaOptions = {}): string {
        const { value = '', ...base } = options;
        return this.field(base, 'textarea', this.escape(value));
    }

    // ========================================
    // BUTTONS & ACTIONS
    // ========================================

    /** Create a badge */
    badge(text: string, options: BadgeOptions = {}): string {
        const { type, hollow, ...baseOptions } = options;
        const normalizedOptions = this.normalizeOptions(baseOptions);
        this.processEvent(normalizedOptions, 'badge');
        const typeClass = this.typeClass('badge', type);
        const attrs = this.buildAttrs(normalizedOptions, hollow ? `${typeClass} badge-hollow` : typeClass);
        return `<span${attrs}>${text}</span>`;
    }

    /** Create a button. It submits a form only with `attrs: { type: 'submit' }` */
    button(text: string, options: ButtonOptions = {}): string {
        const { type, ...baseOptions } = options;
        const normalizedOptions = this.normalizeOptions(baseOptions);
        this.processEvent(normalizedOptions, 'btn');
        const attrs = this.buildAttrs(
            { ...normalizedOptions, type: options.attrs?.type || 'button' }, this.typeClass('btn', type)
        );
        return `<button${attrs}>${text}</button>`;
    }

    /** Native popovers stay above clipping containers. */
    dropdown(text: string, items: DropdownItem[], options: DropdownOptions = {}): string {
        const { gap, padding, hidden, ...base } = options;
        const id = base.id || this.generateId('dropdown');
        const menuId = `${id}-menu`;
        const menu = this.normalizeLayout({ id: menuId, gap, padding });
        const container = { id, hidden };
        this.prepare(container, (el) => this.bindDropdown(el));
        const label = String(text ?? '');
        const button = this.button(label ? `${label}<span>▼</span>` : '▼', {
            ...base, id: `${id}-btn`, 'aria-controls': menuId, 'aria-expanded': false,
        });
        const actions = items.map(({ text, ...item }, i) => {
            const action = this.normalizeOptions(item);
            action.id ||= `${menuId}-item-${i}`;
            this.processEvent(action, 'action');
            return `<button${this.buildAttrs({ ...action, type: 'button' }, 'dropdown-item')}>${text}</button>`;
        });
        // Spans, because a paragraph ends at the first div. No whitespace, it would show in a text
        return `<span${this.buildAttrs(container, 'dropdown')}>${button}<span${this.buildAttrs(menu, 'dropdown-menu')} popover>${actions.join('')}</span></span>`;
    }

    private bindDropdown(el: HTMLElement): void {
        const trigger = el.querySelector('button')!;
        const menu = el.querySelector<HTMLElement>('.dropdown-menu')!;
        const actions = () => [...menu.querySelectorAll<HTMLButtonElement>('button:enabled')].filter((button) => {
            const style = getComputedStyle(button);
            return style.display !== 'none' && style.visibility === 'visible';
        });
        const position = (event?: Event) => {
            if (event?.target === menu) return;
            const rect = trigger.getBoundingClientRect();
            const top = rect.bottom + 8;
            const below = innerHeight - top - 8;
            const above = rect.top - 16;
            menu.style.setProperty('--dropdown-space', Math.max(0, above, below) + 'px');
            const left = Math.min(rect.left, document.documentElement.clientWidth - menu.offsetWidth - 8);
            const height = menu.offsetHeight;
            menu.style.left = Math.max(8, left) + 'px';
            menu.style.top = (height <= below ? top : Math.max(8, rect.top - height - 8)) + 'px';
        };
        const close = () => {
            if (menu.isConnected && menu.matches(':popover-open')) menu.hidePopover();
            if (trigger.isConnected) trigger.focus({ preventScroll: true });
        };
        const sync = (open = menu.matches(':popover-open')) => {
            if (open === (trigger.getAttribute('aria-expanded') === 'true')) return;
            trigger.setAttribute('aria-expanded', String(open));
            if (open) {
                content.observe(document.body, { childList: true, subtree: true, attributeFilter: ['hidden', 'open'] }); // toggle(), accordion
                window.addEventListener('resize', position);
                window.addEventListener('scroll', position, true);
                position();
                menu.scrollTop = 0;
            } else {
                content.disconnect();
                window.removeEventListener('resize', position);
                window.removeEventListener('scroll', position, true);
            }
        };
        // The menu follows its button when content around changes. Removing a popover from the DOM does not fire beforetoggle.
        const content = new MutationObserver(() => { if (menu.isConnected) position(); else sync(); });
        menu.addEventListener('beforetoggle', (event) => {
            if ((event as ToggleEvent).newState === 'closed') sync(false);
        });
        // showPopover() or a popovertarget button elsewhere: toggle arrives a task later and keeps focus where it is
        menu.addEventListener('toggle', () => sync());
        const show = (open?: boolean) => {
            menu.togglePopover(open);
            sync(); // beforetoggle can cancel opening
        };
        menus.set(menu, show);
        // Let the browser recognize a click on the trigger during light dismissal.
        trigger.popoverTargetElement = menu;
        trigger.addEventListener('click', (event) => {
            event.preventDefault();
            if (menu.matches(':popover-open')) return close();
            show(true);
            if (menu.matches(':popover-open')) actions()[0]?.focus();
        });
        menu.addEventListener('click', (event) => {
            if ((event.target as Element).closest('button:enabled')) close();
        }, true);
        menu.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                close();
            } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                const items = actions();
                if (!items.length) return;
                event.preventDefault();
                const i = items.indexOf(event.target as HTMLButtonElement);
                items[(i + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
            }
        });
    }

    // ========================================
    // FEEDBACK & NOTIFICATIONS
    // ========================================

    /** Create an alert message */
    alert(content: string, options: AlertOptions = {}): string {
        const { type, ...baseOptions } = options;
        const normalizedOptions = this.normalizeOptions(baseOptions);
        this.processEvent(normalizedOptions, 'alert');
        const attrs = this.buildAttrs(normalizedOptions, this.typeClass('alert', type));
        return `<div${attrs}>${content}</div>`;
    }

    /** Close modal dialog */
    closeModal(): void {
        this.modalAbort?.abort();
        this.modalAbort = undefined;
        this.modalTitle = undefined;
        this.hideDialog();
        if (this.modalAbort) return; // Restoring focus opened a new dialog.
        this.modalContainer.replaceChildren();
        this.modalContainer.hidden = true;
    }

    private showDialog(dialog: HTMLDialogElement): void {
        const controller = this.modalAbort;
        this.labelModal(dialog);
        dialog.showModal();
        if (this.modalAbort !== controller) return; // A focus handler closed or replaced it.
        if (!dialog.open || !dialog.isConnected) return this.closeModal();
        if (!this.toastContainer) return;
        this.toastContainer.before(this.toastAnchor);
        this.attachToasts(dialog);
    }

    /** Toasts return to the page first */
    private hideDialog(): void {
        if (this.toastAnchor.isConnected) {
            this.toastContainer.removeAttribute('popover');
            this.toastAnchor.replaceWith(this.toastContainer);
        }
        this.modalContainer.querySelector('dialog')?.close();
    }

    /** A dialog hidden itself or with its container keeps its content, but must not block the page */
    private syncModal(): void {
        const dialog = this.modalAbort && this.modalContainer.querySelector('dialog');
        if (!dialog) return;
        const hidden = !!dialog.closest('[hidden]');
        if (hidden === this.modalHidden) return;
        this.modalHidden = hidden;
        if (hidden) this.hideDialog();
        else this.showDialog(dialog);
    }

    /** Keep notifications interactive and viewport-relative even inside a transformed dialog. */
    private attachToasts(dialog: HTMLDialogElement): void {
        dialog.append(this.toastContainer);
        this.toastContainer.popover = 'manual';
        this.toastContainer.showPopover();
    }

    /** Follow the first heading across content updates, preserving explicit labels. */
    private labelModal(dialog: HTMLDialogElement): void {
        const label = dialog.getAttribute('aria-labelledby');
        if (dialog.hasAttribute('aria-label') || (label !== null && label !== this.modalTitle)) return;
        const heading = dialog.querySelector(':is(h1, h2, h3, h4, h5, h6):not(#toast *)');
        if (heading) heading.id ||= this.generateId('modal-title');
        this.modalTitle = heading?.id;
        if (label === this.modalTitle) return;
        if (heading) dialog.setAttribute('aria-labelledby', heading.id);
        else dialog.removeAttribute('aria-labelledby');
    }

    /** Show modal dialog. Escape or a click outside closes it unless `block` */
    modal(content: string, options: ModalOptions = {}): void {
        if (typeof options !== 'object' || !options) throw new TypeError('Use modal(content, { block: true })');
        const { block, onclick, ...attrs } = options;
        const modal = this.normalizeLayout(attrs);
        if (onclick) modal.id ||= this.generateId('modal');
        const html = `<dialog${this.buildAttrs(modal, onclick ? 'modal cursor-pointer' : 'modal')}>${content}</dialog>`;
        if (this.modalAbort) this.closeModal();
        if (this.modalAbort) return;
        const controller = new AbortController();
        this.modalAbort = controller;
        this.render(this.modalContainer, html);
        const dialog = this.modalContainer.querySelector('dialog')!;
        dialog.removeAttribute('open'); // Only showModal() can open it in the top layer.
        if (block) {
            dialog.setAttribute('closedby', 'none');
            dialog.addEventListener('cancel', (event) => event.preventDefault());
            // Chrome lets a page cancel Escape only after recent user activation: stop the key itself.
            // An open dropdown inside still closes on Escape.
            document.addEventListener('keydown', (event) => {
                if (event.key !== 'Escape' || event.isComposing || !dialog.open) return;
                if (dialog.querySelector(':popover-open:not([popover="manual"])')) return;
                event.preventDefault();
            }, { capture: true, signal: controller.signal });
        }
        const outside = (e: MouseEvent) => {
            if (e.target !== dialog) return false;
            const rect = dialog.getBoundingClientRect();
            return e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom;
        };
        let fromBackdrop = false;
        // Capture: a child stopping propagation must not leave the flag from an earlier gesture
        dialog.addEventListener('pointerdown', (event) => { fromBackdrop = outside(event); }, true);
        dialog.addEventListener('click', (event) => {
            // A pointer gesture that starts or ends on the backdrop lands on the dialog itself: not a content click.
            // It dismisses only if it does both. dialog.click() and keyboard clicks have detail 0.
            if (event.detail > 0) {
                const toBackdrop = outside(event);
                if (fromBackdrop && toBackdrop && !block) dialog.close();
                if (fromBackdrop || toBackdrop) return;
            }
            if (onclick && !isInnerClick(dialog, event)) onclick(dialog, event);
        });
        dialog.addEventListener('close', () => {
            if (dialog.open || this.modalHidden) return;
            if (dialog.parentElement === this.modalContainer) this.closeModal();
        });
        this.modalContainer.hidden = false;
        this.modalHidden = true; // Until it opens
        this.syncModal();
    }

    /** Show toast notification */
    toast(content: string, options: ToastOptions = {}): void {
        const { type, duration = 5000 } = options;
        const toast = document.createElement('div');
        toast.className = this.typeClass('toast', type);
        const close = document.createElement('button');
        close.type = 'button';
        close.className = 'toast-close';
        close.setAttribute('aria-label', 'Dismiss');
        close.innerHTML = this.icon('<path d="M6 6l12 12M18 6L6 18"/>');
        this.render(toast, content);
        toast.append(close);
        this.toastContainer.append(toast);
        let timer: number | undefined;
        const dismiss = () => {
            clearTimeout(timer);
            if (document.activeElement === close) this.toastContainer.closest('dialog')?.focus({ preventScroll: true });
            toast.remove();
        };
        close.addEventListener('click', dismiss);
        // A modal takes the toasts and returns them, a move would play the animation again
        toast.addEventListener('animationend', () => { toast.style.animation = 'none'; });
        // It stays under the mouse. A tap leaves :hover behind, so touch screens do not count
        const expire = () => {
            if (matchMedia('(hover: hover)').matches && toast.matches(':hover')) timer = window.setTimeout(expire, 500);
            else dismiss();
        };
        if (duration > 0 && Number.isFinite(duration)) timer = window.setTimeout(expire, duration);
    }

    // ========================================
    // DOM UTILITIES
    // ========================================

    /** Generate unique element ID */
    generateId(prefix: string = 'id'): string {
        return `${prefix}-${++this.elementIdCounter}`;
    }

    /** Escape text for safe insertion into HTML (content and attribute values) */
    escape(value: string): string {
        // Untyped data (JSON, any) may pass numbers or null
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    /** Get element by ID */
    get(id: string): HTMLElement | null {
        return document.getElementById(id);
    }

    /** Add event listener to element */
    on(id: string, event: string, handler: (e: Event) => void): void {
        this.get(id)?.addEventListener(event, handler);
    }

    /** Set input element value */
    setVal(id: string, value: string): void {
        const element = this.get(id) as HTMLInputElement;
        if (element) element.value = value;
    }

    /** Toggle element visibility */
    toggle(id: string, visible?: boolean): void {
        const element = this.get(id);
        if (!element) return;
        if (element === this.navContainer) return this.toggleNav(visible);
        if (element === this.sidebarContainer) return this.toggleSidebar(visible);
        const show = menus.get(element);
        if (show) show(visible);
        else element.hidden = visible !== undefined ? !visible : !element.hidden;
        this.syncModal();
    }

    private updateContent(id: string, write: (el: HTMLElement) => void): boolean {
        const el = this.get(id);
        if (!el) return false;
        if (el === this.modalContainer) {
            this.closeModal();
            if (this.modalAbort) return false;
        }
        write(el);
        const dialog = this.modalAbort && el.closest('dialog');
        if (dialog?.open && dialog.parentElement === this.modalContainer) {
            this.labelModal(dialog);
            if (el === dialog && this.toastAnchor.isConnected) this.attachToasts(dialog);
            if (document.activeElement === document.body) dialog.focus({ preventScroll: true });
        }
        return true;
    }

    /** Update HTML content of an element */
    updateHtml(id: string, html: string): boolean {
        return this.updateContent(id, (el) => this.render(el, html));
    }

    /** Update text content of an element */
    updateText(id: string, text: string): boolean {
        return this.updateContent(id, (el) => { el.textContent = text; });
    }

    /** Get input element value */
    val(id: string): string {
        const element = this.get(id) as HTMLInputElement;
        return String(element?.value ?? ''); // A progress bar has a number
    }

    // ========================================
    // THEME
    // ========================================

    /** Get current theme */
    getTheme(): ThemeVariant {
        return (document.documentElement.getAttribute('data-theme') as ThemeVariant) || 'light';
    }

    /** Toggle between dark and light theme */
    toggleTheme(theme?: ThemeVariant): ThemeVariant {
        const newTheme = theme ?? (this.getTheme() === 'dark' ? 'light' : 'dark');
        document.documentElement.setAttribute('data-theme', newTheme);
        try { localStorage.setItem('theme', newTheme); } catch { /* Storage is optional. */ }
        return newTheme;
    }

    // ========================================
    // SSE (Server-Sent Events)
    // ========================================

    /** Connect to SSE endpoint
     * @example
     * const es = this.sse('/api/events');
     * es.addEventListener('message', (e) => console.log(e.data));
     * es.addEventListener('error', () => es.close());
     */
    sse(endpoint: string, initDict?: EventSourceInit): EventSource {
        const eventSource = new EventSource(endpoint, initDict);
        return eventSource;
    }

    // ========================================
    // REST API
    // ========================================

    /** Parsed body plus HTTP status. Network, abort and JSON errors propagate. */
    async apiResult<T = unknown>(url: string, config: ApiConfig = {}): Promise<ApiResult<T>> {
        const { method = 'GET', data, params, signal, headers } = config;
        if (params) {
            const query = new URLSearchParams();
            for (const [key, value] of Object.entries(params)) {
                if (value != null && !Number.isNaN(value)) query.append(key, String(value));
            }
            if (query.size) {
                const hash = url.indexOf('#');
                const path = hash < 0 ? url : url.slice(0, hash);
                const fragment = hash < 0 ? '' : url.slice(hash);
                url = path + (path.includes('?') ? '&' : '?') + query + fragment;
            }
        }
        const requestHeaders = new Headers(headers);
        const options: RequestInit = { method, headers: requestHeaders, signal };
        if (data !== undefined && !['GET', 'HEAD'].includes(method.toUpperCase())) {
            options.body = JSON.stringify(data);
            if (!requestHeaders.has('Content-Type')) requestHeaders.set('Content-Type', 'application/json');
        }
        const response = await fetch(url, options);
        const { ok, status } = response;
        if (method.toUpperCase() === 'HEAD' || [204, 205, 304].includes(status)) return { ok, status, data: undefined };
        const type = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
        const text = await response.text();
        const json = type === 'application/json' || type?.endsWith('+json');
        const body = json ? (text.length ? JSON.parse(text) : undefined) : text;
        return { ok, status, data: body };
    }

    /** Make API request, returns the parsed body */
    async api<T = unknown>(url: string, config?: ApiConfig): Promise<T | undefined> {
        return (await this.apiResult<T>(url, config)).data;
    }

    /** DELETE request */
    async apiDelete<T = unknown>(url: string, config?: Omit<ApiConfig, 'method'>): Promise<T | undefined> {
        return this.api<T>(url, { ...config, method: 'DELETE' });
    }

    /** GET request */
    async apiGet<T = unknown>(url: string, config?: Omit<ApiConfig, 'method'>): Promise<T | undefined> {
        return this.api<T>(url, { ...config, method: 'GET' });
    }

    /** POST request */
    async apiPost<T = unknown>(url: string, config?: Omit<ApiConfig, 'method'>): Promise<T | undefined> {
        return this.api<T>(url, { ...config, method: 'POST' });
    }

    /** PUT request */
    async apiPut<T = unknown>(url: string, config?: Omit<ApiConfig, 'method'>): Promise<T | undefined> {
        return this.api<T>(url, { ...config, method: 'PUT' });
    }

    /** OPTIONS request */
    async apiOptions<T = unknown>(url: string, config?: Omit<ApiConfig, 'method'>): Promise<T | undefined> {
        return this.api<T>(url, { ...config, method: 'OPTIONS' });
    }
}

// ========================================
// EXPORTS
// ========================================

export { ClientApp };

// Export Types
export type {
    AlertType,
    ButtonType,
    ClassNameOptions,
    ClassNameValue,
    CssLength,
    EventHandler,
    FlexDirection,
    GridColumns,
    HeadingLevel,
    InputElement,
    Layout,
    NavItemType,
    NormalizedAttrs,
    NotificationType,
    QueryParams,
    Spacing,
    SpacingPreset,
    StyleOptions,
    TextInputElement,
    ThemeVariant,
    ToastType,
    UtilityClass,
};

// Export Interfaces
export type {
    AccordionItem,
    AlertOptions,
    BadgeOptions,
    BaseOptions,
    StylingOptions,
    ButtonOptions,
    CanvasOptions,
    CardOptions,
    CheckboxOptions,
    CodeOptions,
    DropdownItem,
    DropdownOptions,
    FlexOptions,
    GridOptions,
    LayoutOptions,
    LayoutSpacing,
    ModalOptions,
    ImageOptions,
    CheckInputBaseOptions,
    TextInputBaseOptions,
    SelectInputBaseOptions,
    InputOptions,
    LinkOptions,
    NavItem,
    NavItemOptions,
    NavOptions,
    ProgressOptions,
    RadioGroupOptions,
    SelectOption,
    SelectOptions,
    SidebarOptions,
    SidebarSection,
    SpinnerOptions,
    TabItem,
    TabsOptions,
    TableOptions,
    TextareaOptions,
    ToastOptions,
    ApiConfig,
    ApiResult,
};
