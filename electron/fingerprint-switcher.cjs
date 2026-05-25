/**
 * FingerprintSwitcher (CommonJS) — ОБНОВЛЁННАЯ ВЕРСИЯ
 *
 * Подмена: Canvas, WebGL, Audio, User-Agent, userAgentData (Client Hints),
 *          Platform, Screen, Timezone, WebRTC, Plugins, Fonts, Touch
 *
 * Поддержка: Chrome, Firefox, Edge, Safari (+iOS Chrome)
 *            Windows 10/11, macOS Sonoma/Sequoia, Linux, Android 13/14, iOS 17/18
 *            Desktop + Mobile (с touch-эмуляцией)
 *
 * Все генерируемые версии — актуальные (Chrome 128-131, Firefox 131-133,
 * Edge 128-131, Safari 17.5-18.1). Профили проходят валидацию WhatIsMyBrowser
 * как "valid", а не "outdated".
 */

// ============================================================
// ПУЛЫ АКТУАЛЬНЫХ ВЕРСИЙ (обновлять примерно раз в 3-6 месяцев)
// ============================================================
const VERSIONS = {
  ChromeDesktop:   ['131.0.0.0', '130.0.0.0', '129.0.0.0', '128.0.0.0'],
  ChromeAndroid:   ['131.0.6778.135', '130.0.6723.102', '129.0.6668.100'],
  ChromeIOS:       ['131.0.6778.134', '130.0.6723.102'],
  EdgeDesktop:     ['131.0.2903.86', '130.0.2849.80', '129.0.2792.79'],
  FirefoxDesktop:  ['133.0', '132.0.2', '131.0.3', '130.0.1'],
  FirefoxAndroid:  ['133.0', '132.0', '131.0'],
  SafariMac:       ['18.1.1', '18.0.1', '17.6'],
  SafariIOS:       ['18.1.1', '18.0.1', '17.6.1'],
};

const WINDOWS = [
  { osVersion: '10', uaToken: 'Windows NT 10.0; Win64; x64', secCh: '10.0.0' },
  { osVersion: '11', uaToken: 'Windows NT 10.0; Win64; x64', secCh: '15.0.0' }, // Win11 в UA = NT 10.0
];

const MACOS = [
  { osVersion: 'Sonoma 14',  uaToken: 'Macintosh; Intel Mac OS X 10_15_7', secCh: '14.7.0' },
  { osVersion: 'Sequoia 15', uaToken: 'Macintosh; Intel Mac OS X 10_15_7', secCh: '15.1.0' },
];

const LINUX = [
  { osVersion: '', uaToken: 'X11; Linux x86_64', secCh: '6.5.0' },
  { osVersion: '', uaToken: 'X11; Ubuntu; Linux x86_64', secCh: '6.5.0' },
];

const ANDROID_DEVICES = [
  { device: 'Pixel 8',          androidVersion: '14', secCh: '14.0.0', dpr: 2.625, w: 412, h: 915 },
  { device: 'Pixel 7',          androidVersion: '14', secCh: '14.0.0', dpr: 2.625, w: 412, h: 915 },
  { device: 'Pixel 7a',         androidVersion: '14', secCh: '14.0.0', dpr: 2.625, w: 412, h: 915 },
  { device: 'SM-S928B',         androidVersion: '14', secCh: '14.0.0', dpr: 3,     w: 384, h: 832 }, // Galaxy S24 Ultra
  { device: 'SM-S921B',         androidVersion: '14', secCh: '14.0.0', dpr: 3,     w: 360, h: 780 }, // Galaxy S24
  { device: 'SM-S918B',         androidVersion: '13', secCh: '13.0.0', dpr: 3,     w: 384, h: 824 }, // Galaxy S23 Ultra
  { device: 'CPH2451',          androidVersion: '14', secCh: '14.0.0', dpr: 3,     w: 412, h: 868 }, // OnePlus 11
  { device: 'M2101K6G',         androidVersion: '13', secCh: '13.0.0', dpr: 2.75,  w: 393, h: 851 }, // Xiaomi
];

