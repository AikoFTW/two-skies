'use strict';
// The ground under each sky, drawn once as shapes. main.js colours them from the light of the moment.
const Land = (() => {
  const seeded = s => () => { s = s * 16807 % 2147483647; return s / 2147483647; };
  // A mountain line made of a few sizes of ridges.
  function ridge(w, base, tall, seed, sharp) {
    const r = seeded(seed), waves = Array.from({ length: 6 }, (_, i) => [(1.3 + r()) * Math.pow(1.9, i), r() * 9, Math.pow(sharp, i)]), p = new Path2D(); p.moveTo(-5, base + 900);
    for (let x = -5; x <= w + 5; x += 2) { let y = 0, a = 0; for (const [f, o, k] of waves) { y += (1 - Math.abs(Math.sin(x / w * f * 1.6 + o))) * k; a += k; } p.lineTo(x, base - y / a * tall); }
    p.lineTo(w + 5, base + 900); p.closePath(); return p;
  }
  function fir(p, x, y, h, r) {
    const tiers = 7 + (r() * 3 | 0), wide = h * (.17 + r() * .05); p.moveTo(x, y - h);
    for (const s of [1, -1]) for (let i = 0; i < tiers; i++) {
      const k = s > 0 ? i + 1 : tiers - i, t = k / tiers, half = wide * Math.pow(t, .85) * (.88 + r() * .24), Y = y - h + h * .95 * t;
      if (s > 0) { p.lineTo(x + half, Y); p.lineTo(x + half * .52, Y - h * .018); } else { p.lineTo(x - half * .52, Y - h * .018); p.lineTo(x - half, Y); }
    }
    p.closePath();
  }
  function palm(p, x, y, h, r) {
    const lean = (r() - .5) * h * .22, tx = x + lean, ty = y - h, t = h * .022;
    p.moveTo(x - t * 1.5, y); p.quadraticCurveTo(x + lean * .2 - t, y - h * .55, tx - t * .7, ty); p.lineTo(tx + t * .7, ty); p.quadraticCurveTo(x + lean * .2 + t, y - h * .55, x + t * 1.5, y); p.closePath();
    for (let i = 0; i < 13; i++) {
      const a = -Math.PI * (.02 + .96 * i / 12) + (r() - .5) * .1, L = h * (.34 + r() * .07), ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * .62 + L * .42 * Math.abs(Math.cos(a)), mx = tx + Math.cos(a) * L * .55, my = ty + Math.sin(a) * L * .8;
      p.moveTo(tx, ty); p.quadraticCurveTo(mx, my - L * .07, ex, ey); p.quadraticCurveTo(mx, my + L * .10, tx, ty + t); p.closePath();
    }
  }
  // Mount Rainier, which really is to the south of him.
  function rainier(w, g, u) {
    const p = new Path2D(), x = w * .445, H = u * .165, side = u * .42; p.moveTo(x - side, g + 40);
    p.bezierCurveTo(x - side * .55, g - H * .10, x - side * .22, g - H * .55, x - side * .085, g - H * .93); p.lineTo(x - side * .05, g - H * .965); p.lineTo(x - side * .02, g - H * .955); p.lineTo(x + side * .015, g - H); p.lineTo(x + side * .06, g - H * .96); p.lineTo(x + side * .09, g - H * .90);
    p.bezierCurveTo(x + side * .24, g - H * .52, x + side * .55, g - H * .08, x + side, g + 40); p.closePath();
    const cut = new Path2D(), r = seeded(19); cut.moveTo(x - side, g - H * 1.2); cut.lineTo(x + side, g - H * 1.2); for (let i = 24; i >= 0; i--) { const t = i / 24 * 2 - 1; cut.lineTo(x + t * side * .62, g - H * (.36 + (i % 2 ? .20 : -.02) + r() * .08)); } cut.closePath();
    return { peak: p, snow: cut };
  }
  function washington(w, h, g) {      // g: where the ground begins
    const r = seeded(41), u = Math.min(w, h * 1.3), back = new Path2D(), front = new Path2D(), lights = [], house = new Path2D();
    for (let x = -10; x < w + 20; x += u * .026) fir(back, x + r() * 8, g + u * .05, u * (.07 + r() * .05), r); back.rect(-5, g + u * .03, w + 10, h);
    const hx = w * .16, s = u * .085, hy = g + u * .088;                                                              // one small house with its lights on
    house.rect(hx, hy - s * .62, s * 1.5, s * .7); house.moveTo(hx - s * .15, hy - s * .6); house.lineTo(hx + s * .75, hy - s * 1.15); house.lineTo(hx + s * 1.65, hy - s * .6); house.closePath(); house.rect(hx + s * 1.1, hy - s * 1.15, s * .16, s * .4);
    lights.push([hx + s * .22, hy - s * .42, s * .26, s * .27], [hx + s * .98, hy - s * .42, s * .26, s * .27]);
    for (let x = -10; x < w + 30; x += u * (.03 + r() * .035)) { const near = Math.abs(x - hx - s * .75) < s * 1.35; if (!near) { const mid = Math.abs(x / w - .5) * 2; fir(front, x, g + u * .11, u * (.10 + r() * .06 + mid * .09), r); } }
    front.rect(-5, g + u * .085, w + 10, h);
    return { layers: [rainier(w, g, u).peak, ridge(w, g + u * .03, u * .10, 77, .55), back, front], house, lights, snow: rainier(w, g, u).snow };
  }
  function morocco(w, h, g) {
    const r = seeded(97), u = Math.min(w, h * 1.3), town = new Path2D(), front = new Path2D(), lights = [], glow = [];
    const block = (p, x, y, bw, bh) => { p.rect(x, y - bh, bw, bh + h); for (let k = 0; k * u * .012 < bw - 1; k += 2) p.rect(x + k * u * .012, y - bh - u * .006, u * .008, u * .008); };
    for (let x = -10; x < w + 10;) { const bw = u * (.05 + r() * .06), bh = u * (.02 + r() * .055); block(town, x, g + u * .05, bw, bh); if (r() < .6) lights.push([x + bw * (.25 + r() * .4), g + u * .05 - bh * .62, u * .0085, u * .013]); x += bw * .96; }
    const mx = w * .66, mw = u * .052, mh = u * .20, my = g + u * .05;                                                  // a square minaret with its lantern
    town.rect(mx, my - mh, mw, mh + h); for (let k = 0; k < 4; k++) town.rect(mx + mw * (k * .29 - .005), my - mh - u * .009, mw * .17, u * .012);
    town.rect(mx + mw * .27, my - mh - u * .045, mw * .46, u * .05); town.moveTo(mx + mw * .27, my - mh - u * .044); town.quadraticCurveTo(mx + mw * .5, my - mh - u * .085, mx + mw * .73, my - mh - u * .044); town.rect(mx + mw * .5 - u * .0015, my - mh - u * .087, u * .003, u * .03);
    lights.push([mx + mw * .38, my - mh * .78, mw * .24, u * .028]);
    for (let x = -10; x < w + 10;) { const bw = u * (.10 + r() * .10), bh = u * (.0 + r() * .045), y = g + u * .115; block(front, x, y, bw, bh); if (r() < .75) lights.push([x + bw * (.2 + r() * .5), y + u * .006 - bh * .45, u * .013, u * .021, 1]); x += bw * .97; }
    for (const [x, k] of [[.10, .30], [.165, .22], [.90, .27], [.40, .17]]) palm(front, w * x, g + u * .13, u * k, r);
    return { layers: [ridge(w, g + u * .02, u * .085, 5, .42), ridge(w, g + u * .03, u * .05, 61, .5), town, front], lights };
  }
  return { washington, morocco };
})();
