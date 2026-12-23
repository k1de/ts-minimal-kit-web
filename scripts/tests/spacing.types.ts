// Compiled by scripts/tests/tsconfig.json. These calls are never executed.
import type { ClientApp, LayoutOptions, Spacing } from '../../src/client/static/client.js';

export function checkSpacing(app: ClientApp, gap: Spacing): void {
    const options: LayoutOptions = { gap, padding: 5.5 };
    app.main(options);
    app.stack(['a', 'b'], 12);
    app.grid([], { columns: 3, gap: '2%', padding: 0 });
    app.tabs([], { gap: 12, tab: { padding: '.5em' }, panel: { padding: '0.75rem', gap: 0 } });
    // @ts-expect-error Use named options to block dismissal.
    app.modal('', true);
    app.modal('', { block: true, gap: 's', padding: '12px' });
    app.text('', { style: { opacity: 0.6, lineHeight: 1.5, width: 320, paddingInline: 12, marginTop: -8 } });
    app.table([], { styles: [{ width: 128 }] });
    // @ts-expect-error Numeric strings need a unit.
    app.div('', { gap: '12' });
    // @ts-expect-error Zero is a number.
    app.stack('', 'none');
    // @ts-expect-error Misspelled unit.
    app.card('', { padding: '12xp' });
    // @ts-expect-error Only lengths or presets are allowed for panel spacing.
    app.tabs([], { panel: { gap: 'auto' } });
    // @ts-expect-error CSS colors do not accept pixel values.
    app.button('', { style: { color: 12 } });
    // @ts-expect-error A column count is not a CSS length.
    app.grid([], { columns: '3px' });
}

export async function checkApi(app: ClientApp): Promise<void> {
    const result = await app.apiResult<{ users: string[] }>('/api/users', { params: { enabled: false } });
    if (result.ok && result.data) app.updateText('count', String(result.data.users.length));
    // @ts-expect-error The URL is the first parameter.
    await app.api({ url: '/api/users' });
    // @ts-expect-error Callers must narrow or type a response.
    (await app.apiGet('/api/users')).users;
    // @ts-expect-error Unknown attributes go in attrs.
    app.div('', { clasName: 'typo' });
    // @ts-expect-error The menu host has no click handler.
    app.nav({ onclick: () => {} });
}