const IOS_DEVICES = [
  // iPhone — UA всегда содержит "iPhone", модель не раскрывается. CSS-резолюции:
  { device: 'iPhone 16 Pro Max', iosVersion: '18',   secCh: '18.1.0', dpr: 3, w: 440, h: 956 },
  { device: 'iPhone 16',         iosVersion: '18',   secCh: '18.1.0', dpr: 3, w: 393, h: 852 },
  { device: 'iPhone 15 Pro Max', iosVersion: '17',   secCh: '17.6.0', dpr: 3, w: 430, h: 932 },
  { device: 'iPhone 15',         iosVersion: '17',   secCh: '17.6.0', dpr: 3, w: 393, h: 852 },
  { device: 'iPhone 14 Pro',     iosVersion: '17',   secCh: '17.6.0', dpr: 3, w: 393, h: 852 },
  { device: 'iPhone 14',         iosVersion: '17',   secCh: '17.6.0', dpr: 3, w: 390, h: 844 },
];

const DESKTOP_RESOLUTIONS = [
  { width: 1920, height: 1080, dpr: 1 },
  { width: 2560, height: 1440, dpr: 1 },
  { width: 1920, height: 1200, dpr: 1 },
  { width: 1366, height: 768,  dpr: 1 },
  { width: 1536, height: 864,  dpr: 1.25 },
  { width: 2560, height: 1600, dpr: 2 },  // Retina
  { width: 3840, height: 2160, dpr: 2 },  // 4K
];

const WEBGL_DESKTOP_WIN = [
  { vendor: 'Google Inc. (NVIDIA)', renderer: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Direct3D11 vs_5_0 ps_5_0)', unmasked: 'NVIDIA Corporation' },
  { vendor: 'Google Inc. (NVIDIA)', renderer: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Direct3D11 vs_5_0 ps_5_0)', unmasked: 'NVIDIA Corporation' },
  { vendor: 'Google Inc. (NVIDIA)', renderer: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0)', unmasked: 'NVIDIA Corporation' },
  { vendor: 'Google Inc. (Intel)',  renderer: 'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11 vs_5_0 ps_5_0)', unmasked: 'Intel' },
  { vendor: 'Google Inc. (Intel)',  renderer: 'ANGLE (Intel, Intel(R) UHD Graphics 770 Direct3D11 vs_5_0 ps_5_0)', unmasked: 'Intel' },
  { vendor: 'Google Inc. (AMD)',    renderer: 'ANGLE (AMD, AMD Radeon RX 7700 XT Direct3D11 vs_5_0 ps_5_0)', unmasked: 'ATI Technologies Inc.' },
  { vendor: 'Google Inc. (AMD)',    renderer: 'ANGLE (AMD, AMD Radeon RX 6700 XT Direct3D11 vs_5_0 ps_5_0)', unmasked: 'ATI Technologies Inc.' },
];

const WEBGL_MAC = [
  { vendor: 'Apple Inc.',     renderer: 'Apple M3', unmasked: 'Apple' },
  { vendor: 'Apple Inc.',     renderer: 'Apple M2 Pro', unmasked: 'Apple' },
  { vendor: 'Apple Inc.',     renderer: 'Apple M2', unmasked: 'Apple' },
  { vendor: 'Apple Inc.',     renderer: 'Apple M1', unmasked: 'Apple' },
  { vendor: 'Google Inc. (Intel)', renderer: 'ANGLE (Intel, Intel(R) Iris(TM) Plus Graphics OpenGL Engine, OpenGL 4.1)', unmasked: 'Intel Inc.' },
];

const WEBGL_LINUX = [
  { vendor: 'Google Inc. (Intel)', renderer: 'Mesa Intel(R) UHD Graphics 770 (ADL-S GT1)', unmasked: 'Intel' },
  { vendor: 'Google Inc. (NVIDIA)', renderer: 'NVIDIA GeForce RTX 3060/PCIe/SSE2', unmasked: 'NVIDIA Corporation' },
  { vendor: 'Google Inc. (AMD)',   renderer: 'AMD Radeon RX 6700 XT (RADV NAVI22)', unmasked: 'AMD' },
];

const WEBGL_ANDROID = [
  { vendor: 'Qualcomm', renderer: 'Adreno (TM) 750', unmasked: 'Qualcomm' },
  { vendor: 'Qualcomm', renderer: 'Adreno (TM) 740', unmasked: 'Qualcomm' },
  { vendor: 'Qualcomm', renderer: 'Adreno (TM) 730', unmasked: 'Qualcomm' },
  { vendor: 'ARM',      renderer: 'Mali-G715',  unmasked: 'ARM' },
  { vendor: 'ARM',      renderer: 'Mali-G710',  unmasked: 'ARM' },
];

