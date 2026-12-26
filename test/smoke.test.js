'use strict';
const assert = require('assert');
const { skies } = require('../config');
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
    assert.strictEqual((await fetch(base + '/js/main.js')).headers.get('cache-control'), 'no-cache');
    for (const f of ['/fonts/amiri-arabic-700-normal.woff2', '/img/preview.jpg', '/health']) assert.strictEqual((await fetch(base + f)).status, 200, f);
    assert.strictEqual((await fetch(base + '/nope')).status, 404);
    console.log('All good.');
  } catch (e) { console.error(e); process.exitCode = 1; } finally { server.close(); }
});
