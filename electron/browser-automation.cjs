/**
 * TrafficBot Pro v2.0 — Browser Automation (Puppeteer)
 *
 * v2 ИСПРАВЛЕНИЯ:
 * 1. Яндекс: исправлены селекторы поисковой строки (2025+ layout)
 * 2. Капча "я не робот": клик по чекбоксу + ожидание
 * 3. CaptchaSolver интеграция (RuCaptcha API v2)
 * 4. Увеличены таймауты, браузер не закрывается преждевременно
 * 5. Яндекс капча: автоматическое обнаружение + обработка
 *
 * ЗАМЕНИТЬ: electron/browser-automation.cjs
 */

const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');
const { app } = require('electron');

// Пробуем загрузить captcha модули (могут отсутствовать)
let CaptchaSolver, setupCaptchaHandler;
try { CaptchaSolver = require('./captcha-solver.cjs').CaptchaSolver; } catch (e) { console.warn('captcha-solver.cjs not found:', e.message); }
try { setupCaptchaHandler = require('./captcha-handler.cjs').setupCaptchaHandler; } catch (e) { console.warn('captcha-handler.cjs not found:', e.message); }

const NAVIGATION_TIMEOUT = 60000;
const SEARCH_RESULT_TIMEOUT = 20000;
const CAPTCHA_WAIT_TIMEOUT = 200000;
const MIN_PAGE_VIEW_TIME = 5000;

class BrowserAutomation {
  constructor(options = {}) {
    this.isRunning = false;
    this.onLog = options.onLog || (() => {});
    this.onScreenshot = options.onScreenshot || (() => {});
    this.onAction = options.onAction || (() => {});
    this.captchaSolver = null;
    this.profileStoragePath = path.join(app.getPath('userData'), 'profile-storage');
    if (!fs.existsSync(this.profileStoragePath)) {
      fs.mkdirSync(this.profileStoragePath, { recursive: true });
    }
  }

  static proxyArg(proxy) {
    if (!proxy || !proxy.address || !proxy.port) return null;
    const proto = (proxy.type || 'http').toLowerCase();
    return `--proxy-server=${proto}://${proxy.address}:${proxy.port}`;
  }

  static proxyLabel(proxy) {
    if (!proxy) return 'без прокси (локальный IP)';
    return `${(proxy.type || 'http').toUpperCase()} ${proxy.address}:${proxy.port}${proxy.login ? ' (auth)' : ''}`;
  }

  async start(options = {}) {
    this.isRunning = true;

    if (options.rucaptchaApiKey && CaptchaSolver) {
      this.captchaSolver = new CaptchaSolver(options.rucaptchaApiKey, {
        onLog: (level, msg) => this.log(level, msg),
      });
      this.log('success', '🔐 RuCaptcha solver подключён');
      try {
        const bal = await this.captchaSolver.getBalance();
        if (bal.success) {
          this.log('info', `💰 RuCaptcha баланс: ${bal.balance} ₽`);
          if (bal.balance < 0.1) this.log('warn', '⚠️ Баланс RuCaptcha очень низкий!');
        }
      } catch (e) {
        this.log('warn', `⚠️ Не удалось проверить баланс: ${e.message}`);
      }
    } else {
      this.captchaSolver = null;
      if (!options.rucaptchaApiKey) this.log('warn', '⚠️ RuCaptcha API ключ не указан — капчи НЕ будут решаться');
      if (!CaptchaSolver) this.log('warn', '⚠️ captcha-solver.cjs не найден');
    }

    this.log('success', '✅ Автоматизация активирована');
    return { success: true };
  }

  async stop() {
    this.isRunning = false;
    this.captchaSolver = null;
    this.log('info', '⏹ Автоматизация остановлена');
  }

  async launchBrowser(proxy) {
    const args = [
      '--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage',
      '--disable-accelerated-2d-canvas', '--disable-gpu',
      '--window-size=1366,768',
      '--disable-blink-features=AutomationControlled',
      '--disable-infobars',
    ];
    const proxyArgStr = BrowserAutomation.proxyArg(proxy);
    if (proxyArgStr) args.push(proxyArgStr);
    this.log('info', `🚀 Запуск браузера: ${BrowserAutomation.proxyLabel(proxy)}`);
    return puppeteer.launch({ headless: false, defaultViewport: { width: 1366, height: 768 }, args });
  }

