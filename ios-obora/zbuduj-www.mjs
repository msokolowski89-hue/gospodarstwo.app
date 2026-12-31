// Składa katalog www/ z obora/ (te same ekrany co w wersji na stronie).
import { build } from 'esbuild';
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
const Z = new URL('../obora/', import.meta.url), W = new URL('./www/', import.meta.url);
rmSync(W, { recursive: true, force: true });
cpSync(new URL('fonty/', Z), new URL('fonty/', W), { recursive: true });
cpSync(new URL('../firebase-config.js', import.meta.url), new URL('firebase-config.js', W));
let h = readFileSync(new URL('index.html', Z), 'utf8');
const zamien = (a, b) => { if (!h.includes(a)) throw new Error('Brak w obora/index.html: ' + a); h = h.replace(a, b); };
zamien('<script src="lib/firebase-app-compat.js"></script>', '<script src="natywna.js"></script>');
zamien('<script src="lib/firebase-auth-compat.js"></script>\n', '');
zamien('<script src="lib/firebase-firestore-compat.js"></script>\n', '');
zamien('../firebase-config.js', 'firebase-config.js');
zamien('<link rel="manifest" href="manifest.webmanifest">\n', '');
zamien('<link rel="apple-touch-icon" href="ikona-180.png">\n', '');
zamien('<link rel="icon" href="ikona-192.png">\n', '');
writeFileSync(new URL('index.html', W), h);
await build({ entryPoints: ['src/natywna.js'], bundle: true, minify: true, format: 'iife',
  target: 'safari16', outfile: 'www/natywna.js', logLevel: 'warning' });
