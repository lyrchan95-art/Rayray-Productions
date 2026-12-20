// The Wandering Hearth doesn't only walk across country, it walks across time.
// Each era recolours the sky, sun, fog and land, and raises its own landmarks outside the windows.
// Turning the brass Era Dial in the kitchen sends the house striding into the next one.

export const ERAS = [
  {
    key: 'stones', name: 'The Age of Standing Stones', year: 'c. 3000 BC · a misty dawn',
    skyTop: 0x5d6f9a, skyHorizon: 0xf2c6a0, skyBottom: 0xb9a89a, stars: 0.15,
    sunColor: 0xffc49a, sunIntensity: 2.4, sunElev: 0.16, sunAz: -0.25,
    hemiSky: 0xb9c3dc, hemiGround: 0x5a4a3a, hemiIntensity: 0.80,
    fogColor: 0xd9c0aa, fogDensity: 0.0016,
    land: [0x6a7a48, 0x8a9258, 0xa8a080], tree: 0x2f4a32, accent: 0x8a8378,
    fill: 1.0, exposure: 1.0, mountains: 0x7c7f98,
  },
  {
    key: 'banners', name: 'The Age of Banners', year: 'AD 1240 · a bright spring morning',
    skyTop: 0x2f6fc0, skyHorizon: 0xbfd8ee, skyBottom: 0x9db0a0, stars: 0,
    sunColor: 0xfff1d8, sunIntensity: 3.4, sunElev: 0.42, sunAz: -0.1,
    hemiSky: 0xcfe2ff, hemiGround: 0x6b6a3e, hemiIntensity: 1.09,
    fogColor: 0xc4d6e4, fogDensity: 0.0009,
    land: [0x5f8a3a, 0x86a34c, 0xa8a878], tree: 0x3f6b2e, accent: 0xb0a48e,
    fill: 0.6, exposure: 1.0, mountains: 0x8296b8,
  },
  {
    key: 'mills', name: 'The Age of Sails and Mills', year: 'AD 1650 · a long golden afternoon',
    skyTop: 0x4a78b0, skyHorizon: 0xf4d8a0, skyBottom: 0xc8b088, stars: 0,
    sunColor: 0xffd59a, sunIntensity: 3.2, sunElev: 0.26, sunAz: 0.05,
    hemiSky: 0xd8dcef, hemiGround: 0x7a6640, hemiIntensity: 0.94,
    fogColor: 0xe6d2a8, fogDensity: 0.0011,
    land: [0x8a9a42, 0xb8a850, 0xc8b47a], tree: 0x55702e, accent: 0xd8cbb0,
    fill: 0.7, exposure: 1.0, mountains: 0x9a98a8,
  },
  {
    key: 'steam', name: 'The Age of Steam', year: 'AD 1888 · an amber, smoke-hazed dusk',
    skyTop: 0x3a3458, skyHorizon: 0xe08a4c, skyBottom: 0x6a4a3a, stars: 0.05,
    sunColor: 0xff9a58, sunIntensity: 2.2, sunElev: 0.08, sunAz: 0.15,
    hemiSky: 0x9a88a8, hemiGround: 0x3e3028, hemiIntensity: 0.72,
    fogColor: 0xb07a5a, fogDensity: 0.0019,
    land: [0x5e5a3a, 0x7a6a46, 0x8a7a66], tree: 0x3a3a26, accent: 0x6a4a3a,
    fill: 1.3, exposure: 1.05, mountains: 0x5a4a5a,
  },
  {
    key: 'lanterns', name: 'The Age of Lanterns', year: 'AD 2140 · a clear night of floating lights',
    skyTop: 0x060a22, skyHorizon: 0x2a3466, skyBottom: 0x10142a, stars: 1,
    sunColor: 0x9fb4ff, sunIntensity: 0.7, sunElev: 0.5, sunAz: -0.35,
    hemiSky: 0x3a4a8a, hemiGround: 0x141820, hemiIntensity: 0.51,
    fogColor: 0x1a2244, fogDensity: 0.0012,
    land: [0x1a2a2a, 0x24383a, 0x3a4a5a], tree: 0x142824, accent: 0xffc870,
    fill: 1.8, exposure: 1.15, mountains: 0x1c2448,
  },
];

export const TIME_MIST = 0xe8dcf4;   // the shimmering haze the house walks through between ages
