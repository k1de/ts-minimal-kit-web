// icons.ts - Optional outlines for icon()

/**
 * Opt-in: the core doesn't import them
 *
 * Usage:
 *   import { icons } from './static/icons.js';
 *   this.button(this.icon(icons.plus) + 'Create');
 *
 * Any other icon, keep yours in a file of your own:
 *   export const logo = '<path d="M4 4h16v16H4z"/>';                  // An outline on a 24 x 24 field
 *   export const heart = '<svg viewBox="0 0 16 16" ...>...</svg>';    // A whole SVG copied from any set
 *   this.icon(heart);
 */

const iconGroups = {
    actions: {
        check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
        close: '<path d="M6 6l12 12M18 6L6 18"/>',
        copy: '<path d="M9 9h11v11H9zM15 9V4H4v11h5"/>',
        download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
        edit: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
        external: '<path d="M10 5H5v14h14v-5M14 4h6v6M20 4l-9 9"/>',
        filter: '<path d="M4 5h16l-6 7.5V19l-4-2v-4.5z"/>',
        link: '<path d="M10 14l4-4M8.5 11L6 13.5a3.9 3.9 0 0 0 5.5 5.5l2.5-2.5M15.5 13l2.5-2.5A3.9 3.9 0 0 0 12.5 5L10 7.5"/>',
        login: '<path d="M14 4h5v16h-5M4 12h11M11 8l4 4-4 4"/>',
        logout: '<path d="M10 4H5v16h5M9 12h11M16 8l4 4-4 4"/>',
        menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
        minus: '<path d="M5 12h14"/>',
        more: '<path d="M5 12a0.5 0.5 0 1 0 1 0 0.5 0.5 0 1 0-1 0M11.5 12a0.5 0.5 0 1 0 1 0 0.5 0.5 0 1 0-1 0M18 12a0.5 0.5 0 1 0 1 0 0.5 0.5 0 1 0-1 0"/>',
        plus: '<path d="M12 5v14M5 12h14"/>',
        power: '<path d="M12 4v8M7.5 7a7 7 0 1 0 9 0"/>',
        redo: '<path d="M16 5l4 4-4 4M20 9H9.5a5 5 0 0 0 0 10H15"/>',
        refresh: '<path d="M19.5 9A8 8 0 0 0 5 8L4 9M4 4v5h5M4.5 15A8 8 0 0 0 19 16l1-1M20 20v-5h-5"/>',
        save: '<path d="M4 4h12l4 4v12H4zM8 4v5h7V4M7.5 20v-6h9v6"/>',
        search: '<path d="M4 11a7 7 0 1 0 14 0 7 7 0 1 0-14 0M20 20l-4-4"/>',
        send: '<path d="M20.5 3.5L10 14M20.5 3.5l-6 17L10 14l-6.5-4.5z"/>',
        share: '<path d="M15.5 5.5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M3.5 12a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M15.5 18.5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M8.2 10.8l7.6-4.1M8.2 13.2l7.6 4.1"/>',
        trash: '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5"/>',
        undo: '<path d="M8 5L4 9l4 4M4 9h10.5a5 5 0 0 1 0 10H9"/>',
        upload: '<path d="M12 15V4M7 9l5-5 5 5M5 20h14"/>',
    },
    arrows: {
        down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
        left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
        right: '<path d="M5 12h14M13 6l6 6-6 6"/>',
        up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    },
    media: {
        camera: '<path d="M4 7.5h4L9.5 5h5L16 7.5h4V19H4zM8.8 13a3.2 3.2 0 1 0 6.4 0 3.2 3.2 0 1 0-6.4 0"/>',
        image: '<path d="M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 4M15.5 9h.01"/>',
        pause: '<path d="M8 5v14M16 5v14"/>',
        play: '<path d="M7 4.5l12 7.5-12 7.5z"/>',
        stop: '<path d="M6 6h12v12H6z"/>',
    },
    status: {
        activity: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
        bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>',
        clock: '<path d="M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M12 7.5V12l3 2"/>',
        help: '<path d="M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M9.7 9.9a2.3 2.3 0 1 1 3.4 2c-.8.5-1.1.9-1.1 1.7M12 16.3h.01"/>',
        info: '<path d="M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M12 11v5M12 8h.01"/>',
        loader: '<path d="M12 4a8 8 0 1 0 8 8"/>',
        warning: '<path d="M12 4L2.5 20h19zM12 10v4M12 17h.01"/>',
    },
    objects: {
        bookmark: '<path d="M6 4h12v16l-6-4.5L6 20z"/>',
        box: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/>',
        calendar: '<path d="M4 6h16v14H4zM4 10.5h16M8 3.5V8M16 3.5V8"/>',
        cart: '<path d="M3 4h2.5L8 15.5h10L20 7.5H6.3M8.1 19.5a0.9 0.9 0 1 0 1.8 0 0.9 0.9 0 1 0-1.8 0M16.1 19.5a0.9 0.9 0 1 0 1.8 0 0.9 0.9 0 1 0-1.8 0"/>',
        cloud: '<path d="M7.5 18.5a4.2 4.2 0 0 1-.6-8.4 5.5 5.5 0 0 1 10.7 1 3.7 3.7 0 0 1-.6 7.4z"/>',
        eye: '<path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6zM9.5 12a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0"/>',
        file: '<path d="M6 3h8l4 4v14H6zM14 3v4h4"/>',
        folder: '<path d="M4 6h5.5L12 8.5h8V19H4z"/>',
        globe: '<path d="M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M4 12h16M12 4c2.4 2.4 3.6 5 3.6 8s-1.2 5.6-3.6 8c-2.4-2.4-3.6-5-3.6-8S9.6 6.4 12 4z"/>',
        home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
        key: '<path d="M4 16a4 4 0 1 0 8 0 4 4 0 1 0-8 0M11 13l9-9M16.5 7.5l3 3"/>',
        lock: '<path d="M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3"/>',
        mail: '<path d="M4 6h16v12H4zM4 7l8 6 8-6"/>',
        moon: '<path d="M20 14A8 8 0 1 1 10 4a6.5 6.5 0 0 0 10 10z"/>',
        palette: '<path d="M12 3.5a8.5 8.5 0 0 0 0 17c1.3 0 2-.9 2-2 0-1.2-.9-1.6-.9-2.7 0-1 .8-1.7 1.9-1.7h2.2c1.9 0 3.3-1.4 3.3-3.3C20.5 6.7 16.7 3.5 12 3.5zM6.8 12.5a.8.8 0 1 0 1.6 0 .8.8 0 1 0-1.6 0M8.7 8.3a.8.8 0 1 0 1.6 0 .8.8 0 1 0-1.6 0M13.7 7.8a.8.8 0 1 0 1.6 0 .8.8 0 1 0-1.6 0"/>',
        pin: '<path d="M12 21c-4-4.4-6.5-7.6-6.5-11a6.5 6.5 0 0 1 13 0c0 3.4-2.5 6.6-6.5 11zM9.7 10a2.3 2.3 0 1 0 4.6 0 2.3 2.3 0 1 0-4.6 0"/>',
        shield: '<path d="M12 3l7.5 3v5.5c0 4.6-3 7.8-7.5 9.5-4.5-1.7-7.5-4.9-7.5-9.5V6z"/>',
        sun: '<path d="M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
        tag: '<path d="M4 5v7l8 8 8-8-8-8H5a1 1 0 0 0-1 1zM8.5 8.5h.01"/>',
        user: '<path d="M8 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0M4 20a8 6 0 0 1 16 0"/>',
        users: '<path d="M6 8a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0M3 19a6.5 5.5 0 0 1 13 0M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14a6 5.5 0 0 1 3 5"/>',
    },
    tech: {
        chart: '<path d="M5 20v-7M12 20V4M19 20V9"/>',
        code: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 6l-3 12"/>',
        cursor: '<path d="M5 4l6 16 2.5-6.5L20 11z"/>',
        database: '<path d="M5 6c0-1.7 3.1-3 7-3s7 1.3 7 3-3.1 3-7 3-7-1.3-7-3zM5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>',
        monitor: '<path d="M4 5h16v11H4zM12 16v4M8.5 20h7"/>',
        phone: '<path d="M7 3h10v18H7zM11 18h2"/>',
        server: '<path d="M4 5h16v6H4zM4 13h16v6H4zM8 8h.01M8 16h.01"/>',
        settings: '<path d="M10.2 5.6L10.5 3.1L13.5 3.1L13.8 5.6L15.3 6.3L17.2 4.7L19.3 6.8L17.7 8.7L18.4 10.2L20.9 10.5L20.9 13.5L18.4 13.8L17.7 15.3L19.3 17.2L17.2 19.3L15.3 17.7L13.8 18.4L13.5 20.9L10.5 20.9L10.2 18.4L8.7 17.7L6.8 19.3L4.7 17.2L6.3 15.3L5.6 13.8L3.1 13.5L3.1 10.5L5.6 10.2L6.3 8.7L4.7 6.8L6.8 4.7L8.7 6.3zM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0"/>',
        sliders: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9M13 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0M5 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0"/>',
        terminal: '<path d="M4 5h16v14H4zM7.5 9l3 3-3 3M13 15h3.5"/>',
    },
    layout: {
        card: '<path d="M4 6h16v12H4zM8 10h8M8 14h5"/>',
        columns: '<path d="M4 5h3.5v14H4zM10.3 5h3.5v14h-3.5zM16.5 5H20v14h-3.5z"/>',
        grid: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>',
        layout: '<path d="M4 5h16v14H4zM4 10h16M10 10v9"/>',
        rows: '<path d="M4 5h16v6H4zM4 15h16M4 19h16"/>',
        table: '<path d="M4 5h16v14H4zM4 10h16M4 14.5h16M10 10v9"/>',
        tabs: '<path d="M4 9V5h7v4M4 9h16v10H4z"/>',
        type: '<path d="M5 8V5h14v3M12 5v14M9 19h6"/>',
        window: '<path d="M4 5h16v14H4zM4 9h16"/>',
    },
    fun: {
        alien: '<path d="M12 21c-4-2.8-7.5-6.4-7.5-11a7.5 7 0 0 1 15 0c0 4.6-3.5 8.2-7.5 11zM7.5 9.4a0.8 1.9 -35 1 0 2.2 3.1 0.8 1.9 -35 1 0 -2.2 -3.1M16.5 9.4a0.8 1.9 35 1 0 -2.2 3.1 0.8 1.9 35 1 0 2.2 -3.1M11.3 17h1.4"/>',
        bolt: '<path d="M13.5 3L5 13.5h6L10 21l8.5-10.5h-6z"/>',
        bomb: '<path d="M4 14.5a6.5 6.5 0 1 0 13 0 6.5 6.5 0 1 0-13 0M15.2 9.9L17 8c1-1.2 2.4-1 3.2.2M19 4V3M21.3 5l.7-.7M7 14.5A3.5 3.5 0 0 1 10.5 11"/>',
        cat: '<path d="M5 4l4 3.2a9 9 0 0 1 6 0L19 4v9a7 7 0 0 1-14 0zM9 12h.01M15 12h.01M10.5 15.3L12 16.5l1.5-1.2M2.5 14h3M18.5 14h3"/>',
        coffee: '<path d="M5 9h11v7a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 11h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3v3M12.5 3v3"/>',
        crown: '<path d="M5 18.5h14l1.5-11L16 11l-4-6.5L8 11 3.5 7.5z"/>',
        fire: '<path d="M12 21a6.5 6.5 0 0 0 6.5-6.5c0-4.5-3-8-6.5-11.5.3 3.3-.8 5.2-2.3 7C9.3 9 9 8.2 8.3 7.5 7.5 9.8 5.5 11.5 5.5 14.5A6.5 6.5 0 0 0 12 21z"/>',
        gamepad: '<path d="M7.5 7h9a4.5 4.5 0 0 1 4.4 3.8l.7 4.4a2.4 2.4 0 0 1-4.4 1.6L16 15H8l-1.2 1.8a2.4 2.4 0 0 1-4.4-1.6l.7-4.4A4.5 4.5 0 0 1 7.5 7zM8.5 9.5v3M7 11h3M14.5 11h.01M17 11h.01"/>',
        ghost: '<path d="M5 20v-9a7 7 0 0 1 14 0v9l-2.3-2-2.4 2-2.3-2-2.3 2-2.4-2zM9.5 10v1M14.5 10v1"/>',
        gift: '<path d="M4 8h16v4H4zM5.5 12v8h13v-8M12 8v12M12 8C8.5 8 7 6.8 7 5.3 7 3 11 2.8 12 8zM12 8c3.5 0 5-1.2 5-2.7C17 3 13 2.8 12 8z"/>',
        heart: '<path d="M12 20l-7.5-7.4A4.7 4.7 0 0 1 12 6.7a4.7 4.7 0 0 1 7.5 5.9z"/>',
        rat: '<path d="M2 17c.8-2.8 2.8-4.9 5.5-5.6M11.2 9.9c3.9-.7 6.8 1.8 6.8 5.6V18H3a1 1 0 0 1-1-1M7.3 9.7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M6.5 14.5h.01M18 18c3.5 0 4.5-2 3.2-4.5C20 11.3 17.5 9 19 6.5c.6-1 1.7-1.5 2.8-1.3M7 18v1.8M14 18v1.8"/>',
        robot: '<path d="M5 9h14v10H5zM12 9V5.5M12 4h.01M9.5 12.5v1M14.5 12.5v1M10 16.3h4M2.5 12.5v3M21.5 12.5v3"/>',
        rocket: '<path d="M12 3c3.3 2.5 4.5 6 4.5 9.5V16h-9v-3.5C7.5 9 8.7 5.5 12 3zM7.5 12L4 15.5V19l3.5-3M16.5 12l3.5 3.5V19l-3.5-3M10 19v1M14 19v1M12 19v2.5M10.5 10a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0"/>',
        skull: '<path d="M7.5 16.5a7.5 7.5 0 1 1 9 0v4h-9zM12 14v.5M10.5 20.5V18M13.5 20.5V18M7.9 11a1.3 1.3 0 1 0 2.6 0 1.3 1.3 0 1 0-2.6 0M13.5 11a1.3 1.3 0 1 0 2.6 0 1.3 1.3 0 1 0-2.6 0"/>',
        smile: '<path d="M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M8.5 13.8a4 4 0 0 0 7 0M9.3 9.5v.5M14.7 9.5v.5"/>',
        star: '<path d="M12 3.8L14.4 9.5L20.6 10L15.9 14.1L17.3 20.1L12 16.9L6.7 20.1L8.1 14.1L3.4 10L9.6 9.5z"/>',
        trophy: '<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H4v1.5A3.5 3.5 0 0 0 7.3 11M17 6h3v1.5a3.5 3.5 0 0 1-3.3 3.5M12 15v5M8 20h8"/>',
        ufo: '<path d="M2.5 13c0-1.8 4.3-3.2 9.5-3.2s9.5 1.4 9.5 3.2-4.3 3.2-9.5 3.2S2.5 14.8 2.5 13zM7.5 10.3a4.5 4.5 0 0 1 9 0M8 19l-1 2M12 19.5v2M16 19l1 2M8 13h.01M12 13.5h.01M16 13h.01"/>',
    },
};

const icons = {
    ...iconGroups.actions,
    ...iconGroups.arrows,
    ...iconGroups.media,
    ...iconGroups.status,
    ...iconGroups.objects,
    ...iconGroups.tech,
    ...iconGroups.layout,
    ...iconGroups.fun,
};

export { iconGroups, icons };
