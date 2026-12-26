# Two skies

Her sky in Morocco and his in Washington, side by side, live. The sun, the moon's shape and the stars are calculated for each place, and the page says when both can see the moon at the same time. If it rains in one place, it rains on that side: the clouds, rain, snow, fog, wind and temperature are the real ones. Slide to move through the day, 12 hours back or ahead.

Each sky has a sound button: crickets at night, birds in the morning, rain when it rains, wind, and the ocean on her side. One place plays at a time, with a volume slider that remembers its setting.

![Preview](public/img/preview.jpg)

```bash
npm install
npm start               # http://localhost:3335
```

`npm run dev` restarts on changes, `npm test` checks the server, `npm run build` writes `dist/skies.html`, the whole page in one file (sounds yes, live weather no: that needs the server).

- `config.js`: the two places, rounded to about 10 km so the page never shows an address
- `weather.js`: asks [Open-Meteo](https://open-meteo.com/) at most once every 2 minutes and shares the answer with everyone. If it can't be reached, the page simply shows a clear sky without a temperature
- `public/js/clouds.js`: clouds, rain, snow, fog and lightning
- `public/js/sound.js`: plays the recordings in `public/sounds`, mixed for the hour and the weather, and downloads one only when it is needed
- `public/js/sky.js`: sky colour from sunlight scattering through air
- `public/js/land.js`: the two landscapes
- `public/js/main.js`: sun, moon, stars, clocks and the slider

Her clock is set to GMT directly, because Morocco left GMT+1 on 20 September 2026 and older phones still show the old time. No database, no API keys. `PORT` (3335) and `HOST` can be set in the environment.

Weather data by [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0, free for non-commercial use). Uses [astronomy-engine](https://github.com/cosinekitty/astronomy) (MIT), star positions from [d3-celestial](https://github.com/ofrohn/d3-celestial) (BSD), [GSAP](https://gsap.com) and Amiri (SIL Open Font License).

Sounds, trimmed, filtered and levelled for this page: [waves](https://freesound.org/people/Luftrum/sounds/48412/) by Luftrum (CC BY 4.0), [rain and thunder](https://freesound.org/people/alex36917/sounds/524605/) by alex36917 (CC BY 4.0), [crickets](https://soundbible.com/2083-Crickets-Chirping-At-Night.html) by Lisa Redfern (public domain), [birds](https://freesound.org/people/kvgarlic/sounds/156826/) by kvgarlic (CC0) and [wind](https://freesound.org/people/felix.blume/sounds/217506/) by felix.blume (CC0), found through [Blanket](https://github.com/rafaelmardojai/blanket).
