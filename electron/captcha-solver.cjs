/**
 * v2/electron/captcha-solver.cjs — RuCaptcha API v2 Solver
 *
 * НОВЫЙ ФАЙЛ — Скопировать в electron/captcha-solver.cjs
 *
 * Полная реализация работы с RuCaptcha API v2:
 * - createTask → getTaskResult (polling)
 * - reCAPTCHA v2/v3, hCaptcha, Turnstile, Yandex SmartCaptcha, Image
 * - getBalance
 *
 * API Endpoints:
 *   https://api.rucaptcha.com/createTask
 *   https://api.rucaptcha.com/getTaskResult
 *   https://api.rucaptcha.com/getBalance
 */

const RUCAPTCHA_API = 'https://api.rucaptcha.com';
const POLL_INTERVAL = 5000;   // 5 сек между проверками
const MAX_WAIT_TIME = 180000; // 3 минуты максимум ожидания

class CaptchaSolver {
  constructor(apiKey, options = {}) {
    this.apiKey = apiKey;
    this.onLog = options.onLog || (() => {});
    this.softId = options.softId || undefined;
  }

  // ============================================
  // ОБЩИЕ МЕТОДЫ
  // ============================================

  /**
   * Создание задачи в RuCaptcha
   */
  async createTask(task) {
    const body = {
      clientKey: this.apiKey,
      task,
    };
    if (this.softId) body.softId = this.softId;

    const res = await this._fetch(`${RUCAPTCHA_API}/createTask`, body);

    if (res.errorId && res.errorId > 0) {
      throw new Error(`RuCaptcha createTask error: ${res.errorCode || res.errorDescription || JSON.stringify(res)}`);
    }
    if (!res.taskId) {
      throw new Error(`RuCaptcha: нет taskId в ответе: ${JSON.stringify(res)}`);
    }
    return res.taskId;
  }

  /**
   * Получение результата задачи (polling)
   */
  async getTaskResult(taskId) {
    const startTime = Date.now();

    while (Date.now() - startTime < MAX_WAIT_TIME) {
      await this._sleep(POLL_INTERVAL);

      const res = await this._fetch(`${RUCAPTCHA_API}/getTaskResult`, {
        clientKey: this.apiKey,
        taskId,
      });

      if (res.errorId && res.errorId > 0) {
        // ERROR_CAPTCHA_UNSOLVABLE и подобные
        return {
          success: false,
          error: res.errorCode || res.errorDescription || 'Unknown error',
        };
      }

      if (res.status === 'ready') {
        return {
          success: true,
          solution: res.solution,
          cost: res.cost,
          solveTime: Date.now() - startTime,
        };
      }

      // status === 'processing' — ждём дальше
      this.onLog('info', `⏳ Ожидание решения капчи... (${Math.round((Date.now() - startTime) / 1000)}с)`);
    }

    return { success: false, error: 'Timeout: капча не решена за 3 минуты' };
  }

  /**
   * Проверка баланса
   */
  async getBalance() {
    const res = await this._fetch(`${RUCAPTCHA_API}/getBalance`, {
      clientKey: this.apiKey,
    });

    if (res.errorId && res.errorId > 0) {
      return { success: false, error: res.errorCode || 'Error' };
    }
    return { success: true, balance: res.balance };
  }

  // ============================================
  // РЕШЕНИЕ КОНКРЕТНЫХ ТИПОВ КАПЧИ
  // ============================================

  /**
   * reCAPTCHA v2
   */
  async solveRecaptchaV2(siteKey, pageUrl, options = {}) {
    this.onLog('info', `🤖 Отправка reCAPTCHA v2 в RuCaptcha...`);

    const task = {
      type: options.proxy ? 'RecaptchaV2Task' : 'RecaptchaV2TaskProxyless',
      websiteURL: pageUrl,
      websiteKey: siteKey,
    };

    if (options.invisible) task.isInvisible = true;
    if (options.userAgent) task.userAgent = options.userAgent;

    // Прокси
    if (options.proxy) {
      task.proxyType = (options.proxy.type || 'http').toLowerCase();
      task.proxyAddress = options.proxy.address;
      task.proxyPort = parseInt(options.proxy.port);
      if (options.proxy.login) task.proxyLogin = options.proxy.login;
      if (options.proxy.password) task.proxyPassword = options.proxy.password;
    }

    try {
      const taskId = await this.createTask(task);
      this.onLog('info', `📋 Задача создана: ${taskId}`);
      const result = await this.getTaskResult(taskId);

      if (result.success) {
        this.onLog('success', `✅ reCAPTCHA v2 решена (${Math.round(result.solveTime / 1000)}с, ${result.cost}₽)`);
        return {
          success: true,
          solution: result.solution.gRecaptchaResponse || result.solution.token,
        };
      }
      return result;
    } catch (e) {
      this.onLog('error', `❌ reCAPTCHA v2: ${e.message}`);
      return { success: false, error: e.message };
    }
  }

  /**
   * reCAPTCHA v3
   */
  async solveRecaptchaV3(siteKey, pageUrl, action = 'verify', minScore = 0.3, options = {}) {
    this.onLog('info', `🤖 Отправка reCAPTCHA v3 в RuCaptcha...`);

    const task = {
      type: 'RecaptchaV3TaskProxyless',
      websiteURL: pageUrl,
      websiteKey: siteKey,
      minScore,
      pageAction: action,
    };

    if (options.userAgent) task.userAgent = options.userAgent;

    try {
      const taskId = await this.createTask(task);
      const result = await this.getTaskResult(taskId);

      if (result.success) {
        this.onLog('success', `✅ reCAPTCHA v3 решена (${Math.round(result.solveTime / 1000)}с)`);
        return {
          success: true,
          solution: result.solution.gRecaptchaResponse || result.solution.token,
        };
      }
      return result;
    } catch (e) {
      return { success: false, error: e.message };
    }
  }

