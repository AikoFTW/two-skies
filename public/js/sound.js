'use strict';
// Real recordings (see README for who made them). One place plays at a time, and a sound is only downloaded when that place needs it.
const Sound = (() => {
  const { random, min, max } = Math, files = JSON.parse(document.getElementById('sounds').textContent), clamp = v => min(1, max(0, v));
  // Each layer is a recording and how it is played. Light rain is thin and quiet; heavy rain adds a slower, deeper copy underneath.
  const layers = {
    sea: { file: 'waves' }, crickets: { file: 'crickets' }, birds: { file: 'birds' }, wind: { file: 'wind' },
    drizzle: { file: 'rain', rate: 1.12, filter: ['highpass', 900] }, rain: { file: 'rain' }, pour: { file: 'rain', rate: .74, filter: ['lowshelf', 320, 5] },
  };
  let ctx, master, on = null, beds, loud = .5, places; const tapes = {};       // on: the place you are listening to

  async function bytes(url) {
    if (url.startsWith('data:')) return Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), c => c.charCodeAt(0)).buffer;
    const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); return r.arrayBuffer();
  }
  // Lay the end of the recording over its beginning, so it repeats without a seam.
  function seam(raw) {
    const sr = raw.sampleRate, skip = sr * .06 | 0, fade = sr * min(3, raw.duration / 5) | 0, n = raw.length - skip * 2 - fade, b = ctx.createBuffer(raw.numberOfChannels, n, sr);
    for (let c = 0; c < raw.numberOfChannels; c++) { const from = raw.getChannelData(c).subarray(skip), to = b.getChannelData(c); to.set(from.subarray(0, n)); for (let i = 0; i < fade; i++) { const x = i / fade; to[i] = from[i] * Math.sqrt(x) + from[n + i] * Math.sqrt(1 - x); } }
    return b;
  }
  function tape(file, whole) {                   // a failed download is forgotten, and tried again a little later
    if (!tapes[file]) { const t = tapes[file] = bytes(files[file]).then(b => ctx.decodeAudioData(b)).then(b => whole ? b : seam(b)); t.catch(() => setTimeout(() => { delete tapes[file]; }, 5000)); }
    return tapes[file];
  }
  function start() {
    ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = gain(); const soft = ctx.createDynamicsCompressor(); master.connect(soft); soft.connect(ctx.destination);
    beds = {}; for (const p of places) { const out = ctx.createGain(); out.gain.value = 0; out.connect(master); beds[p.id] = { out, sea: p.sea, want: {}, layers: {}, next: 0 }; }
  }
  async function add(bed, name) {
    const l = layers[name], g = bed.layers[name] = ctx.createGain(); g.gain.value = 0;
    try {
      const b = await tape(l.file), s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = l.rate || 1;
      if (l.filter) { const f = ctx.createBiquadFilter(); [f.type, f.frequency.value] = l.filter; f.gain.value = l.filter[2] || 0; s.connect(f); f.connect(g); } else s.connect(g);
      g.connect(bed.out); s.start(0, random() * b.duration); g.gain.setTargetAtTime(bed.want[name] || 0, ctx.currentTime, .5);
    } catch { delete bed.layers[name]; }
  }
  // What each place sounds like right now. sun in degrees, rising: the sun is on its way up.
  function mix({ sun, rising, weather }) {
    const k = weather ? Weather.kind(weather.code) : 'dry', wet = k === 'rain' || k === 'storm' ? Weather.power(weather.code, weather.rain) : 0, quiet = wet ? .22 : k === 'snow' ? 0 : 1, blow = weather ? weather.wind : 8;
    const night = clamp((-sun - 4) / 5), dawn = rising && sun > -6 ? min(1, (sun + 6) / 5) * clamp((34 - sun) / 14) : 0, day = sun > 0 ? .4 : 0;
    return { drizzle: wet && .5 * (1 - wet * .8), rain: wet && .06 + .74 * Math.pow(clamp((wet - .1) / .75), 1.1), pour: .8 * clamp((wet - .5) / .5), crickets: .42 * night * quiet, wind: .5 * clamp((blow - 6) / 40), sea: .62 + min(.3, blow / 130), birds: .75 * max(dawn, day) * (wet ? .3 : k === 'snow' ? .2 : 1), thunder: k === 'storm' };
  }
  function set(id, place) {
    if (!beds) return; const b = beds[id], m = b.want = mix(place), t = ctx.currentTime; if (!b.sea) m.sea = 0;
    for (const n in layers) if (b.layers[n]) b.layers[n].gain.setTargetAtTime(m[n], t, .5); else if (on === id && m[n] > .01) add(b, n);
  }
  function step() {                              // thunder far away, now and then
    if (!on || !beds || ctx.state !== 'running') return; const b = beds[on], t = ctx.currentTime; if (!b.want.thunder || t < b.next) return;
    const first = !b.next; b.next = t + (first ? 3 : 18 + random() * 30); if (first) return;
    tape('thunder', true).then(d => { const s = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = .6 + random() * .5; s.buffer = d; s.playbackRate.value = .85 + random() * .3; s.connect(g); g.connect(b.out); s.start(); }).catch(() => {});
  }
  const gain = () => loud * loud * 1.1;          // ears hear in steps, so the slider is squared
  function volume(v) { loud = clamp(v); if (master) master.gain.setTargetAtTime(gain(), ctx.currentTime, .04); }
  async function play(id, all) {                 // id: a place, or null for silence
    if (!ctx) { if (!id) return; places = all; start(); }
    on = id; if (on) await ctx.resume(); const t = ctx.currentTime;
    for (const k in beds) { const g = beds[k].out.gain; g.cancelScheduledValues(t); g.setTargetAtTime(k === on ? 1 : 0, t, k === on ? .45 : .18); }
    if (!on) setTimeout(() => { if (!on) ctx.suspend(); }, 1200);
  }
  const rest = hidden => { if (ctx && on) hidden ? ctx.suspend() : ctx.resume(); };
  return { play, volume, set, step, rest, mix, get on() { return on; }, get graph() { return { ctx, master, beds }; } };
})();