  async createPage(browser, profile, proxy) {
    const page = await browser.newPage();
    page.setDefaultTimeout(NAVIGATION_TIMEOUT);
    page.setDefaultNavigationTimeout(NAVIGATION_TIMEOUT);

    if (profile?.userAgent) await page.setUserAgent(profile.userAgent);

    if (profile?.resolution) {
      const parts = profile.resolution.split('x').map(Number);
      if (parts.length === 2 && parts[0] > 0 && parts[1] > 0) {
        await page.setViewport({ width: parts[0], height: parts[1] });
      }
    }

    if (proxy?.login && proxy?.password) {
      await page.authenticate({ username: proxy.login, password: proxy.password });
      this.log('info', `🔐 Прокси-аутентификация: ${proxy.login}@${proxy.address}:${proxy.port}`);
    }

    if (profile?.language) {
      await page.setExtraHTTPHeaders({ 'Accept-Language': profile.language });
    }

    await this.loadProfileCookies(page, profile?.id);
    await this.applyStealthMode(page);

    // Подключаем captcha-handler
    if (this.captchaSolver && setupCaptchaHandler) {
      await setupCaptchaHandler(page, {
        solver: this.captchaSolver,
        proxy: proxy || null,
        userAgent: profile?.userAgent || null,
        onLog: (level, msg) => this.log(level, msg),
        autoSolve: true,
      });
      this.log('info', '🤖 Captcha handler подключён');
    }

    return page;
  }

  // ===========================================================
  //  ПОИСКОВАЯ ЗАДАЧА
  // ===========================================================

  async runSearchTask(profile, task, proxy, behaviorSettings) {
    const label = BrowserAutomation.proxyLabel(proxy);
    this.log('info', `🔍 Задача: ${task.targetUrl} | ${label}`);
    let browser = null, page = null;

    try {
      browser = await this.launchBrowser(proxy);
      page = await this.createPage(browser, profile, proxy);

      const engine = task.searchEngine === 'both'
        ? (Math.random() > 0.5 ? 'yandex' : 'google') : task.searchEngine;

      const phrase = task.searchPhrases[Math.floor(Math.random() * task.searchPhrases.length)];
      this.log('info', `🔍 ${engine}: "${phrase}" | ${label}`);

      // ---- Переход на поисковик ----
      const searchUrl = engine === 'yandex' ? 'https://ya.ru' : 'https://google.com';
      await page.goto(searchUrl, { waitUntil: 'networkidle2', timeout: NAVIGATION_TIMEOUT });

      // Ждём + проверяем капчу
      await this._handleYandexCaptchaPage(page);
      await this._sleep(1500 + Math.random() * 2000);

      // ---- ИСПРАВЛЕНО: Ввод запроса (новые селекторы Яндекса 2025+) ----
      const inputFound = await this._findAndTypeSearch(page, engine, phrase);
      if (!inputFound) {
        this.log('error', `❌ Поисковая строка не найдена на ${engine}`);
        await this._safeClose(page, browser);
        return { success: false, error: `Search input not found on ${engine}` };
      }

      await this._sleep(500 + Math.random() * 1500);
      await page.keyboard.press('Enter');

      // Ждём результаты
      await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: NAVIGATION_TIMEOUT }).catch(() => {});
      await this._sleep(2000);

      // Проверяем капчу после поиска
      await this._handleYandexCaptchaPage(page);

      await this._sleep(2000 + Math.random() * 3000);

      // Ищем целевой сайт
      const found = await this.findAndClickTarget(page, task.targetUrl, task.maxSearchPages, engine);

