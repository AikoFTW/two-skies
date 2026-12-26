'use strict';
const assert = require('assert');
const { skies } = require('../config');
// Stands in for Open-Meteo with a real answer saved on 26 December 2026.
const real = fetch, sample = require('./weather.sample.json'); let asked = 0, down = true;
global.fetch = (url, o) => { if (!String(url).startsWith('https://api.open-meteo.com/')) return real(url, o); asked++; return down ? Promise.reject(new Error('test: service is down')) : Promise.resolve(Response.json(sample)); };
const app = require('../server');
const server = app.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const page = await fetch(base + '/'), html = await page.text();
    assert.strictEqual(page.status, 200);
    assert.strictEqual(page.headers.get('cache-control'), 'no-cache');
    assert.deepStrictEqual(JSON.parse(html.match(/id="data">(.*?)<\/script>/s)[1]), skies);
    const files = [...html.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map(m => m[1]);
    assert(files.length >= 4);
    for (const f of files) {
      const r = await fetch(base + f);
      assert.strictEqual(r.status, 200, f);
      assert(/\?v=\w{10}$/.test(f) && r.headers.get('cache-control').includes('immutable'), f + ' is fingerprinted');
    }
    const sounds = Object.values(JSON.parse(html.match(/id="sounds">(.*?)<\/script>/s)[1])); assert.strictEqual(sounds.length, 6);
    for (const f of sounds) { const r = await fetch(base + f); assert(r.status === 200 && r.headers.get('content-type') === 'audio/mpeg' && /\?v=\w{10}$/.test(f), f); }
    assert.strictEqual((await fetch(base + '/js/main.js')).headers.get('cache-control'), 'no-cache');
    for (const f of ['/fonts/amiri-arabic-700-normal.woff2', '/img/preview.jpg', '/health']) assert.strictEqual((await fetch(base + f)).status, 200, f);
    assert.strictEqual((await fetch(base + '/nope')).status, 404);
    assert.strictEqual((await fetch(base + '/weather')).status, 503, 'no weather is said plainly');
    down = false; const later = Date.now() + 61e3, clock = Date.now; Date.now = () => later;
    const w = await (await fetch(base + '/weather')).json(); await fetch(base + '/weather'); Date.now = clock;
    assert.strictEqual(asked, 2, 'asked once, then remembered');
    assert.deepStrictEqual([w.hers.now.t, w.hers.now.code, w.his.now.t, w.his.now.code, w.his.now.cloud], [12.8, 1, 7.3, 61, 100]);
    assert(w.his.hours.length === 27 && w.his.hours[16].code === 71);
    console.log('All good.');
  } catch (e) { console.error(e); process.exitCode = 1; } finally { server.close(); }
});
