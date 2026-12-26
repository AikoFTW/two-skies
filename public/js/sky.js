'use strict';
// The colour of the sky, worked out the way it happens: sunlight scattered by air, haze and ozone.
const Sky = (() => {
  const RE = 6360, RT = 6440, HR = 8, HM = 1.2, { exp, sqrt, cos, sin, max, min, PI, abs, pow } = Math;
  const BR = [5.8e-3, 13.5e-3, 33.1e-3], BM = 5e-3, BO = [.65e-3, 1.88e-3, .085e-3];
  const far = (r, mu, R) => { const b = r * mu, d = b * b - r * r + R * R; return d < 0 ? -1 : -b + sqrt(d); };
  const depths = h => [exp(-h / HR), exp(-h / HM), max(0, 1 - abs(h - 25) / 15)];
  // How much sunlight is left at height h when the sun stands at mu. One table, made once.
  const NH = 40, NM = 160, table = new Float32Array(NH * NM * 3), MU0 = -.35;
  for (let i = 0; i < NH; i++) for (let j = 0; j < NM; j++) {
    const r = RE + 80 * pow(i / (NH - 1), 2) + .01, mu = MU0 + (1 - MU0) * j / (NM - 1), b = r * mu, ground = mu < 0 && r * r * (1 - mu * mu) < RE * RE;
    let d = [0, 0, 0]; const L = far(r, mu, RT), n = 40;
    if (!ground) for (let k = 0; k < n; k++) { const t = (k + .5) / n * L, q = depths(sqrt(r * r + t * t + 2 * b * t) - RE); for (let c = 0; c < 3; c++) d[c] += q[c] * L / n; }
    for (let c = 0; c < 3; c++) table[(i * NM + j) * 3 + c] = ground ? 0 : exp(-(BR[c] * d[0] + BM * 1.1 * d[1] + BO[c] * d[2]));
  }
  const light = (h, mu, c) => {
    const y = sqrt(max(0, h) / 80) * (NH - 1), x = (max(MU0, mu) - MU0) / (1 - MU0) * (NM - 1), i = min(NH - 2, y | 0), j = min(NM - 2, x | 0), a = y - i, b = x - j, T = (i, j) => table[(i * NM + j) * 3 + c];
    return (T(i, j) * (1 - b) + T(i, j + 1) * b) * (1 - a) + (T(i + 1, j) * (1 - b) + T(i + 1, j + 1) * b) * a;
  };
  const dir = (az, alt) => [cos(alt) * sin(az), sin(alt), cos(alt) * cos(az)];
  function scatter(v, s, out, power) {
    const r = RE + .05, mu = max(v[1], .004), L = far(r, mu, RT), n = 14, nu = v[0] * s[0] + v[1] * s[1] + v[2] * s[2], g = .76;
    const pr = 3 / (16 * PI) * (1 + nu * nu), pm = 3 / (8 * PI) * (1 - g * g) * (1 + nu * nu) / ((2 + g * g) * pow(1 + g * g - 2 * g * nu, 1.5)); let d0 = 0, d1 = 0, d2 = 0, prev = 0;
    for (let k = 0; k < n; k++) {
      const t = L * pow((k + 1) / n, 2), dt = t - prev, m = (t + prev) / 2; prev = t;
      const R = sqrt(r * r + m * m + 2 * r * mu * m), h = R - RE, q = depths(h), ms = (r * s[1] + m * nu) / R; d0 += q[0] * dt; d1 += q[1] * dt; d2 += q[2] * dt;
      for (let c = 0; c < 3; c++) {
        const T = exp(-(BR[c] * (d0 - q[0] * dt / 2) + BM * 1.1 * (d1 - q[1] * dt / 2) + BO[c] * (d2 - q[2] * dt / 2))), S = light(h, ms, c), soft = light(h, min(1, ms + .13), c) * .055;   // soft: light that bounced twice
        out[c] += power * dt * T * (q[0] * BR[c] * (pr * S + soft) + q[1] * BM * (pm * S + soft * .6));
      }
    }
  }
  // Paints a small picture of the whole sky. The page stretches it smoothly.
  function paint(ctx, w, h, sun, moon, moonlight, place) {
    const img = ctx.createImageData(w, h), S = dir(sun.az, sun.alt), M = dir(moon.az, moon.alt), deg = sun.alt * 180 / PI;
    const night = min(1, max(0, (-deg - 4) / 11)), px = new Float32Array(w * h * 3); let sum = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const p = place((x + .5) / w, (y + .5) / h), v = dir(p.az, max(0, p.alt)), o = [0, 0, 0]; scatter(v, S, o, 20);
      if (moonlight > 0 && night > 0) scatter(v, M, o, .012 * moonlight * night);
      const up = max(0, sin(p.alt)); o[0] += night * (.0035 - .0018 * up); o[1] += night * (.0062 - .0032 * up); o[2] += night * (.0150 - .0060 * up);
      px.set(o, (y * w + x) * 3); sum += .3 * o[0] + .55 * o[1] + .15 * o[2];
    }
    const low = exp(-pow((deg + 1.5) / 7, 2)); const mean = sum / (w * h), want = .36 * pow(min(1, max(.0, (deg + 13) / 20)), 1.5) + .021 + .012 * moonlight * night, k = want / (mean + .0004) * .92;       // the eye opens up as it gets dark
    for (let i = 0; i < w * h; i++) { const o = [0, 1, 2].map(c => 1 - exp(-px[i * 3 + c] * k * 1.35)), l = .3 * o[0] + .55 * o[1] + .15 * o[2];
      // near sunrise and sunset: light bounced many times turns the high sky blue-violet and the horizon orange to rose
      const warm = min(1, max(0, (o[0] - o[2]) / (l + .001) * 1.1)), cool = low * (1 - warm) * .72, hot = low * warm * .85, near = min(1, ((i / w | 0) + .5) / h), rose = max(0, 1 - abs(near - .72) / .22) * low * .5;
      const blue = [.62 + rose * .75, .88 - rose * .12, 1.75], fire = [1.62, .74, .28]; for (let c = 0; c < 3; c++) o[c] = o[c] * (1 - cool - hot) + l * 1.12 * (blue[c] * cool + fire[c] * hot);
      for (let c = 0; c < 3; c++) img.data[i * 4 + c] = 255 * pow(min(1, max(0, l + (o[c] - l) * (1.75 - .55 * low))), 1 / 2.2); img.data[i * 4 + 3] = 255; }
    ctx.putImageData(img, 0, 0);
    const at = (x, y) => { const i = (min(h - 1, y * h | 0) * w + (x * w | 0)) * 4; return [img.data[i], img.data[i + 1], img.data[i + 2]]; };
    return { at, sunlight: c => light(.05, S[1], c), deg };
  }
  return { paint };
})();