      if (found) {
        this.log('success', `✅ Найден: ${task.targetUrl} | ${label}`);
        await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: NAVIGATION_TIMEOUT }).catch(() => {});
        await this._sleep(2000);
        await this._handleYandexCaptchaPage(page);

        const timeOnSite = Math.max(
          task.minTimeOnSite + Math.random() * (task.maxTimeOnSite - task.minTimeOnSite),
          MIN_PAGE_VIEW_TIME / 1000
        );
        await this.simulateBehavior(page, timeOnSite, behaviorSettings);
        await this.saveProfileCookies(page, profile.id);
        this.log('success', `✅ Визит завершён (${Math.round(timeOnSite)}с) | ${label}`);
        await this._safeClose(page, browser);
        return { success: true, timeSpent: Math.round(timeOnSite), cookies: 1 };
      } else {
        this.log('warn', `⚠️ Сайт не найден: ${task.targetUrl} | ${label}`);
        await this._safeClose(page, browser);
        return { success: false, error: 'Site not found in search results' };
      }
    } catch (error) {
      this.log('error', `❌ ${error.message} | ${label}`);
      await this._safeClose(page, browser);
      return { success: false, error: error.message };
    }
  }

  // ===========================================================
  //  НАГУЛ
  // ===========================================================

  async warmupProfile(profile, sites, proxy) {
    const label = BrowserAutomation.proxyLabel(proxy);
    let browser = null, page = null;
    try {
      browser = await this.launchBrowser(proxy);
      page = await this.createPage(browser, profile, proxy);
      let cookiesCollected = 0;

      for (const site of sites) {
        try {
          const url = site.startsWith('http') ? site : `https://${site}`;
          this.log('info', `📄 Нагул: ${url}`);
          await page.goto(url, { waitUntil: 'networkidle2', timeout: NAVIGATION_TIMEOUT });
          await this._handleYandexCaptchaPage(page);
          const timeOnPage = 8000 + Math.random() * 12000;
          await this.simulateBehavior(page, timeOnPage / 1000, {
            enableScrolling: true, enableMouseMovement: true,
            enableClicking: false, enablePageReading: true,
          });
          cookiesCollected++;
        } catch (e) {
          this.log('warn', `⚠️ Ошибка на ${site}: ${e.message}`);
        }
      }
      await this.saveProfileCookies(page, profile.id);
      await this._safeClose(page, browser);
      return { success: true, cookies: cookiesCollected };
    } catch (error) {
      this.log('error', `❌ Нагул: ${error.message}`);
      await this._safeClose(page, browser);
      return { success: false, error: error.message };
    }
  }

  // ===========================================================
  //  ИСПРАВЛЕНО: Поиск поисковой строки (Яндекс 2025+ / Google)
  // ===========================================================

  async _findAndTypeSearch(page, engine, phrase) {
    if (engine === 'yandex') {
      // Яндекс 2025+ имеет несколько вариантов DOM
      const selectors = [
        '#text',                                          // classic
        'input[name="text"]',                             // form name
        'input.search3__input',                           // old class
        'input.mini-suggest__input',                      // mini-suggest
        'input[id="text"]',                               // by id
        'input.input__control[name="text"]',              // new control
        'input.HeaderDesktopForm-Input',                  // new header
        'textarea[name="text"]',                          // иногда textarea
        '[class*="search"] input[type="text"]',           // generic
        '[class*="search"] input:not([type="hidden"])',   // fallback
        'input[aria-label*="запрос"]',                    // aria label RU
        'input[aria-label*="query"]',                     // aria label EN
        'input[placeholder*="найдётся"]',                 // placeholder
        'input[class*="input__control"]',                 // general control
      ];

      for (const sel of selectors) {
        try {
          const el = await page.$(sel);
          if (el) {
            await el.click();
            await this._sleep(300);
            await el.type(phrase, { delay: 50 + Math.random() * 100 });
            this.log('info', `✅ Яндекс: строка найдена по селектору: ${sel}`);
            return true;
          }
        } catch { /* try next */ }
      }

      // Последний фоллбэк: найти через evaluate
      try {
        const typed = await page.evaluate((text) => {
          const inputs = document.querySelectorAll('input, textarea');
          for (const inp of inputs) {
            const rect = inp.getBoundingClientRect();
            if (rect.width > 200 && rect.height > 20 && !inp.type?.match(/hidden|submit|button/)) {
              inp.focus();
              inp.value = text;
              inp.dispatchEvent(new Event('input', { bubbles: true }));
              return true;
            }
          }
          return false;
        }, phrase);
        if (typed) {
          this.log('info', '✅ Яндекс: строка найдена через fallback evaluate');
          return true;
        }
      } catch { /* ignore */ }

      return false;
    }

    if (engine === 'google') {
      const selectors = [
        'textarea[name="q"]',       // Google 2024+ textarea
        'input[name="q"]',          // classic
        'textarea[title="Поиск"]',  // RU
        'textarea[title="Search"]', // EN
      ];

      for (const sel of selectors) {
        try {
          const el = await page.$(sel);
          if (el) {
            await el.click();
            await this._sleep(300);
            await el.type(phrase, { delay: 50 + Math.random() * 100 });
            return true;
          }
        } catch { /* try next */ }
      }
      return false;
    }

    return false;
  }

  // ===========================================================
  //  ИСПРАВЛЕНО: Обработка страницы капчи Яндекса
  //  (кнопка "я не робот", SmartCaptcha, image captcha)
  // ===========================================================

  async _handleYandexCaptchaPage(page) {
    if (page.isClosed()) return;

    const captchaInfo = await page.evaluate(() => {
      // 1. Проверяем "Я не робот" кнопку / чекбокс
      const robotBtn = document.querySelector(
        '.CheckboxCaptcha-Button, .CheckboxCaptcha button, ' +
        'button.CheckboxCaptcha-Button, [class*="CheckboxCaptcha"] button, ' +
        'input[type="submit"][value*="робот"], button[type="submit"]'
      );
      if (robotBtn) return { type: 'checkbox', selector: '.CheckboxCaptcha-Button, .CheckboxCaptcha button, button[type="submit"]' };

      // 2. Проверяем SmartCaptcha (iframe)
      const smartIframe = document.querySelector('iframe[src*="smartcaptcha"], iframe[src*="captcha-api.yandex"]');
      if (smartIframe) {
        const siteKeyEl = document.querySelector('[data-sitekey]');
        return { type: 'smart', siteKey: siteKeyEl?.getAttribute('data-sitekey') || null };
      }

      // 3. Проверяем image captcha
      const captchaImg = document.querySelector('img.captcha__image, img[src*="captcha"], .AdvancedCaptcha img');
      const captchaInput = document.querySelector('input.captcha__input, input[name="rep"], .AdvancedCaptcha input');
      if (captchaImg && captchaInput) return { type: 'image' };

      // 4. Проверяем URL
      if (document.location.href.includes('showcaptcha') || document.location.href.includes('checkcaptcha')) {
        return { type: 'page-captcha' };
      }

      // 5. Проверяем содержание страницы
      const bodyText = document.body?.innerText || '';
      if (bodyText.includes('нажмите') && bodyText.includes('робот')) return { type: 'text-captcha' };

      return null;
    }).catch(() => null);

    if (!captchaInfo) return;

    this.log('warn', `🤖 Обнаружена капча Яндекса: ${captchaInfo.type}`);

    // ---- Кнопка "Я не робот" ----
    if (captchaInfo.type === 'checkbox' || captchaInfo.type === 'page-captcha' || captchaInfo.type === 'text-captcha') {
      this.log('info', '👆 Нажимаю кнопку "Я не робот"...');
      try {
        // Пробуем кликнуть по кнопке
        const btnSelectors = [
          '.CheckboxCaptcha-Button',
          '.CheckboxCaptcha button',
          'button[type="submit"]',
          'input[type="submit"]',
          '[class*="CheckboxCaptcha"] button',
          '.AdvancedCaptcha-SubmitButton',
        ];

        for (const sel of btnSelectors) {
          try {
            const btn = await page.$(sel);
            if (btn) {
              await btn.click();
              this.log('info', `✅ Клик по: ${sel}`);
              break;
            }
          } catch { /* next */ }
        }

        // Ждём реакцию (может перенаправить или показать SmartCaptcha)
        await this._sleep(3000 + Math.random() * 2000);

        // Проверяем, ушла ли капча
        await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 15000 }).catch(() => {});
        await this._sleep(2000);

        // Если после клика появилась SmartCaptcha — ждём решения через captcha-handler
        const stillCaptcha = await page.evaluate(() => {
          return !!(
            document.querySelector('.CheckboxCaptcha, .AdvancedCaptcha, .SmartCaptcha') ||
            document.querySelector('iframe[src*="smartcaptcha"]') ||
            document.location.href.includes('showcaptcha')
          );
        }).catch(() => false);

        if (stillCaptcha) {
          this.log('info', '⏳ Капча ещё на странице, ожидание решения...');
          await this._waitForCaptchaResolution(page, CAPTCHA_WAIT_TIMEOUT);
        }
      } catch (e) {
        this.log('error', `❌ Ошибка при обработке капчи: ${e.message}`);
      }
    }

    // ---- SmartCaptcha (решается через captcha-handler автоматически) ----
    if (captchaInfo.type === 'smart') {
      this.log('info', '⏳ SmartCaptcha: ожидание решения через captcha-handler...');
      await this._waitForCaptchaResolution(page, CAPTCHA_WAIT_TIMEOUT);
    }

    // ---- Image captcha ----
    if (captchaInfo.type === 'image' && this.captchaSolver) {
      this.log('info', '🖼️ Image captcha: решение через RuCaptcha...');
      try {
        const imgBase64 = await page.evaluate(() => {
          const img = document.querySelector('img.captcha__image, img[src*="captcha"], .AdvancedCaptcha img');
          if (!img) return null;
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
          canvas.getContext('2d').drawImage(img, 0, 0);
          return canvas.toDataURL('image/png').split(',')[1];
        });

        if (imgBase64) {
          const result = await this.captchaSolver.solveImageCaptcha(imgBase64);
          if (result.success) {
            const inputSel = 'input.captcha__input, input[name="rep"], .AdvancedCaptcha input[type="text"]';
            await page.type(inputSel, result.solution, { delay: 80 });
            await this._sleep(500);
            // Сабмитим форму
            const form = await page.$('form[action*="checkcaptcha"], form.captcha__form, .AdvancedCaptcha form');
            if (form) {
              await page.evaluate(f => f.submit(), form);
            } else {
              await page.keyboard.press('Enter');
            }
            await this._sleep(3000);
            await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 15000 }).catch(() => {});
          }
        }
      } catch (e) {
        this.log('error', `❌ Image captcha: ${e.message}`);
      }
    }
  }

  // ===========================================================
  //  Ожидание решения капчи
  // ===========================================================

  async _waitForCaptchaResolution(page, timeout = CAPTCHA_WAIT_TIMEOUT) {
    const startTime = Date.now();
    while (Date.now() - startTime < timeout) {
      if (page.isClosed()) return;
      const stillHasCaptcha = await page.evaluate(() => {
        return !!(
          document.querySelector('.CheckboxCaptcha, .AdvancedCaptcha, .SmartCaptcha') ||
          document.querySelector('.g-recaptcha:not([style*="display: none"]), .h-captcha') ||
          document.querySelector('iframe[src*="smartcaptcha"], iframe[src*="recaptcha"]') ||
          document.querySelector('.cf-turnstile') ||
          document.querySelector('form[action*="checkcaptcha"]') ||
          document.location.href.includes('showcaptcha')
        );
      }).catch(() => false);

      if (!stillHasCaptcha) {
        this.log('success', `✅ Капча решена (${Math.round((Date.now() - startTime) / 1000)}с)`);
        return;
      }
      await this._sleep(3000);
    }
    this.log('warn', `⚠️ Таймаут ожидания капчи (${Math.round(timeout / 1000)}с)`);
  }

  // ===========================================================
  //  Поиск целевого сайта в результатах
  // ===========================================================

  async findAndClickTarget(page, targetUrl, maxPages, engine) {
    for (let pageNum = 0; pageNum < maxPages; pageNum++) {
      if (page.isClosed()) return false;

      const found = await page.evaluate((target) => {
        const links = document.querySelectorAll('a[href]');
        for (const link of links) {
          const href = link.getAttribute('href') || '';
          if (href.includes(target) && !href.includes('google.') && !href.includes('yandex.')) {
            link.click();
            return true;
          }
        }
        return false;
      }, targetUrl);

      if (found) return true;

      if (pageNum < maxPages - 1) {
        const nextClicked = await page.evaluate((eng) => {
          let nextBtn;
          if (eng === 'yandex') {
            nextBtn = document.querySelector(
              'a.pager__item_kind_next, [data-fast-name="next"], ' +
              '.Pager-Item_type_next, a[aria-label*="Следующая"], a[aria-label*="Next"]'
            );
          } else {
            nextBtn = document.querySelector('#pnnext, a[aria-label="Next"], a#pnnext');
          }
          if (nextBtn) { nextBtn.click(); return true; }
          return false;
        }, engine);

        if (!nextClicked) return false;
        await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: NAVIGATION_TIMEOUT }).catch(() => {});
        await this._sleep(2000 + Math.random() * 3000);
        await this._handleYandexCaptchaPage(page);
      }
    }
    return false;
  }

  // ===========================================================
  //  Утилиты
  // ===========================================================

  async typeHumanLike(page, selector, text) {
    await page.click(selector);
    await this._sleep(300);
    for (const char of text) {
      await page.type(selector, char, { delay: 50 + Math.random() * 150 });
    }
  }

  async simulateBehavior(page, durationSeconds, settings = {}) {
    if (page.isClosed()) return;
    const duration = durationSeconds * 1000;
    const startTime = Date.now();
    while (Date.now() - startTime < duration) {
      if (page.isClosed()) break;
      try {
        if (settings.enableScrolling !== false) {
          await page.evaluate(() => window.scrollBy(0, 100 + Math.random() * 300));
          await this._sleep(1000 + Math.random() * 2000);
        }
        if (settings.enableMouseMovement !== false) {
          await page.mouse.move(100 + Math.random() * 1000, 100 + Math.random() * 600);
          await this._sleep(500 + Math.random() * 1000);
        }
        if (settings.enablePageReading !== false) {
          await this._sleep(2000 + Math.random() * 5000);
        }
        try {
          const screenshot = await page.screenshot({ encoding: 'base64', quality: 30, type: 'jpeg' });
          this.onScreenshot(screenshot);
        } catch {}
      } catch { break; }
    }
  }

  async _safeClose(page, browser) {
    try { if (page && !page.isClosed()) await page.close(); } catch {}
    try { if (browser) await browser.close(); } catch {}
  }

  async saveProfileCookies(page, profileId) {
    if (!profileId || page.isClosed()) return;
    try {
      const cookies = await page.cookies();
      fs.writeFileSync(path.join(this.profileStoragePath, `${profileId}.json`), JSON.stringify(cookies, null, 2));
    } catch {}
  }

  async loadProfileCookies(page, profileId) {
    if (!profileId) return;
    try {
      const filePath = path.join(this.profileStoragePath, `${profileId}.json`);
      if (fs.existsSync(filePath)) {
        const cookies = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        if (Array.isArray(cookies) && cookies.length > 0) await page.setCookie(...cookies);
      }
    } catch {}
  }

  async applyStealthMode(page) {
    await page.evaluateOnNewDocument(() => {
      Object.defineProperty(navigator, 'webdriver', { get: () => false });
      window.chrome = { runtime: {}, loadTimes: () => {}, csi: () => {} };
      Object.defineProperty(navigator, 'languages', { get: () => ['ru-RU', 'ru', 'en-US', 'en'] });
      Object.defineProperty(navigator, 'plugins', { get: () => [1, 2, 3, 4, 5] });
      const origQuery = window.navigator.permissions?.query;
      if (origQuery) {
        window.navigator.permissions.query = (p) =>
          p.name === 'notifications' ? Promise.resolve({ state: Notification.permission }) : origQuery(p);
      }
    });
  }

  static async checkProxy(proxy) {
    let browser = null;
    try {
      const args = ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu'];
      const proxyArg = BrowserAutomation.proxyArg(proxy);
      if (proxyArg) args.push(proxyArg);
      const startTime = Date.now();
      browser = await puppeteer.launch({ headless: true, args, defaultViewport: { width: 800, height: 600 } });
      const page = await browser.newPage();
      if (proxy.login && proxy.password) await page.authenticate({ username: proxy.login, password: proxy.password });
      await page.goto('https://httpbin.org/ip', { waitUntil: 'networkidle2', timeout: 20000 });
      const content = await page.content();
      const ipMatch = content.match(/"origin":\s*"([^"]+)"/);
      const ip = ipMatch ? ipMatch[1].split(',')[0].trim() : null;
      const latency = Date.now() - startTime;
      await page.close().catch(() => {});
      await browser.close().catch(() => {});
      return { success: true, ip, latency };
    } catch (error) {
      if (browser) await browser.close().catch(() => {});
      return { success: false, error: error.message };
    }
  }

  log(level, message) { this.onLog(level, message); }
  _sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }
}

module.exports = { BrowserAutomation };
