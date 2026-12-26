'use strict';
module.exports = {
  port: Number(process.env.PORT) || 3335,
  host: process.env.HOST || '0.0.0.0',
  // Rounded to about 10 km on purpose: the sky is the same, and the page never gives away an address.
  skies: {
    hers: { lat: 32.6, lon: -9.2, title: 'عندك فالمغرب', land: 'morocco', sea: true, offset: 0 },                      // Morocco: GMT all year since 20 September 2026
    his: { lat: 47.9, lon: -122.2, title: 'عندي فواشنطن', land: 'washington', zone: 'America/Los_Angeles' }
  }
};