const WEBGL_IOS = [
  { vendor: 'Apple Inc.', renderer: 'Apple GPU', unmasked: 'Apple Inc.' },
];

const TIMEZONES = [
  'Europe/Moscow', 'Europe/Kiev', 'Europe/Minsk', 'Europe/Berlin',
  'Europe/London', 'Europe/Paris', 'Europe/Amsterdam', 'Europe/Warsaw',
  'America/New_York', 'America/Los_Angeles', 'America/Chicago',
  'Asia/Tokyo', 'Asia/Shanghai', 'Asia/Dubai', 'Asia/Singapore',
  'Australia/Sydney',
];

const LANGUAGE_PROFILES = [
  { languages: ['ru-RU', 'ru', 'en-US', 'en'], acceptLanguage: 'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7' },
  { languages: ['en-US', 'en'],                acceptLanguage: 'en-US,en;q=0.9' },
  { languages: ['en-GB', 'en'],                acceptLanguage: 'en-GB,en;q=0.9' },
  { languages: ['de-DE', 'de', 'en'],          acceptLanguage: 'de-DE,de;q=0.9,en;q=0.8' },
  { languages: ['fr-FR', 'fr', 'en'],          acceptLanguage: 'fr-FR,fr;q=0.9,en;q=0.8' },
  { languages: ['es-ES', 'es', 'en'],          acceptLanguage: 'es-ES,es;q=0.9,en;q=0.8' },
];

// Десктопные плагины (Chrome/Edge на Windows/Mac/Linux)
const DESKTOP_PLUGINS = [
  { name: 'PDF Viewer',                description: 'Portable Document Format', filename: 'internal-pdf-viewer', mimeTypes: ['application/pdf', 'text/pdf'] },
  { name: 'Chrome PDF Viewer',         description: 'Portable Document Format', filename: 'internal-pdf-viewer', mimeTypes: ['application/pdf'] },
  { name: 'Chromium PDF Viewer',       description: 'Portable Document Format', filename: 'internal-pdf-viewer', mimeTypes: ['application/pdf'] },
  { name: 'Microsoft Edge PDF Viewer', description: 'Portable Document Format', filename: 'internal-pdf-viewer', mimeTypes: ['application/pdf'] },
  { name: 'WebKit built-in PDF',       description: 'Portable Document Format', filename: 'internal-pdf-viewer', mimeTypes: ['application/pdf'] },
];

const DESKTOP_FONTS = [
  'Arial', 'Arial Black', 'Calibri', 'Cambria', 'Comic Sans MS', 'Consolas',
  'Courier New', 'Georgia', 'Helvetica', 'Impact', 'Lucida Console', 'Lucida Sans Unicode',
  'Palatino Linotype', 'Tahoma', 'Times New Roman', 'Trebuchet MS', 'Verdana',
  'Segoe UI', 'Segoe Print', 'MS Gothic', 'MS Mincho',
];

const MOBILE_FONTS = ['Helvetica', 'Helvetica Neue', 'Arial', 'Times New Roman', 'Courier', 'Verdana'];

// ============================================================
// КОМБИНАЦИИ браузер × ОС (с весами популярности)
// ============================================================
const COMBOS = [
  // Desktop Windows (самые популярные)
  { browser: 'Chrome',  os: 'Windows',  isMobile: false, weight: 28 },
  { browser: 'Edge',    os: 'Windows',  isMobile: false, weight: 12 },
  { browser: 'Firefox', os: 'Windows',  isMobile: false, weight: 6 },

  // Desktop macOS
  { browser: 'Chrome',  os: 'macOS',    isMobile: false, weight: 8 },
  { browser: 'Safari',  os: 'macOS',    isMobile: false, weight: 8 },
  { browser: 'Firefox', os: 'macOS',    isMobile: false, weight: 2 },
  { browser: 'Edge',    os: 'macOS',    isMobile: false, weight: 2 },

  // Desktop Linux (редко)
  { browser: 'Chrome',  os: 'Linux',    isMobile: false, weight: 2 },
  { browser: 'Firefox', os: 'Linux',    isMobile: false, weight: 2 },

  // Mobile Android
  { browser: 'Chrome',  os: 'Android',  isMobile: true,  weight: 12 },
  { browser: 'Firefox', os: 'Android',  isMobile: true,  weight: 2 },

  // Mobile iOS (Safari доминирует)
  { browser: 'Safari',  os: 'iOS',      isMobile: true,  weight: 14 },
  { browser: 'Chrome',  os: 'iOS',      isMobile: true,  weight: 2 },
];

