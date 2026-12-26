'use strict';
// npm run build -> dist/skies.html: the whole page in one file.
const fs = require('fs');
const path = require('path');
const ejs = require('ejs');
const { skies } = require('../config');
const root = path.join(__dirname, '..');
const file = u => u.startsWith('/vendor/gsap/') ? require.resolve('gsap/dist/' + u.slice(13)) : u.startsWith('/vendor/astronomy/') ? path.join(path.dirname(require.resolve('astronomy-engine')), u.slice(18)) : path.join(root, 'public', u);

// Sounds travel inside the file. Rain and thunder stay out: they need live weather, which needs the server.
const sound = u => !u.endsWith('.mp3') ? u : /rain|thunder/.test(u) ? '' : 'data:audio/mpeg;base64,' + fs.readFileSync(file(u)).toString('base64');

(async () => {
  let html = await ejs.renderFile(path.join(root, 'views/index.ejs'), { skies, live: false, origin: '', asset: sound, json: v => JSON.stringify(v).replace(/</g, '\\u003c') });
  html = html.replace(/<meta property="og:image"[^>]*>\n?/, '')
    .replace(/<link rel="stylesheet" href="([^"]+)">/, (_, u) => `<style>\n${fs.readFileSync(file(u), 'utf8').replace(/url\((\/[^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(file(f)).toString('base64')})`)}</style>`)
    .replace(/<script src="([^"]+)"><\/script>/g, (_, u) => `<script>\n${fs.readFileSync(file(u), 'utf8')}</script>`);
  fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
  fs.writeFileSync(path.join(root, 'dist/skies.html'), html);
  console.log(`dist/skies.html (${Math.round(html.length / 1024)} KB)`);
})();
