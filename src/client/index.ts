// index.ts - Client-side application entry point

import { ClientApp } from './static/client.js';

class App extends ClientApp {
    override start(): void {
        this.main({ gap: 'l' });
    }

    override onHashChange(_hash: string): void {
        this.setTitle('My App');
        this.nav({
            brand: 'My App',
            items: [
                { text: 'Home', href: '#home', active: true },
                { text: 'Theme', onclick: () => this.toggleTheme() },
            ],
        });
        this.html(this.card(
            this.heading('Welcome', 1) + this.text('Start building your app!'),
            { gap: 'm' }
        ));
    }
}

// Create and start the app
const app = new App();

// Expose for console access (development)
Object.assign(window, { app });