  /**
   * hCaptcha
   */
  async solveHCaptcha(siteKey, pageUrl, options = {}) {
    this.onLog('info', `🤖 Отправка hCaptcha в RuCaptcha...`);

    const task = {
      type: options.proxy ? 'HCaptchaTask' : 'HCaptchaTaskProxyless',
      websiteURL: pageUrl,
      websiteKey: siteKey,
    };

    if (options.userAgent) task.userAgent = options.userAgent;

    if (options.proxy) {
      task.proxyType = (options.proxy.type || 'http').toLowerCase();
      task.proxyAddress = options.proxy.address;
      task.proxyPort = parseInt(options.proxy.port);
      if (options.proxy.login) task.proxyLogin = options.proxy.login;
      if (options.proxy.password) task.proxyPassword = options.proxy.password;
    }

    try {
      const taskId = await this.createTask(task);
      const result = await this.getTaskResult(taskId);

      if (result.success) {
        this.onLog('success', `✅ hCaptcha решена (${Math.round(result.solveTime / 1000)}с)`);
        return {
          success: true,
          solution: result.solution.gRecaptchaResponse || result.solution.token,
        };
      }
      return result;
    } catch (e) {
      return { success: false, error: e.message };
    }
  }

  /**
   * Cloudflare Turnstile
   */
  async solveTurnstile(siteKey, pageUrl, options = {}) {
    this.onLog('info', `🤖 Отправка Turnstile в RuCaptcha...`);

    const task = {
      type: options.proxy ? 'TurnstileTask' : 'TurnstileTaskProxyless',
      websiteURL: pageUrl,
      websiteKey: siteKey,
    };

    if (options.action) task.action = options.action;
    if (options.cData) task.cData = options.cData;
    if (options.userAgent) task.userAgent = options.userAgent;

    if (options.proxy) {
      task.proxyType = (options.proxy.type || 'http').toLowerCase();
      task.proxyAddress = options.proxy.address;
      task.proxyPort = parseInt(options.proxy.port);
      if (options.proxy.login) task.proxyLogin = options.proxy.login;
      if (options.proxy.password) task.proxyPassword = options.proxy.password;
    }

    try {
      const taskId = await this.createTask(task);
      const result = await this.getTaskResult(taskId);

      if (result.success) {
        this.onLog('success', `✅ Turnstile решена (${Math.round(result.solveTime / 1000)}с)`);
        return {
          success: true,
          solution: result.solution.token,
        };
      }
      return result;
    } catch (e) {
      return { success: false, error: e.message };
    }
  }

  /**
   * Yandex SmartCaptcha
   */
  async solveYandexSmart(siteKey, pageUrl, options = {}) {
    this.onLog('info', `🤖 Отправка Yandex SmartCaptcha в RuCaptcha...`);

    const task = {
      type: options.proxy ? 'YandexSmartCaptchaTask' : 'YandexSmartCaptchaTaskProxyless',
      websiteURL: pageUrl,
      websiteKey: siteKey,
    };

    if (options.userAgent) task.userAgent = options.userAgent;

    if (options.proxy) {
      task.proxyType = (options.proxy.type || 'http').toLowerCase();
      task.proxyAddress = options.proxy.address;
      task.proxyPort = parseInt(options.proxy.port);
      if (options.proxy.login) task.proxyLogin = options.proxy.login;
      if (options.proxy.password) task.proxyPassword = options.proxy.password;
    }

    try {
      const taskId = await this.createTask(task);
      const result = await this.getTaskResult(taskId);

      if (result.success) {
        this.onLog('success', `✅ Yandex SmartCaptcha решена (${Math.round(result.solveTime / 1000)}с)`);
        return {
          success: true,
          solution: result.solution.token,
        };
      }
      return result;
    } catch (e) {
      return { success: false, error: e.message };
    }
  }

  /**
   * Image Captcha (обычная картинка)
   */
  async solveImageCaptcha(base64Image, options = {}) {
    this.onLog('info', `🤖 Отправка Image Captcha в RuCaptcha...`);

    const task = {
      type: 'ImageToTextTask',
      body: base64Image,
    };

    if (options.phrase) task.phrase = true;
    if (options.caseSensitive) task.case = true;
    if (options.numeric !== undefined) task.numeric = options.numeric;
    if (options.minLength) task.minLength = options.minLength;
    if (options.maxLength) task.maxLength = options.maxLength;
    if (options.comment) task.comment = options.comment;

    try {
      const taskId = await this.createTask(task);
      const result = await this.getTaskResult(taskId);

      if (result.success) {
        this.onLog('success', `✅ Image Captcha решена: "${result.solution.text}"`);
        return {
          success: true,
          solution: result.solution.text,
        };
      }
      return result;
    } catch (e) {
      return { success: false, error: e.message };
    }
  }

  // ============================================
  // УТИЛИТЫ
  // ============================================

  async _fetch(url, body) {
    // Используем динамический import для node-fetch (ESM) или встроенный fetch
    let fetchFn;
    try {
      fetchFn = globalThis.fetch || (await import('node-fetch')).default;
    } catch {
      fetchFn = require('node-fetch');
    }

    const res = await fetchFn(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${res.statusText}`);
    }

    return res.json();
  }

  _sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = { CaptchaSolver };
