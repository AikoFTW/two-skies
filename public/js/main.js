'use strict';
(async () => {
  const $ = s => document.querySelector(s), A = window.Astronomy, places = JSON.parse($('#data').textContent), rad = Math.PI / 180;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, mod = (a, b) => ((a % b) + b) % b;
  const LOW = 45 * rad, WIDE = 270 * rad, TOP = 88 * rad;              // looking south: east is on the left, west on the right

  // ---------- clocks ----------
  const wall = (p, t) => {                                              // hers is set directly: many phones still think Morocco is an hour ahead
    if (p.offset !== undefined) { const d = new Date(+t + p.offset * 36e5); return { h: d.getUTCHours(), m: d.getUTCMinutes(), day: Math.floor(+d / 864e5) }; }
    const o = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: p.zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(t).map(x => [x.type, +x.value]));
    return { h: o.hour, m: o.minute, day: Date.UTC(o.year, o.month - 1, o.day) / 864e5 };
  };
  const two = n => String(n).padStart(2, '0'), clock = (p, t) => { const w = wall(p, t); return `${two(w.h)}:${two(w.m)}`; };
  const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'ماي', 'يونيو', 'يوليوز', 'غشت', 'شتنبر', 'أكتوبر', 'نونبر', 'دجنبر'];   // as they are said in Morocco
  const dated = (p, t) => { const d = new Date(wall(p, t).day * 864e5); return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`; };
  const ltr = s => `\u2066${s}\u2069`;

  // ---------- where the sun and moon really are ----------
  const place = (body, p, t) => { const e = A.Equator(body, t, p.eye, true, true), h = A.Horizon(t, p.eye, e.ra, e.dec, 'normal'); return { az: h.azimuth * rad, alt: h.altitude * rad }; };
  const vec = ({ az, alt }) => [Math.cos(alt) * Math.sin(az), Math.sin(alt), Math.cos(alt) * Math.cos(az)], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const moonUp = (p, t) => place('Moon', p, t).alt > 3 * rad;

  // ---------- the moon's face: its real dark seas, painted once ----------
  const SEAS = [[-.32, .52, .27, .8], [.22, .50, .19, .75], [.36, .22, .22, .8], [.62, .10, .13, .55], [.50, -.08, .13, .55], [.66, .32, .11, .75], [-.60, .15, .30, .7], [-.42, -.25, .20, .6], [-.62, -.30, .14, .6], [-.18, -.18, .16, .45], [.05, .12, .12, .4]];
  const FACE = 200, face = new Float32Array(FACE * FACE);
  for (let y = 0; y < FACE; y++) for (let x = 0; x < FACE; x++) {
    const X = (x + .5) / FACE * 2 - 1, Y = 1 - (y + .5) / FACE * 2; let v = 0;
    for (const [a, b, r, k] of SEAS) { const wob = 1 + .16 * Math.sin(X * 11 + Y * 7 + a * 9) + .1 * Math.sin(Y * 17 - X * 13); v = Math.max(v, k * Math.min(1, Math.max(0, 1.25 - Math.pow(Math.hypot(X - a, Y - b) / (r * wob), 2) * .95))); }
    const ray = Math.exp(-Math.pow(Math.hypot(X + .08, Y + .72) / .13, 2)); face[y * FACE + x] = .95 - .27 * v + .08 * ray + .012 * Math.sin(X * 47 + Math.sin(Y * 39) * 2);
  }
  const disc = document.createElement('canvas'); disc.width = disc.height = 160;
  function paintMoon(moon, sun, dark) {        // lit from where the sun is, so the shape is always tonight's
    const c = disc.getContext('2d'), n = disc.width, img = c.createImageData(n, n), m = vec(moon), s = vec(sun), right = [Math.cos(moon.az), 0, -Math.sin(moon.az)], up = [-Math.sin(moon.alt) * Math.sin(moon.az), Math.cos(moon.alt), -Math.sin(moon.alt) * Math.cos(moon.az)];
    const L = [dot(s, right), dot(s, up), -dot(s, m)];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const X = (x + .5) / n * 2.04 - 1.02, Y = 1.02 - (y + .5) / n * 2.04, q = X * X + Y * Y, i = (y * n + x) * 4; if (q > 1.03) continue;
      const z = Math.sqrt(Math.max(0, 1 - q)), l = Math.max(0, X * L[0] + Y * L[1] + z * L[2]), lit = Math.min(1, l * 5) * (.80 + .2 * l), f = face[Math.min(FACE - 1, (1 - Y) / 2 * FACE | 0) * FACE + Math.min(FACE - 1, (X + 1) / 2 * FACE | 0)] || .9;
      const e = Math.min(1, (1.0 - Math.sqrt(q)) * n * .5 + .5), v = lit * f; img.data[i] = 255; img.data[i + 1] = 250 - 6 * dark; img.data[i + 2] = 240 - 22 * dark;
      const b = 215 + 40 * f; img.data[i] = b * Math.min(1, .5 + v); img.data[i + 1] = b * .98 * Math.min(1, .5 + v); img.data[i + 2] = b * .92 * Math.min(1, .5 + v);
      img.data[i + 3] = 255 * Math.max(0, e) * Math.min(1, v * 1.12 + dark * .035);
    }
    c.putImageData(img, 0, 0);
  }

  let weather = null;                                 // filled in once the server answers

  // ---------- one sky ----------
  const views = Object.entries(places).map(([id, p]) => {
    p.eye = new A.Observer(p.lat, p.lon, 0);
    const el = $('#' + id), canvas = el.querySelector('canvas'), small = document.createElement('canvas'), still = document.createElement('canvas'), front = document.createElement('canvas');
    return { id, p, el, canvas, ctx: canvas.getContext('2d'), small, sctx: small.getContext('2d'), still, hctx: still.getContext('2d'), front, fctx: front.getContext('2d'), stars: [] };
  });
  const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t), css = (c, a = 1) => `rgba(${c.map(x => Math.round(Math.min(255, Math.max(0, x)))).join()},${a})`, dpr = Math.min(devicePixelRatio || 1, 2);
  function fit(v) {
    v.w = v.canvas.clientWidth; v.h = v.canvas.clientHeight; for (const c of [v.canvas, v.still, v.front]) { c.width = Math.round(v.w * dpr); c.height = Math.round(v.h * dpr); }
    const letters = parseFloat(getComputedStyle(v.el.querySelector('.info')).fontSize); v.ground = v.h - Math.min(v.h * .55, letters * 6.2 + Math.min(v.w, v.h * 1.3) * .13);   // the houses always stand above the words
    v.top = Math.max(14, v.h * .05); v.land = Land[v.p.land](v.w, v.h, v.ground);
  }
  const lift = alt => alt > 0 ? Math.pow(alt / TOP, .74) : alt / TOP * 1.6;      // low suns and moons get a little more room above the roofs
  const xy = (v, { az, alt }) => [mod(az - LOW + Math.PI / 4, 2 * Math.PI) / WIDE * v.w - v.w / 6, v.ground - lift(alt) * (v.ground - v.top)];

  function light(v, t, quick) {                    // everything that changes slowly
    const p = v.p, sun = place('Sun', p, t), moon = place('Moon', p, t), W = quick ? 26 : 56, H = quick ? 26 : 72; let c = v.hctx; const { w, h, ground } = v;
    const full = (1 - dot(vec(sun), vec(moon))) / 2, dusk = Math.min(1, Math.max(0, (-sun.alt / rad - 3) / 9));
    if (v.small.width !== W) { v.small.width = W; v.small.height = H; }
    const sky = Sky.paint(v.sctx, W, H, sun, moon, moon.alt > 0 ? full * Math.sin(moon.alt) : 0, (x, y) => ({ az: LOW + x * WIDE, alt: Math.min(Math.PI / 2, Math.pow((1 - y) * ground / (ground - v.top), 1 / .74) * TOP) }));
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.clearRect(0, 0, w, h);
    c.drawImage(v.small, .5, .5, W - 1, H - 1, 0, 0, w, ground + 2); c.drawImage(v.small, .5, H - 1.4, W - 1, .3, 0, ground, w, 60);
    if (!quick) { c.globalAlpha = .5; c.fillStyle = grain(c); c.fillRect(0, 0, w, ground); c.globalAlpha = 1; }
    v.dusk = dusk; v.sun = sun; v.moon = moon; v.full = full;
    const now = v.weather = Weather.when(weather?.[v.id], +t), cover = now ? now.cloud / 100 : 0, wet = now ? Weather.kind(now.code) : 'dry', thick = Math.max(0, cover - .45) / .55 * (wet === 'dry' ? .8 : 1);
    if (now) {
      const lum = q => .3 * q[0] + .55 * q[1] + .15 * q[2], over = sky.at(.5, .35), edge = sky.at(Math.min(.98, Math.max(.02, xy(v, sun)[0] / w)), .93), bright = Math.min(1, Math.max(0, (sun.alt / rad + 7) / 17)), low = Math.exp(-Math.pow((sun.alt / rad - 1) / 6, 2));
      const grey = mix([15, 20, 36], [158, 170, 184], bright), rainy = wet === 'dry' ? 1 : wet === 'rain' || wet === 'storm' ? .94 - .32 * Weather.power(now.code, now.rain) : .84; v.grey = { a: thick * .88, fill: css(mix(grey, over, .22).map(x => x * rainy)) }; v.mist = mix([44, 52, 78], [214, 220, 226], bright).map(Math.round).join();
      const lit = mix(mix([62, 72, 104].map(x => x * (1 + .5 * full * Math.max(0, Math.sin(moon.alt)))), [255, 255, 255], bright), mix(edge, [255, 205, 170], .45), low * .62 * (1 - thick)).map(x => x * (1 - .20 * thick) * rainy), shade = mix(mix([20, 25, 44], [132, 146, 166], bright), over, .30).map(x => x * (1 - .16 * thick) * rainy);
      for (const i of [0, 1]) Weather.tint(v, i, cover, lit.map(Math.round).join(), shade.map(Math.round).join());
    } else v.grey = null;

    const R = Math.min(w, h) * .036, s = xy(v, sun);
    if (sun.alt > -2 * rad) {
      const warm = [255, 120 + 135 * Math.min(1, sky.sunlight(1) * 1.6), 60 + 180 * Math.min(1, sky.sunlight(2) * 1.9)], g = c.createRadialGradient(...s, R * .4, ...s, R * 7);
      c.save(); c.beginPath(); c.rect(0, 0, w, ground + 50); c.clip(); c.globalCompositeOperation = 'screen'; g.addColorStop(0, css(warm, .85)); g.addColorStop(.12, css(warm, .36)); g.addColorStop(.4, css(warm, .10)); g.addColorStop(1, css(warm, 0)); c.fillStyle = g; c.fillRect(0, 0, w, ground + 50);
      c.globalCompositeOperation = 'source-over'; c.fillStyle = css(mix(warm, [255, 255, 250], .72)); c.beginPath(); c.arc(...s, R, 0, 7); c.fill(); c.restore();
    }
    c = v.fctx; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    // land takes its colour from the sky just above it
    const day = Math.min(1, Math.max(0, (sun.alt / rad + 5) / 16)), haze = mix(sky.at(.5, .97), sky.at(Math.min(.99, Math.max(0, s[0] / w)), .97), .35), wash = p.land === 'washington';
    const tones = wash ? [[92, 116, 138], [58, 92, 96], [34, 68, 52], [17, 42, 33]] : [[150, 128, 122], [160, 120, 98], [178, 112, 78], [112, 62, 44]], nights = wash ? [[26, 34, 62], [20, 28, 52], [12, 19, 36], [6, 10, 21]] : [[32, 32, 62], [27, 26, 52], [21, 19, 40], [11, 10, 24]];
    const moonlit = 1 + .5 * dusk * full * Math.max(0, Math.sin(moon.alt));
    v.land.layers.forEach((path, i) => { const own = mix(nights[i].map(x => x * moonlit), tones[i], day), far = [.52, .34, .12, 0][i] * (.35 + .65 * Math.max(day, 1 - dusk)); const base = mix(own, haze, far * (1 - thick * .5)), flatGrey = (.3 * base[0] + .55 * base[1] + .15 * base[2]) * .92; c.fillStyle = css(mix(base, [flatGrey * .95, flatGrey, flatGrey * 1.08], thick * .45).map(x => x * (1 - thick * .20))); c.fill(path); if (wet === 'snow' && i > 1) { c.save(); c.clip(path); c.fillStyle = css([255, 255, 255], (.06 + .16 * day) * (i === 2 ? 1 : .6)); c.fillRect(0, 0, w, h); c.restore(); }
      if (i === 0 && v.land.snow) { c.save(); c.clip(path); c.fillStyle = css(mix(mix([70, 82, 120], [255, 255, 255], day), haze, .22)); c.fill(v.land.snow); c.restore(); }
      if (i === 2 && v.land.house) { c.fillStyle = css(mix([14, 14, 26], [120, 84, 66], day)); c.fill(v.land.house); }
      if (i === (v.land.house ? 3 : 2)) v.land.lights.filter(l => !l[4]).forEach(l => lamp(c, l, dusk)); if (i === 3) v.land.lights.filter(l => l[4]).forEach(l => lamp(c, l, dusk)); });
    const g = c.createLinearGradient(0, ground + 20, 0, h); g.addColorStop(0, 'rgba(4,7,18,0)'); g.addColorStop(1, 'rgba(4,7,18,.62)'); c.fillStyle = g; c.fillRect(0, ground + 20, w, h);

    // the real stars above each place
    const lst = mod(A.SiderealTime(t) * 15 + p.lon, 360), sl = Math.sin(p.lat * rad), cl = Math.cos(p.lat * rad); v.stars.length = 0;
    if (dusk > 0) for (const [ra, dec, mag, bv] of STARS) {
      const H = (lst - ra) * rad, sd = Math.sin(dec * rad), cd = Math.cos(dec * rad), alt = Math.asin(sd * sl + cd * cl * Math.cos(H)); if (alt < .02) continue;
      const az = mod(Math.atan2(-cd * Math.sin(H), sd * cl - cd * sl * Math.cos(H)), 2 * Math.PI), [x, y] = xy(v, { az, alt }); if (x < 0 || x > w) continue;
      const seen = Math.min(1, Math.max(0, (dusk - Math.max(0, mag) * .13) * 2)) * Math.min(1, alt * 5) * (1 - .4 * full * (moon.alt > 0 ? 1 : 0) * (mag > 2.5 ? 1 : .3)); if (seen * (1 - cover) <= .02) continue;
      v.stars.push([x, y, Math.max(.55, 1.95 - mag * .29), Math.min(1, 1.15 - mag * .15) * seen * (1 - cover * .8), bv > 1.1 ? '#ffd9b0' : bv < .1 ? '#cfe0ff' : '#ffffff', ra]);
    }
    if (moon.alt > -3 * rad) paintMoon(moon, sun, dusk);
    v.moonPic ??= document.createElement('canvas'); v.moonPic.width = v.moonPic.height = disc.width; if (moon.alt > -3 * rad) v.moonPic.getContext('2d').drawImage(disc, 0, 0);
  }
  function lamp(c, [x, y, a, b], dusk) {
    if (dusk <= .05) { c.fillStyle = 'rgba(20,16,24,.45)'; c.fillRect(x, y, a, b); return; }
    const g = c.createRadialGradient(x + a / 2, y + b / 2, 0, x + a / 2, y + b / 2, b * 2.6); g.addColorStop(0, `rgba(255,190,100,${.42 * dusk})`); g.addColorStop(1, 'rgba(255,190,100,0)'); c.fillStyle = g; c.fillRect(x - b * 3, y - b * 3, a + b * 6, b * 7); c.fillStyle = `rgba(255,214,140,${.3 + .7 * dusk})`; c.fillRect(x, y, a, b);
  }
  let noise; function grain(c) {
    if (!noise) { noise = document.createElement('canvas'); noise.width = noise.height = 128; const x = noise.getContext('2d'), d = x.createImageData(128, 128); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() < .5 ? 0 : 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = Math.random() * 7; } x.putImageData(d, 0, 0); }
    return c.createPattern(noise, 'repeat');
  }
  function draw(v, time) {                          // every frame: stars twinkle, everything else is already painted
    const c = v.ctx, R = Math.min(v.w, v.h) * .043; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.drawImage(v.still, 0, 0); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.save(); c.beginPath(); c.rect(0, 0, v.w, v.ground + 50); c.clip();
    const m = xy(v, v.moon), up = v.moon.alt > -3 * rad;
    for (const [x, y, r, a, color, k] of v.stars) { if (up && Math.hypot(x - m[0], y - m[1]) < R * 1.15) continue; c.globalAlpha = a * (calm ? 1 : .78 + .22 * Math.sin(time * (1.2 + k % 1.7) + k)); c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); if (r > 1.6) { const g = c.globalAlpha; for (const [k, q] of [[1.7, .22], [2.6, .10], [3.8, .05]]) { c.globalAlpha = g * q; c.beginPath(); c.arc(x, y, r * k, 0, 7); c.fill(); } } }
    if (up) {
      if (v.dusk > 0) { const g = c.createRadialGradient(...m, R * .8, ...m, R * 6); for (const [q, k] of [[0, .34], [.12, .19], [.3, .085], [.55, .028], [.8, .006]]) g.addColorStop(q, `rgba(222,230,255,${k * v.dusk * v.full})`); g.addColorStop(1, 'rgba(222,230,255,0)'); c.globalAlpha = 1; c.fillStyle = g; c.fillRect(m[0] - R * 6, m[1] - R * 6, R * 12, R * 12); }
      c.globalAlpha = .62 + .38 * v.dusk; c.drawImage(v.moonPic, m[0] - R * 1.02, m[1] - R * 1.02, R * 2.04, R * 2.04);
    }
    c.restore(); c.globalAlpha = 1; c.save(); c.beginPath(); c.rect(0, 0, v.w, v.ground + 50); c.clip();
    Weather.sky(v, c, v.weather, time, calm); c.restore();
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(v.front, 0, 0); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    Weather.fall(v, c, v.weather, time, calm, v.dusk);
  }

  // ---------- words ----------
  const [hers, his] = views; let sunKey = '', moonKey = '', bothNext = null;
  const faces = views.map(v => ({ p: v.p, hm: v.el.querySelector('.hm'), s: v.el.querySelector('.s'), date: v.el.querySelector('.date') })); let shown = '';
  function tick(t) {                                // runs every frame, writes only when the second changes
    const second = Math.floor(+t / 1000); if (second === shown) return; shown = second;
    for (const f of faces) { const now = clock(f.p, t), s = two(t.getUTCSeconds()); if (f.hm.textContent !== now) { f.hm.textContent = now; f.date.textContent = dated(f.p, t); } f.s.textContent = s; }
  }
  function tell(t, exact) {
    tick(t);
    for (const v of views) {
      const box = v.el.querySelector('.temp'), w = v.weather; box.hidden = !w;
      if (w) { box.querySelector('b').textContent = `${Math.round(w.t) || 0}°`; box.querySelector('span').textContent = Weather.word(w, v.sun.alt > -1 * rad); }
      const soon = new Date(+t + 6e5); Sound.set(v.id, { sun: v.sun.alt / rad, rising: place('Sun', v.p, soon).alt > v.sun.alt, weather: w });
    }
    const key = views.map(v => wall(v.p, t).day).join();
    if (key !== sunKey && exact) {
      sunKey = key;
      for (const v of views) { const w = wall(v.p, t), start = new Date(+t - (w.h * 60 + w.m) * 6e4), f = d => A.SearchRiseSet('Sun', v.p.eye, d, start, 1.1), a = f(1), b = f(-1); v.el.querySelector('.sun').textContent = a && b ? `الشروق ${ltr(clock(v.p, a.date))} · الغروب ${ltr(clock(v.p, b.date))}` : ''; }
    }
    const both = moonUp(hers.p, t) && moonUp(his.p, t), hour = Math.floor(+t / 6e5) + (both ? '+' : '-');
    if (!exact && !both) { $('#moon').textContent = $('#moon').textContent || ' '; }
    if (hour === moonKey || (!exact && !both)) return; moonKey = hour;
    if (both) { $('#moon').textContent = 'القمر باين ليك وليا دابا بجوج'; return; }
    if (!bothNext || +bothNext <= +t || +bothNext - +t > 13e7) { bothNext = null; for (let k = 1; k < 220; k++) { const d = new Date(+t + k * 6e5); if (moonUp(hers.p, d) && moonUp(his.p, d)) { bothNext = d; break; } } }
    const days = bothNext ? wall(hers.p, bothNext).day - wall(hers.p, t).day : 0;
    $('#moon').textContent = bothNext ? `غادي نشوفو نفس القمر ${['اليوم', 'غدا', 'بعد غدا'][days] || ''} مع ${ltr(clock(hers.p, bothNext))} عندك` : '';
  }

  // ---------- time: live, or wherever she slides it ----------
  const slide = $('#slide'), back = $('#now'), shift = { m: 0 }; let fixed = null, dirty = true, last = 0, moving = 0;
  const at = () => new Date((fixed ?? Date.now()) + shift.m * 6e4);
  const refresh = quick => { const t = at(); for (const v of views) light(v, t, quick); tell(t, !quick); };
  slide.addEventListener('input', () => { gsap.killTweensOf(shift); shift.m = +slide.value; moving = performance.now(); dirty = true; back.disabled = Math.abs(shift.m) < 1; });
  back.addEventListener('click', () => gsap.to(shift, { m: 0, duration: calm ? 0 : Math.min(2.4, .8 + Math.abs(shift.m) / 500), ease: 'power2.inOut', onUpdate: () => { slide.value = shift.m; moving = performance.now(); dirty = true; }, onComplete: () => { shift.m = 0; slide.value = 0; back.disabled = true; dirty = true; } }));
  back.disabled = true;
  const size = () => { views.forEach(fit); dirty = true; }; new ResizeObserver(size).observe($('main')); size();
  let held = false;
  gsap.ticker.add(time => {
    if (held) return; const now = performance.now(), quick = now - moving < 160;
    if (dirty || now - last > 15000) { refresh(quick); last = now; dirty = quick; }
    tick(at()); Sound.step(); for (const v of views) draw(v, time);
  });
  document.addEventListener('visibilitychange', () => { dirty = true; Sound.rest(document.hidden); if (!document.hidden) learn(); });

  // ---------- weather and sound ----------
  let learned = 0;
  async function learn() {
    if (!('live' in document.body.dataset) || Date.now() - learned < 55e3) return; learned = Date.now();
    try { const res = await fetch('/weather'); if (!res.ok) throw Error(res.status); weather = await res.json(); } catch { /* keep the last weather, or the plain sky, and ask again in a minute */ }
    dirty = true;
  }
  learn(); setInterval(learn, 6e4);
  const horns = views.map(v => v.el.querySelector('.hear'));
  horns.forEach((horn, i) => horn.addEventListener('click', () => {
    const id = Sound.on === views[i].id ? null : views[i].id; Sound.play(id, views.map(v => ({ id: v.id, sea: !!v.p.sea }))); dirty = true;
    horns.forEach((h, k) => { h.setAttribute('aria-pressed', views[k].id === id); vols[k].hidden = views[k].id !== id; });
  }));
  // One volume for both skies, remembered on this phone.
  const vols = views.map(v => v.el.querySelector('.vol')), knobs = vols.map(v => v.firstElementChild);
  const loudness = n => { n = Math.min(100, Math.max(0, Number.isFinite(n) ? n : 50)); knobs.forEach(k => { k.value = n; }); Sound.volume(n / 100); };
  let kept = null; try { kept = localStorage.getItem('volume'); } catch { /* private mode */ } loudness(kept === null ? 50 : +kept);
  knobs.forEach(k => k.addEventListener('input', () => { loudness(+k.value); try { localStorage.setItem('volume', k.value); } catch { /* private mode */ } }));

  window.skies = { views, set weather(w) { weather = w; learned = Date.now() + 9e8; dirty = true; }, at(iso) { held = true; fixed = +new Date(iso); shift.m = 0; sunKey = moonKey = ''; bothNext = null; shown = ''; refresh(false); views.forEach(v => draw(v, 1)); return views.map(v => ({ sun: +(v.sun.alt / rad).toFixed(1), moon: +(v.moon.alt / rad).toFixed(1), full: +v.full.toFixed(2), stars: v.stars.length, text: v.el.querySelector('.info').innerText.replace(/\s+/g, ' ') })); }, go() { held = false; fixed = null; dirty = true; } };
})().catch(e => { console.error(e); document.getElementById('moon').textContent = 'وقع مشكل. عاودي حلي الصفحة.'; });
