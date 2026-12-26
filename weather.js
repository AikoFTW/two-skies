'use strict';
// The real weather in both places, from Open-Meteo (free, no key). Asked for once every 2 minutes at most, however many people look.
const FIELDS = ['temperature_2m', 'weather_code', 'cloud_cover', 'precipitation', 'snowfall', 'wind_speed_10m', 'wind_direction_10m'], KEEP = 2 * 60e3 - 5e3, OLD = 3 * 3600e3;
const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const pick = (o, i) => { const v = FIELDS.map(f => num(i === undefined ? o[f] : o[f][i])); return { t: v[0], code: v[1], cloud: v[2], rain: v[3], snow: v[4], wind: v[5], dir: v[6] }; };

module.exports = skies => {
  const ids = Object.keys(skies), list = k => ids.map(id => skies[id][k]).join(',');
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${list('lat')}&longitude=${list('lon')}&current=${FIELDS}&hourly=${FIELDS}&past_hours=13&forecast_hours=14&timeformat=unixtime&timezone=GMT`;
  let saved = null, savedAt = 0, triedAt = 0, asking = null;
  async function ask() {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) }); if (!res.ok) throw new Error(`Open-Meteo answered ${res.status}`);
    const all = [].concat(await res.json()); if (all.length !== ids.length) throw new Error('Open-Meteo sent an unexpected answer');
    return Object.fromEntries(all.map((p, i) => [ids[i], { now: { at: p.current.time * 1000, ...pick(p.current) }, hours: p.hourly.time.map((at, k) => ({ at: at * 1000, ...pick(p.hourly, k) })) }]));
  }
  return async () => {
    const now = Date.now();
    if (now - savedAt > KEEP && now - triedAt > 50e3 && !asking) {
      triedAt = now; asking = ask().then(w => { saved = w; savedAt = Date.now(); }).catch(e => console.error('Weather:', e.message)).finally(() => { asking = null; });
    }
    if (asking) await asking;                                   // whoever asks gets the fresh answer, not the one before
    return saved && now - savedAt < OLD ? saved : null;          // a little old is fine, very old is not
  };
};
