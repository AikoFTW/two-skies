# Two skies

Her sky in Morocco and his in Washington, side by side, live. The sun, the moon's shape and the stars are calculated for each place, and the page says when both can see the moon at the same time. Slide to move through the day.

![Preview](public/img/preview.jpg)

```bash
npm install
npm start               # http://localhost:3335
```

`npm run dev` restarts on changes, `npm test` checks the server, `npm run build` writes `dist/skies.html`, the whole page in one file.

- `config.js`: the two places, rounded to about 10 km so the page never shows an address
- `public/js/sky.js`: sky colour from sunlight scattering through air
- `public/js/land.js`: the two landscapes
- `public/js/main.js`: sun, moon, stars, clocks and the slider

Her clock is set to GMT directly, because Morocco left GMT+1 on 20 September 2026 and older phones still show the old time. No database, no API keys. `PORT` (3335) and `HOST` can be set in the environment.

Uses [astronomy-engine](https://github.com/cosinekitty/astronomy) (MIT), star positions from [d3-celestial](https://github.com/ofrohn/d3-celestial) (BSD), [GSAP](https://gsap.com) and Amiri (SIL Open Font License).