// ============================================================
// HELPERS
// ============================================================
function makeRng(seed) {
  if (!seed) return Math.random;
  let s = seed.split('').reduce((a, b) => ((a << 5) - a + b.charCodeAt(0)) | 0, 0) || 1;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

const pick = (arr, rng) => arr[Math.floor(rng() * arr.length)];

function pickWeighted(items, rng) {
  const total = items.reduce((sum, i) => sum + i.weight, 0);
  let r = rng() * total;
  for (const item of items) {
    r -= item.weight;
    if (r <= 0) return item;
  }
  return items[items.length - 1];
}

function buildSecChUaHeader(browser, fullVersion) {
  if (browser !== 'Chrome' && browser !== 'Edge') return null;
  const major = fullVersion.split('.')[0];
  if (browser === 'Chrome') {
    return `"Google Chrome";v="${major}", "Chromium";v="${major}", "Not_A Brand";v="24"`;
  }
  return `"Microsoft Edge";v="${major}", "Chromium";v="${major}", "Not_A Brand";v="24"`;
}

function buildUserAgentData(browser, os, isMobile, fullVersion, platformVersion) {
  if (browser !== 'Chrome' && browser !== 'Edge') return null;
  const major = fullVersion.split('.')[0];
  const brands = [
    { brand: 'Chromium', version: major },
    { brand: 'Not_A Brand', version: '24' },
  ];
  if (browser === 'Chrome') brands.push({ brand: 'Google Chrome', version: major });
  if (browser === 'Edge')   brands.push({ brand: 'Microsoft Edge', version: major });

  const fullVersionList = brands.map(b => ({
    brand: b.brand,
    version: b.brand === 'Not_A Brand' ? '24.0.0.0' : fullVersion,
  }));

  const platformName =
    os === 'Windows' ? 'Windows' :
    os === 'macOS'   ? 'macOS' :
    os === 'Linux'   ? 'Linux' :
    os === 'Android' ? 'Android' :
    os === 'iOS'     ? 'iOS' : 'Unknown';

  return {
    brands,
    fullVersionList,
    mobile: isMobile,
    platform: platformName,
    platformVersion,
    architecture: isMobile ? 'arm' : 'x86',
    bitness: '64',
    model: '',
  };
}

// ============================================================
// СБОРКА UA для конкретной комбинации
// ============================================================
function buildProfile(combo, rng) {
  const language = pick(LANGUAGE_PROFILES, rng);
  const timezone = pick(TIMEZONES, rng);

  let userAgent, platform, secChUaPlatform, platformVersion;
  let resolution, dpr;
  let webgl;
  let plugins = DESKTOP_PLUGINS.slice(0, 1 + Math.floor(rng() * 2));
  let fonts = DESKTOP_FONTS;
  let browserVersion, browserName = combo.browser;
  let maxTouchPoints = 0;
  let device = null;

  // === DESKTOP ===
  if (!combo.isMobile) {
    if (combo.os === 'Windows') {
      const win = pick(WINDOWS, rng);
      platform = 'Win32';
      secChUaPlatform = 'Windows';
      platformVersion = win.secCh;
      resolution = pick(DESKTOP_RESOLUTIONS.slice(0, 5), rng); // без 4K — реже
      dpr = resolution.dpr;
      webgl = pick(WEBGL_DESKTOP_WIN, rng);

      if (combo.browser === 'Chrome') {
        browserVersion = pick(VERSIONS.ChromeDesktop, rng);
        userAgent = `Mozilla/5.0 (${win.uaToken}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${browserVersion} Safari/537.36`;
      } else if (combo.browser === 'Edge') {
        browserVersion = pick(VERSIONS.EdgeDesktop, rng);
        userAgent = `Mozilla/5.0 (${win.uaToken}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${browserVersion} Safari/537.36 Edg/${browserVersion}`;
      } else if (combo.browser === 'Firefox') {
        browserVersion = pick(VERSIONS.FirefoxDesktop, rng);
        userAgent = `Mozilla/5.0 (${win.uaToken}; rv:${browserVersion}) Gecko/20100101 Firefox/${browserVersion}`;
        plugins = []; // Firefox не имеет PDF плагина в навигаторе таким же образом
      }

    } else if (combo.os === 'macOS') {
      const mac = pick(MACOS, rng);
      platform = 'MacIntel';
      secChUaPlatform = 'macOS';
      platformVersion = mac.secCh;
      resolution = pick([{ width: 1440, height: 900, dpr: 2 }, { width: 1680, height: 1050, dpr: 2 }, { width: 2560, height: 1600, dpr: 2 }, { width: 1920, height: 1200, dpr: 2 }], rng);
      dpr = resolution.dpr;
      webgl = pick(WEBGL_MAC, rng);

      if (combo.browser === 'Chrome') {
        browserVersion = pick(VERSIONS.ChromeDesktop, rng);
        userAgent = `Mozilla/5.0 (${mac.uaToken}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${browserVersion} Safari/537.36`;
      } else if (combo.browser === 'Edge') {
        browserVersion = pick(VERSIONS.EdgeDesktop, rng);
        userAgent = `Mozilla/5.0 (${mac.uaToken}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${browserVersion} Safari/537.36 Edg/${browserVersion}`;
      } else if (combo.browser === 'Firefox') {
        browserVersion = pick(VERSIONS.FirefoxDesktop, rng);
        userAgent = `Mozilla/5.0 (Macintosh; Intel Mac OS X 14.6; rv:${browserVersion}) Gecko/20100101 Firefox/${browserVersion}`;
        plugins = [];
      } else if (combo.browser === 'Safari') {
        browserVersion = pick(VERSIONS.SafariMac, rng);
        userAgent = `Mozilla/5.0 (${mac.uaToken}) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/${browserVersion} Safari/605.1.15`;
        plugins = [];
        fonts = MOBILE_FONTS.concat(['Apple SD Gothic Neo', 'Hiragino Sans']);
      }

    } else if (combo.os === 'Linux') {
      const lin = pick(LINUX, rng);
      platform = 'Linux x86_64';
      secChUaPlatform = 'Linux';
      platformVersion = lin.secCh;
      resolution = pick([{ width: 1920, height: 1080, dpr: 1 }, { width: 1366, height: 768, dpr: 1 }, { width: 2560, height: 1440, dpr: 1 }], rng);
      dpr = resolution.dpr;
      webgl = pick(WEBGL_LINUX, rng);

      if (combo.browser === 'Chrome') {
        browserVersion = pick(VERSIONS.ChromeDesktop, rng);
        userAgent = `Mozilla/5.0 (${lin.uaToken}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${browserVersion} Safari/537.36`;
      } else if (combo.browser === 'Firefox') {
        browserVersion = pick(VERSIONS.FirefoxDesktop, rng);
        userAgent = `Mozilla/5.0 (${lin.uaToken}; rv:${browserVersion}) Gecko/20100101 Firefox/${browserVersion}`;
        plugins = [];
      }
    }
  }
  // === MOBILE ===
  else {
    fonts = MOBILE_FONTS;
    plugins = []; // мобильные браузеры не имеют classic plugins
    maxTouchPoints = 5;

    if (combo.os === 'Android') {
      const dev = pick(ANDROID_DEVICES, rng);
      device = dev.device;
      platform = 'Linux armv8l';
      secChUaPlatform = 'Android';
      platformVersion = dev.secCh;
      resolution = { width: dev.w, height: dev.h, dpr: dev.dpr };
      dpr = dev.dpr;
      webgl = pick(WEBGL_ANDROID, rng);

      if (combo.browser === 'Chrome') {
        browserVersion = pick(VERSIONS.ChromeAndroid, rng);
        userAgent = `Mozilla/5.0 (Linux; Android ${dev.androidVersion}; ${dev.device}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${browserVersion} Mobile Safari/537.36`;
      } else if (combo.browser === 'Firefox') {
        browserVersion = pick(VERSIONS.FirefoxAndroid, rng);
        userAgent = `Mozilla/5.0 (Android ${dev.androidVersion}; Mobile; rv:${browserVersion}) Gecko/${browserVersion} Firefox/${browserVersion}`;
      }

    } else if (combo.os === 'iOS') {
      const dev = pick(IOS_DEVICES, rng);
      device = dev.device;
      platform = 'iPhone';
      secChUaPlatform = 'iOS';
      platformVersion = dev.secCh;
      resolution = { width: dev.w, height: dev.h, dpr: dev.dpr };
      dpr = dev.dpr;
      webgl = pick(WEBGL_IOS, rng);
      const iosUaVer = dev.iosVersion === '18' ? '18_1_1' : '17_6_1';

      if (combo.browser === 'Safari') {
        browserVersion = pick(VERSIONS.SafariIOS, rng);
        userAgent = `Mozilla/5.0 (iPhone; CPU iPhone OS ${iosUaVer} like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/${browserVersion} Mobile/15E148 Safari/604.1`;
      } else if (combo.browser === 'Chrome') {
        // Chrome на iOS — всё равно использует WebKit (Apple требование)
        browserVersion = pick(VERSIONS.ChromeIOS, rng);
        userAgent = `Mozilla/5.0 (iPhone; CPU iPhone OS ${iosUaVer} like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/${browserVersion} Mobile/15E148 Safari/604.1`;
      }
    }
  }

  const secChUa = buildSecChUaHeader(combo.browser, browserVersion);
  const userAgentData = buildUserAgentData(combo.browser, combo.os, combo.isMobile, browserVersion, platformVersion);

  // Hardware
  const hardware = combo.isMobile
    ? { cpuCores: pick([4, 6, 8], rng), deviceMemory: pick([4, 6, 8], rng), maxTouchPoints }
    : { cpuCores: pick([4, 8, 12, 16, 24], rng), deviceMemory: pick([8, 16, 32], rng), maxTouchPoints: 0 };

  return {
    // Идентификация (для отладки и проверки)
    browser: combo.browser,
    browserVersion,
    os: combo.os,
    isMobile: combo.isMobile,
    device,

    // Headers
    userAgent,
    secChUa,
    secChUaPlatform,
    userAgentData,
    acceptLanguage: language.acceptLanguage,

    // Navigator
    platform,
    languages: language.languages,
    timezone,

    // Screen
    screen: {
      width: resolution.width,
      height: resolution.height,
      availWidth: resolution.width,
      availHeight: resolution.height - (combo.isMobile ? 0 : 40),
      colorDepth: 24,
      pixelDepth: 24,
      devicePixelRatio: dpr,
    },

    // Hardware
    hardware,

    // Rendering
    webgl: {
      vendor: webgl.vendor,
      renderer: webgl.renderer,
      unmaskedVendor: webgl.unmasked,
      unmaskedRenderer: webgl.renderer.replace(/^ANGLE \(/, '').replace(/\)$/, ''),
    },

    // Anti-fingerprint noise
    canvas: { hash: (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2)), noise: rng() * 1.5 + 0.5 },
    audio:  { hash: (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2)), noise: rng() * 1.5 + 0.5 },

    webrtc: { localIP: '0.0.0.0', publicIP: '0.0.0.0' },
    plugins,
    fonts,
  };
}

