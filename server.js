'use strict';
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const helmet = require('helmet');
const compression = require('compression');
const { port, host, skies } = require('./config');
const weather = require('./weather')(skies);

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(helmet({ contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } } }));
app.use(compression());

const folders = { '/vendor/gsap/': path.join(path.dirname(require.resolve('gsap/package.json')), 'dist'), '/vendor/astronomy/': path.dirname(require.resolve('astronomy-engine')), '/': path.join(__dirname, 'public') };
// Every file address carries a fingerprint of its content, so a phone can never mix an old file with a new page.
const prints = new Map();
function asset(url) {
  if (!prints.has(url)) {
    const base = Object.keys(folders).find(f => url.startsWith(f));
    prints.set(url, crypto.createHash('md5').update(fs.readFileSync(path.join(folders[base], url.slice(base.length)))).digest('hex').slice(0, 10));
  }
  return `${url}?v=${prints.get(url)}`;
}
const cache = { cacheControl: false, setHeaders: res => res.setHeader('Cache-Control', res.req.query.v ? 'public, max-age=31536000, immutable' : 'no-cache') };
app.use('/vendor/gsap', express.static(folders['/vendor/gsap/'], cache));
app.get('/vendor/astronomy/astronomy.browser.min.js', (req, res) => { res.set('Cache-Control', req.query.v ? 'public, max-age=31536000, immutable' : 'no-cache'); res.sendFile(path.join(folders['/vendor/astronomy/'], 'astronomy.browser.min.js')); });
app.use(express.static(folders['/'], cache));

app.locals.asset = asset;
app.locals.json = v => JSON.stringify(v).replace(/</g, '\\u003c');   // safe inside a <script> tag

app.get('/', (req, res) => {
  res.set('Cache-Control', 'no-cache');
  res.render('index', { skies, live: true, origin: `${req.protocol}://${req.get('host')}` });
});
app.get('/weather', async (req, res) => {
  const w = await weather();
  if (!w) return res.status(503).json({ error: 'No weather right now' });
  res.set('Cache-Control', 'no-cache').json(w);
});
app.get('/health', (req, res) => res.json({ ok: true }));
app.use((req, res) => res.status(404).render('404'));
app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return next(err);
  res.status(500).send('Something went wrong.');
});

if (require.main === module) app.listen(port, host, () => console.log(`Two skies: http://localhost:${port}`));
module.exports = app;
