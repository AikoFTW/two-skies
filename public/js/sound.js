'use strict';
// Soft sounds, made from scratch in the browser: no recordings. Her place is in one ear, his in the other.
const Sound = (() => {
  const { sin, PI, random, min, max, exp, abs } = Math; let ctx, master, room, on = false, beds;
  const loop = (seconds, make) => {              // a sound that repeats without a seam
    const sr = ctx.sampleRate, n = seconds * sr | 0, fade = sr * .6 | 0, raw = make(n + fade, sr), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = i < fade ? raw[i] * Math.sqrt(i / fade) + raw[n + i] * Math.sqrt(1 - i / fade) : raw[i]; return b;
  };
  const hiss = (n, low, high, sr) => { const d = new Float32Array(n), a = 1 - exp(-2 * PI * high / sr), b = 1 - exp(-2 * PI * low / sr); let p = 0, q = 0; for (let i = 0; i < n; i++) { p += a * (random() * 2 - 1 - p); q += b * (p - q); d[i] = p - q; } return d; };
  function rain(n, sr) {
    const d = hiss(n, 500, 5200, sr), low = hiss(n, 60, 420, sr); for (let i = 0; i < n; i++) d[i] = d[i] * .42 + low[i] * .75;
    for (let k = 0; k < n / sr * 46; k++) { const at = random() * n | 0, f = 900 + random() * 2600, len = sr * (.008 + random() * .02) | 0, g = Math.pow(random(), 3) * .30; for (let i = 0; i < len * 4 && at + i < n; i++) d[at + i] += sin(2 * PI * f * i / sr * (1 + i / len * .06)) * exp(-i / len) * g; }
    return d;
  }
  function drizzle(n, sr) {                      // you can hear the drops one by one
    const d = hiss(n, 1400, 6500, sr); for (let i = 0; i < n; i++) d[i] *= .10;
    for (let k = 0; k < n / sr * 13; k++) { const at = random() * n | 0, f = 700 + random() * 1700, len = sr * (.014 + random() * .03) | 0, g = .10 + Math.pow(random(), 2) * .42; for (let i = 0; i < len * 4 && at + i < n; i++) d[at + i] += sin(2 * PI * f * i / sr * (1 + i / len * .10)) * exp(-i / len) * g; }
    return d;
  }
  function crickets(n, sr) {
    const d = new Float32Array(n);
    for (const [f, every, pulses, g, late] of [[4350, .62, 3, .30, 0], [4820, .74, 4, .18, .21], [4080, .93, 3, .13, .5], [5150, .55, 2, .07, .33]]) for (let t = late; t < n / sr; t += every * (.97 + random() * .06)) { if (random() < .06) { t += every * 2; continue; } const loud = g * (.75 + random() * .25);
      for (let p = 0; p < pulses; p++) { const s = (t + p * .040) * sr | 0, len = sr * .024 | 0; for (let i = 0; i < len && s + i < n; i++) { const e = sin(PI * i / len); d[s + i] += sin(2 * PI * f * i / sr) * e * e * loud * (.7 + .3 * p / pulses); } } }
    return d;
  }
  const wind = (n, sr) => { const d = hiss(n, 90, 520, sr); for (let i = 0; i < n; i++) { const t = i / n * 2 * PI; d[i] *= 1.5 * (.55 + .3 * sin(t * 2 + 1) + .15 * sin(t * 5)); } return d; };

  function start(ids) {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = 0; const soft = ctx.createDynamicsCompressor(); master.connect(soft); soft.connect(ctx.destination);
    room = ctx.createConvolver(); const n = ctx.sampleRate * 1.6 | 0, ir = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (random() * 2 - 1) * Math.pow(1 - i / n, 3.2); } room.buffer = ir; const wet = ctx.createGain(); wet.gain.value = .22; room.connect(wet); wet.connect(master);
    const tapes = { rain: loop(7, rain), drizzle: loop(8, drizzle), crickets: loop(9, crickets), wind: loop(11, wind) };
    beds = Object.fromEntries(ids.map((id, k) => {
      const out = ctx.createGain(), side = k ? -.55 : .55; if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = side; out.connect(p); p.connect(master); } else out.connect(master);
      const bed = { out, birds: 0, next: 0 }; for (const name in tapes) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = tapes[name]; s.loop = true; s.playbackRate.value = k ? .96 : 1; g.gain.value = 0; s.connect(g); g.connect(out); if (name === 'crickets') { const send = ctx.createGain(); send.gain.value = .35; g.connect(send); send.connect(room); } s.start(0, k * 2.3); bed[name] = g; } return [id, bed];
    }));
  }
  function bird(bed) {                           // one short phrase, never the same twice
    const kind = random(), base = 2300 + random() * 1700, notes = kind < .35 ? 6 : 2 + (random() * 3 | 0), loud = (.13 + random() * .15) * (.35 + .65 * bed.birds); let t = ctx.currentTime + .05;
    for (let i = 0; i < notes; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain(), len = kind < .35 ? .055 : .10 + random() * .13, f = base * (kind < .35 ? 1.12 : [1, 1.19, .89, 1.33][random() * 4 | 0]); o.frequency.setValueAtTime(f * (1.02 + random() * .1), t); o.frequency.exponentialRampToValueAtTime(f * (random() < .5 ? .80 : 1.24), t + len);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + len * .25); g.gain.exponentialRampToValueAtTime(.0004, t + len); o.connect(g); g.connect(bed.out); g.connect(room); o.start(t); o.stop(t + len + .02); t += len + (kind < .35 ? .03 : .05 + random() * .09);
    }
  }
  // What each place sounds like right now. sun in degrees, rising: the sun is on its way up.
  function mix({ sun, rising, weather }) {
    const k = weather ? Weather.kind(weather.code) : 'dry', p = weather ? Weather.power(weather.code, weather.rain) : 0, wet = k === 'rain' || k === 'storm' ? p : 0, quiet = wet ? .22 : k === 'snow' ? 0 : 1, blow = weather ? weather.wind : 8;
    const night = min(1, max(0, (-sun - 4) / 5)), dawn = rising && sun > -6 ? min(1, (sun + 6) / 5) * min(1, max(0, (34 - sun) / 14)) : 0, day = sun > 0 ? .28 : 0;
    return { rain: wet && Math.pow(min(1, max(0, (wet - .12) / .88)), 1.35) * .62 + .015, drizzle: wet && .42 * (1 - wet * .75), crickets: .62 * night * quiet, wind: .05 + min(.34, blow / 85), birds: max(dawn, day) * (wet ? .35 : k === 'snow' ? .2 : 1) };
  }
  function set(id, place) { if (!beds) return; const m = mix(place), b = beds[id], t = ctx.currentTime; for (const n of ['rain', 'drizzle', 'crickets', 'wind']) b[n].gain.setTargetAtTime(m[n], t, .5); b.birds = m.birds; }
  function step() { if (!on || !beds || ctx.state !== 'running') return; for (const b of Object.values(beds)) if (b.birds > .03 && ctx.currentTime > b.next) { if (b.next) bird(b); b.next = ctx.currentTime + (.5 + random() * 1.9) / max(.2, b.birds); } }
  async function toggle(ids) {
    if (!ctx) start(ids); on = !on; if (on) await ctx.resume(); const t = ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setTargetAtTime(on ? .85 : 0, t, on ? .5 : .2);
    if (!on) setTimeout(() => { if (!on) ctx.suspend(); }, 1200); return on;
  }
  const rest = hidden => { if (ctx && on) hidden ? ctx.suspend() : ctx.resume(); };
  return { toggle, set, step, rest, mix, get on() { return on; }, get graph() { return { ctx, master }; } };
})();
