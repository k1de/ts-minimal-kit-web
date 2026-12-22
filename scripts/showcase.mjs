// The demo is the app's own page and styles with another entry point
import { cpSync, writeFileSync } from 'node:fs';

for (const file of ['index.html', 'styles.css', 'utils.css']) cpSync('public/' + file, '.tmp/showcase/' + file);
writeFileSync('.tmp/showcase/js/index.js', "import './SHOWCASE.js';\n");