// ============================================================
// КЛАСС
// ============================================================
class FingerprintSwitcher {
  constructor(page) {
    this.page = page;
  }

  async applyProfile(profile) {
    await Promise.all([
      this.setUserAgent(profile),
      this.setUserAgentData(profile),
      this.setPlatform(profile),
      this.setLanguages(profile),
      this.setTimezone(profile),
      this.setScreen(profile),
      this.setHardware(profile),
      this.setTouchSupport(profile),
      this.setWebGL(profile),
      this.setCanvas(profile),
      this.setAudio(profile),
      this.setWebRTC(profile),
      this.setPlugins(profile),
      this.setFonts(profile),
    ]);
  }

  async setUserAgent(profile) {
    await this.page.setUserAgent(profile.userAgent);

    const headers = {
      'Accept-Language': profile.acceptLanguage,
    };

    // Sec-CH-UA только для Chromium-браузеров (Chrome, Edge)
    if (profile.secChUa) {
      headers['Sec-CH-UA'] = profile.secChUa;
      headers['Sec-CH-UA-Mobile'] = profile.isMobile ? '?1' : '?0';
      headers['Sec-CH-UA-Platform'] = `"${profile.secChUaPlatform}"`;
    }

    await this.page.setExtraHTTPHeaders(headers);
  }

