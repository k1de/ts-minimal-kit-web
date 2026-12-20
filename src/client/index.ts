// index.ts - Client-side application entry point

import { ClientApp } from './static/client.js';

class App extends ClientApp {
    override start(): void {
        this.setTitle('My App');

        this.main({ gap: 'l' });
        this.nav({
            brand: 'My App',
            items: [
                { text: 'Home', onclick: () => this.showHome() },
                { text: 'Theme', onclick: () => this.toggleTheme() },
            ],
        });

        this.showHome();
    }

    showHome(): void {
        this.clear();

        this.append(
            this.card(
                this.heading('Welcome', 1) + this.text('Start building your app!'),
                { gap: 'm' }
            )
        );
    }
}

// Create and start the app
const app = new App();

// Expose for console access (development)
Object.assign(window, { app });
