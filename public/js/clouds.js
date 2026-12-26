'use strict';
// Clouds, rain, snow, fog and lightning, drawn over each sky from the real weather.
const Weather = (() => {
  const W = 512, H = 224, { min, max, sin, floor, random, abs } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  // Noise that repeats sideways, so clouds can drift for ever.
  const lattice = Float32Array.from({ length: 65536 }, (_, i) => { const x = sin(i * 127.1 + 311.7) * 43758.5453; return x - floor(x); });
  const noise = (x, y, wrap, seed) => { const i = floor(x), j = floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), at = (p, q) => lattice[(((p % wrap) + wrap) % wrap * 7919 + q * 104729 + seed * 1299709 & 65535)]; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; };
  const fields = [3, 11].map(seed => { const f = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0, a = .5, w = 5; for (let o = 0; o < 6; o++) { v += a * noise(x / W * w, y / H * w * .95, w, seed + o); a *= .52; w *= 2; } f[y * W + x] = v; } return f; });
  const sheets = new Map();
  function sheet(k, cover) {                      // cover in steps of 5%, each made once
    const step = Math.round(cover * 20), key = k * 100 + step; if (sheets.has(key)) return sheets.get(key);
    const c = document.createElement('canvas'), x = c.getContext('2d'), img = x.createImageData(W, H), f = fields[k], q = step / 20, cut = .665 - .37 * q - .20 * smooth(.82, 1, q), soft = .10 + .10 * q; c.width = W; c.height = H;
    for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) {
      const i = y * W + X, d = f[i], up = f[max(0, y - 7) * W + (X + W - 5) % W], a = smooth(cut, cut + soft, d) * smooth(0, .10, y / H) * smooth(1, .72, y / H), light = clamp(.62 + (d - up) * 3.4 - (d - cut) * .75);
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = 255 * light; img.data[i * 4 + 3] = 255 * a * (.80 + .17 * q);
    }
    x.putImageData(img, 0, 0); if (sheets.size > 24) sheets.delete(sheets.keys().next().value); sheets.set(key, c); return c;
  }
  const kind = c => c >= 95 ? 'storm' : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'snow' : (c >= 51 && c <= 67) || (c >= 80 && c <= 82) ? 'rain' : c === 45 || c === 48 ? 'fog' : 'dry';
  const power = (c, mm) => ({ 51: .12, 53: .2, 55: .32, 56: .15, 57: .32, 61: .38, 63: .65, 65: 1, 66: .38, 67: .95, 71: .35, 73: .65, 75: 1, 77: .4, 80: .42, 81: .7, 82: 1, 85: .5, 86: 1, 95: .8, 96: .9, 99: 1 })[c] ?? clamp(mm / 5);
  const word = (w, day) => { const k = kind(w.code), p = power(w.code, w.rain); return k === 'storm' ? 'الرعد' : k === 'snow' ? 'كيطيح الثلج' : k === 'fog' ? 'الضباب' : k === 'rain' ? (p < .25 ? 'رشات خفيفة' : p < .5 ? 'شتا خفيفة' : p > .8 ? 'شتا قوية' : 'الشتا') : w.cloud > 80 ? 'مغيم' : w.cloud > 35 ? 'شوية غيوم' : day ? 'مشمس' : 'صافي'; };

  // The weather at any moment on the slider: now, or between two hours.
  function when(data, t) {
    if (!data) return null; if (abs(t - Date.now()) < 20 * 6e4) return data.now;
    const h = data.hours, i = h.findIndex(x => x.at > t); if (i <= 0) return null;
    const a = h[i - 1], b = h[i], k = (t - a.at) / (b.at - a.at), near = k < .5 ? a : b, o = { ...near }; for (const f of ['t', 'cloud', 'wind']) o[f] = a[f] + (b[f] - a[f]) * k; return o;
  }

  // Colours the clouds for this light. Called only when the light or the weather changes.
  const tint = (v, i, cover, lit, shade) => {
    const p = (v.puffs ??= [])[i] ??= document.createElement('canvas'), s = sheet(i, cover); if (p.width !== W) { p.width = W; p.height = H; }
    const x = p.getContext('2d'); x.globalCompositeOperation = 'copy'; x.drawImage(s, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = `rgb(${lit})`; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'lighten'; x.fillStyle = `rgb(${shade})`; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'destination-in'; x.drawImage(s, 0, 0);
  };
  function sky(v, c, w, time, calm) {
    if (!w) return; const cover = w.cloud / 100, drift = (calm ? 0 : time) * (1.2 + w.wind * .16) * (w.dir > 180 ? 1 : -1);       // looking south: a west wind blows to the left
    if (v.grey) { c.globalAlpha = v.grey.a; c.fillStyle = v.grey.fill; c.fillRect(0, 0, v.w, v.ground + 50); c.globalAlpha = 1; }
    if (cover < .04 || !v.puffs) return;
    for (const [i, wide, tall, top, speed] of [[1, 1.45, .52, .46, .55], [0, 2.2, .90, -.12, 1]]) {
      const lw = max(v.w, v.ground * .9) * wide, lh = v.ground * tall, x0 = -((((-drift * speed) % lw) + lw) % lw); c.globalAlpha = i ? .8 : 1;
      for (let x = x0; x < v.w; x += lw) c.drawImage(v.puffs[i], x, v.ground * top, lw + .5, lh);
    }
    c.globalAlpha = 1;
  }
  // In front of everything, but fainter over the words so they stay easy to read.
  function fall(v, c, ...rest) {
    const line = v.ground + (v.h - v.ground) * .22; for (const [y, h, a] of [[0, line, 1], [line, v.h - line, .28]]) { c.save(); c.beginPath(); c.rect(0, y, v.w, h); c.clip(); c.globalAlpha = a; drops(v, c, ...rest); c.restore(); }
  }
  function drops(v, c, w, time, calm, dusk) {
    if (!w) return; const k = kind(w.code), p = power(w.code, w.rain), { w: X, h: Y } = v, t = calm ? 3 : time, blow = clamp(w.wind / 45) * (w.dir > 180 ? 1 : -1);
    if (k === 'fog') { for (let i = 0; i < 4; i++) { const y = v.ground - Y * .20 + i * Y * .085, g = c.createLinearGradient(0, y - Y * .12, 0, y + Y * .12), a = .34 + .05 * sin(t * .15 + i), f = v.mist; g.addColorStop(0, `rgba(${f},0)`); g.addColorStop(.5, `rgba(${f},${a})`); g.addColorStop(1, `rgba(${f},0)`); c.fillStyle = g; c.fillRect(0, y - Y * .12, X, Y * .24); } return; }
    const bits = v.bits ??= Array.from({ length: 760 }, () => [random(), random(), random(), random()]), n = floor(min(420, X * Y / 700) * (k === 'snow' ? .25 + p * .6 : .18 + p * .82));
    if (k === 'rain' || k === 'storm') {
      // Light rain: few, thin, slow drops. Heavy rain: many, long, fast ones, with spray and a grey veil.
      const go = (a, b) => a + (b - a) * p, many = floor(min(760, X * Y / 260) * (.05 + .95 * p * p)), bright = dusk > .5 ? .72 : 1;
      if (p > .5 && c.globalAlpha === 1) { const end = v.ground + (Y - v.ground) * .22, g = c.createLinearGradient(0, 0, 0, end), a = (p - .5) * .58; g.addColorStop(0, `rgba(${v.mist},0)`); g.addColorStop(v.ground / end * .86, `rgba(${v.mist},${a})`); g.addColorStop(1, `rgba(${v.mist},0)`); c.fillStyle = g; c.fillRect(0, 0, X, end); }
      for (const deep of [0, 1]) {
        c.beginPath(); for (let i = deep; i < many; i += 2) { const [a, b, z] = bits[i], sp = (deep ? 1.5 : 1) * go(.62, 1.75) * (.88 + z * .24), L = Y * (deep ? go(.022, .105) : go(.014, .062)), f = (b + t * sp) % 1, y = f * (Y + L * 2) - L, x = ((a * 1.4 + blow * .35 * f) % 1.4 + 1.4) % 1.4 * X - X * .2; c.moveTo(x, y); c.lineTo(x - blow * L * .55, y - L); }
        c.lineWidth = deep ? go(.8, 1.5) : go(.6, 1); c.strokeStyle = `rgba(214,228,246,${(deep ? go(.36, .50) : go(.24, .34)) * bright})`; c.stroke();
      }
      if (p > .4) {                               // splashes on the ground
        c.beginPath(); const s = floor(X / 7 * (p - .3)); for (let i = 0; i < s; i++) { const [a, b, z, q] = bits[i], f = (q + t * (2.2 + z)) % 1, x = (a * 97 + floor(t * (2.2 + z) + q) * .618) % 1 * X, y = v.ground + (Y - v.ground) * (.24 + b * .7), r = f * go(2, 6); c.moveTo(x + r, y); c.ellipse(x, y, r, r * .32, 0, 0, 7); }
        c.lineWidth = .8; c.strokeStyle = `rgba(214,228,246,${.30 * bright})`; c.stroke();
      }
      if (k === 'storm' && !calm) { const beat = t % 11, flash = beat < .12 ? 1 - beat / .12 : beat > .2 && beat < .5 ? (.5 - beat) / .3 * .6 : 0; if (flash > 0) { c.fillStyle = `rgba(214,222,255,${flash * .28})`; c.fillRect(0, 0, X, v.ground + 40); } }
    } else if (k === 'snow') {
      c.fillStyle = `rgba(255,255,255,${dusk > .5 ? .8 : .95})`; c.beginPath();
      for (let i = 0; i < n; i++) { const [a, b, z, q] = bits[i], f = (b + t * (.055 + z * .06)) % 1, r = .9 + z * 2, x = (((a + sin(t * (.4 + q) + q * 9) * .012 + blow * .5 * f) % 1.1) + 1.1) % 1.1 * X - X * .05, y = f * (Y + 12) - 6; c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); }
      c.fill();
    }
  }
  return { when, kind, power, word, tint, sky, fall };
})();