  // Подмена navigator.userAgentData (Client Hints)
  async setUserAgentData(profile) {
    if (!profile.userAgentData) return;
    await this.page.evaluateOnNewDocument((uaData) => {
      try {
        Object.defineProperty(navigator, 'userAgentData', {
          configurable: true,
          get: () => ({
            brands: uaData.brands,
            mobile: uaData.mobile,
            platform: uaData.platform,
            getHighEntropyValues(hints) {
              const result = {
                architecture: uaData.architecture,
                bitness: uaData.bitness,
                brands: uaData.brands,
                fullVersionList: uaData.fullVersionList,
                mobile: uaData.mobile,
                model: uaData.model,
                platform: uaData.platform,
                platformVersion: uaData.platformVersion,
                wow64: false,
              };
              const filtered = {};
              for (const h of (hints || [])) {
                if (h in result) filtered[h] = result[h];
              }
              return Promise.resolve(filtered);
            },
            toJSON() {
              return { brands: uaData.brands, mobile: uaData.mobile, platform: uaData.platform };
            },
          }),
        });
      } catch (e) {}
    }, profile.userAgentData);
  }

  async setPlatform(profile) {
    await this.page.evaluateOnNewDocument((platform) => {
      Object.defineProperty(navigator, 'platform', { get: () => platform });
    }, profile.platform);
  }

  async setLanguages(profile) {
    await this.page.evaluateOnNewDocument((languages) => {
      Object.defineProperty(navigator, 'languages', { get: () => languages });
      Object.defineProperty(navigator, 'language', { get: () => languages[0] });
    }, profile.languages);
  }

  async setTimezone(profile) {
    try { await this.page.emulateTimezone(profile.timezone); } catch (e) {}
    await this.page.evaluateOnNewDocument((timezone) => {
      const OrigDateTimeFormat = Intl.DateTimeFormat;
      Intl.DateTimeFormat = function (locales, options) {
        return new OrigDateTimeFormat(locales, { ...options, timeZone: timezone });
      };
      Intl.DateTimeFormat.prototype = OrigDateTimeFormat.prototype;
    }, profile.timezone);
  }

  async setScreen(profile) {
    await this.page.setViewport({
      width: profile.screen.width,
      height: profile.screen.height,
      deviceScaleFactor: profile.screen.devicePixelRatio || 1,
      isMobile: profile.isMobile || false,
      hasTouch: profile.isMobile || false,
    });

    await this.page.evaluateOnNewDocument((scr) => {
      Object.defineProperty(window.screen, 'width',       { get: () => scr.width });
      Object.defineProperty(window.screen, 'height',      { get: () => scr.height });
      Object.defineProperty(window.screen, 'availWidth',  { get: () => scr.availWidth });
      Object.defineProperty(window.screen, 'availHeight', { get: () => scr.availHeight });
      Object.defineProperty(window.screen, 'colorDepth',  { get: () => scr.colorDepth });
      Object.defineProperty(window.screen, 'pixelDepth',  { get: () => scr.pixelDepth });
      Object.defineProperty(window, 'devicePixelRatio',   { get: () => scr.devicePixelRatio });
    }, profile.screen);
  }

  async setHardware(profile) {
    await this.page.evaluateOnNewDocument((hw) => {
      Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => hw.cpuCores });
      Object.defineProperty(navigator, 'deviceMemory',        { get: () => hw.deviceMemory });
      Object.defineProperty(navigator, 'maxTouchPoints',      { get: () => hw.maxTouchPoints });
    }, profile.hardware);
  }

  // Поддержка touch для мобильных профилей
  async setTouchSupport(profile) {
    if (!profile.isMobile) return;
    await this.page.evaluateOnNewDocument(() => {
      try {
        if (!('ontouchstart' in window)) {
          Object.defineProperty(window, 'ontouchstart', { value: null, configurable: true });
        }
      } catch (e) {}
    });
  }

  async setWebGL(profile) {
    await this.page.evaluateOnNewDocument((webgl) => {
      const handler = {
        apply(target, thisArg, args) {
          const param = args[0];
          const ext = thisArg.getExtension && thisArg.getExtension('WEBGL_debug_renderer_info');
          if (ext) {
            if (param === ext.UNMASKED_VENDOR_WEBGL)   return webgl.unmaskedVendor;
            if (param === ext.UNMASKED_RENDERER_WEBGL) return webgl.unmaskedRenderer;
          }
          if (param === 37445) return webgl.unmaskedVendor;
          if (param === 37446) return webgl.unmaskedRenderer;
          if (param === 7936)  return webgl.vendor;   // VENDOR
          if (param === 7937)  return webgl.renderer; // RENDERER
          return target.apply(thisArg, args);
        },
      };
      if (window.WebGLRenderingContext) {
        const orig = WebGLRenderingContext.prototype.getParameter;
        WebGLRenderingContext.prototype.getParameter = new Proxy(orig, handler);
      }
      if (window.WebGL2RenderingContext) {
        const orig2 = WebGL2RenderingContext.prototype.getParameter;
        WebGL2RenderingContext.prototype.getParameter = new Proxy(orig2, handler);
      }
    }, profile.webgl);
  }

  async setCanvas(profile) {
    await this.page.evaluateOnNewDocument((canvas) => {
      const origToDataURL  = HTMLCanvasElement.prototype.toDataURL;
      const origToBlob     = HTMLCanvasElement.prototype.toBlob;
      const origGetImgData = CanvasRenderingContext2D.prototype.getImageData;

      const addNoise = (ctx) => {
        try {
          const imgData = origGetImgData.call(ctx, 0, 0, ctx.canvas.width, ctx.canvas.height);
          const data = imgData.data;
          let seed = canvas.hash.split('').reduce((a, b) => ((a << 5) - a + b.charCodeAt(0)) | 0, 0) || 1;
          for (let i = 0; i < data.length; i += 4) {
            seed = (seed * 9301 + 49297) % 233280;
            const n = (seed / 233280 - 0.5) * canvas.noise;
            data[i]   = Math.max(0, Math.min(255, data[i]   + n));
            data[i+1] = Math.max(0, Math.min(255, data[i+1] + n));
            data[i+2] = Math.max(0, Math.min(255, data[i+2] + n));
          }
          ctx.putImageData(imgData, 0, 0);
        } catch (e) {}
      };

      HTMLCanvasElement.prototype.toDataURL = function (type, quality) {
        const ctx = this.getContext('2d');
        if (ctx) addNoise(ctx);
        return origToDataURL.call(this, type, quality);
      };
      HTMLCanvasElement.prototype.toBlob = function (cb, type, quality) {
        const ctx = this.getContext('2d');
        if (ctx) addNoise(ctx);
        return origToBlob.call(this, cb, type, quality);
      };
    }, profile.canvas);
  }

  async setAudio(profile) {
    await this.page.evaluateOnNewDocument((audio) => {
      try {
        const orig = AudioBuffer.prototype.getChannelData;
        AudioBuffer.prototype.getChannelData = function (channel) {
          const data = orig.call(this, channel);
          let seed = audio.hash.split('').reduce((a, b) => ((a << 5) - a + b.charCodeAt(0)) | 0, 0) || 1;
          for (let i = 0; i < data.length; i++) {
            seed = (seed * 9301 + 49297) % 233280;
            data[i] = data[i] + (seed / 233280 - 0.5) * audio.noise * 0.0001;
          }
          return data;
        };
      } catch (e) {}
    }, profile.audio);
  }

  async setWebRTC(_profile) {
    await this.page.evaluateOnNewDocument(() => {
      try {
        Object.defineProperty(window, 'RTCPeerConnection',       { get: () => undefined });
        Object.defineProperty(window, 'webkitRTCPeerConnection', { get: () => undefined });
        Object.defineProperty(window, 'RTCSessionDescription',   { get: () => undefined });
      } catch (e) {}
    });
  }

  async setPlugins(profile) {
    await this.page.evaluateOnNewDocument((plugins) => {
      const pluginArray = plugins.map((p) => {
        const mimeTypes = p.mimeTypes.map((mime) => ({
          type: mime,
          suffixes: mime.split('/')[1] || '',
          description: '',
        }));
        return {
          name: p.name,
          description: p.description,
          filename: p.filename,
          length: mimeTypes.length,
          ...mimeTypes.reduce((acc, mt, i) => { acc[i] = mt; return acc; }, {}),
        };
      });
      Object.defineProperty(navigator, 'plugins', { get: () => pluginArray });
    }, profile.plugins);
  }

  async setFonts(profile) {
    await this.page.evaluateOnNewDocument((fonts) => {
      try {
        document.fonts.check = function (font) {
          const fontName = font.replace(/['"]/g, '').split(' ').pop().toLowerCase() || '';
          return fonts.some((f) => f.toLowerCase().includes(fontName));
        };
      } catch (e) {}
    }, profile.fonts);
  }

  // ============================================================
  // ГЕНЕРАЦИЯ профиля
  // ============================================================
  static generateProfile(seed) {
    const rng = makeRng(seed);
    const combo = pickWeighted(COMBOS, rng);
    return buildProfile(combo, rng);
  }
}

module.exports = { FingerprintSwitcher };
