/**
 * TrafficBot Pro - RuCaptcha API
 *
 * ✨ Добавлено: история событий (events[]) для отображения в UI
 */

const https = require('https');
const querystring = require('querystring');

class RuCaptchaAPI {
  constructor(apiKey, options = {}) {
    this.apiKey = apiKey;
    this.baseUrl = 'rucaptcha.com';

    this.stats = {
      solved: 0,
      failed: 0,
      spent: 0,
      lastError: null,
      lastSolveAt: null,
    };

    // ✨ История решений (последние 50)
    this.events = [];
    this.maxEvents = 50;

    this.dailyBudget = options.dailyBudget || 0;
    this._spentToday = 0;
    this._spentDate = new Date().toDateString();

    this.prices = {
      image: 0.05,
      recaptchaV2: 0.06,
      recaptchaV3: 0.10,
      hcaptcha: 0.10,
      turnstile: 0.10,
      yandex: 0.10,
      geetest: 0.20,
    };
  }

  _request(path) {
    return new Promise((resolve, reject) => {
      const options = {
        hostname: this.baseUrl, port: 443, path: path, method: 'GET',
      };
      const req = https.request(options, (res) => {
        let body = '';
        res.on('data', chunk => body += chunk);
        res.on('end', () => {
          try { resolve(JSON.parse(body)); }
          catch (e) { resolve(body); }
        });
      });
      req.on('error', reject);
      req.setTimeout(30000, () => req.destroy(new Error('Request timeout')));
      req.end();
    });
  }

  _postForm(path, fields) {
    return new Promise((resolve, reject) => {
      const body = querystring.stringify(fields);
      const options = {
        hostname: this.baseUrl, port: 443, path: path, method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Content-Length': Buffer.byteLength(body),
        },
      };
      const req = https.request(options, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try { resolve(JSON.parse(data)); }
          catch (e) { resolve(data); }
        });
      });
      req.on('error', reject);
      req.setTimeout(60000, () => req.destroy(new Error('Request timeout')));
      req.write(body);
      req.end();
    });
  }

  _buildProxyParams(options = {}) {
    const params = {};
    if (options.proxy) {
      params.proxy = options.proxy;
      params.proxytype = (options.proxyType || 'HTTP').toUpperCase();
    }
    if (options.userAgent) params.userAgent = options.userAgent;
    return params;
  }

  _checkBudget(price) {
    const today = new Date().toDateString();
    if (today !== this._spentDate) {
      this._spentDate = today;
      this._spentToday = 0;
    }
    if (this.dailyBudget > 0 && this._spentToday + price > this.dailyBudget) {
      return {
        ok: false,
        error: `Превышен дневной лимит: ${this._spentToday.toFixed(2)} / ${this.dailyBudget} руб.`,
      };
    }
    return { ok: true };
  }

  _recordSuccess(price, captchaType, pageUrl) {
    this.stats.solved++;
    this.stats.spent += price;
    this._spentToday += price;
    this.stats.lastSolveAt = Date.now();

    // ✨ Добавляем событие в историю
    this._addEvent({
      timestamp: Date.now(),
      type: captchaType,
      status: 'solved',
      price,
      pageUrl: pageUrl || null,
      error: null,
    });
  }

  _recordFailure(error, captchaType, pageUrl) {
    this.stats.failed++;
    this.stats.lastError = error;

    this._addEvent({
      timestamp: Date.now(),
      type: captchaType || 'unknown',
      status: 'failed',
      price: 0,
      pageUrl: pageUrl || null,
      error: error || 'unknown',
    });
  }

  _addEvent(event) {
    this.events.unshift({ id: `${event.timestamp}-${Math.random().toString(36).slice(2, 7)}`, ...event });
    if (this.events.length > this.maxEvents) {
      this.events = this.events.slice(0, this.maxEvents);
    }
  }

  getStats() {
    // Сброс счётчика дня
    const today = new Date().toDateString();
    if (today !== this._spentDate) {
      this._spentDate = today;
      this._spentToday = 0;
    }
    return {
      solved: this.stats.solved,
      failed: this.stats.failed,
      spent: this.stats.spent,
      spentToday: this._spentToday,
      dailyBudget: this.dailyBudget,
      lastError: this.stats.lastError,
      lastSolveAt: this.stats.lastSolveAt,
      events: this.events,
    };
  }

  setDailyBudget(rubles) {
    this.dailyBudget = Number(rubles) || 0;
  }

  resetStats() {
    this.stats = { solved: 0, failed: 0, spent: 0, lastError: null, lastSolveAt: null };
    this._spentToday = 0;
    this.events = [];
  }

  async _sendAndWait(inParams, price, captchaType, pageUrl) {
    const budget = this._checkBudget(price);
    if (!budget.ok) {
      this._recordFailure(budget.error, captchaType, pageUrl);
      return { success: false, error: budget.error };
    }
    try {
      const fields = { key: this.apiKey, json: 1, ...inParams };
      const submit = await this._postForm('/in.php', fields);
      if (submit.status !== 1) {
        const err = submit.request || 'Unknown error';
        this._recordFailure(err, captchaType, pageUrl);
        return { success: false, error: err };
      }
      const result = await this.waitForResult(submit.request);
      if (result.success) this._recordSuccess(price, captchaType, pageUrl);
      else this._recordFailure(result.error, captchaType, pageUrl);
      return result;
    } catch (error) {
      this._recordFailure(error.message, captchaType, pageUrl);
      return { success: false, error: error.message };
    }
  }

  async getBalance() {
    try {
      const response = await this._request(`/res.php?key=${this.apiKey}&action=getbalance&json=1`);
      if (response.status === 1) {
        return { success: true, balance: parseFloat(response.request), currency: 'RUB' };
      }
      return { success: false, error: response.request || 'Unknown error' };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async solveImage(imageBase64, options = {}) {
    const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');
    return await this._sendAndWait({
      method: 'base64',
      body: cleanBase64,
      ...(options.numeric ? { numeric: options.numeric } : {}),
      ...(options.minLength ? { min_len: options.minLength } : {}),
      ...(options.maxLength ? { max_len: options.maxLength } : {}),
      ...this._buildProxyParams(options),
    }, this.prices.image, 'image', options.pageUrl);
  }

  async solveRecaptchaV2(siteKey, pageUrl, options = {}) {
    return await this._sendAndWait({
      method: 'userrecaptcha',
      googlekey: siteKey,
      pageurl: pageUrl,
      ...(options.invisible ? { invisible: 1 } : {}),
      ...(options.enterprise ? { enterprise: 1 } : {}),
      ...this._buildProxyParams(options),
    }, this.prices.recaptchaV2, 'recaptcha-v2', pageUrl);
  }

  async solveRecaptchaV3(siteKey, pageUrl, action = 'verify', minScore = 0.3, options = {}) {
    return await this._sendAndWait({
      method: 'userrecaptcha',
      version: 'v3',
      googlekey: siteKey,
      pageurl: pageUrl,
      action: action,
      min_score: minScore,
      ...(options.enterprise ? { enterprise: 1 } : {}),
      ...this._buildProxyParams(options),
    }, this.prices.recaptchaV3, 'recaptcha-v3', pageUrl);
  }

  async solveHCaptcha(siteKey, pageUrl, options = {}) {
    return await this._sendAndWait({
      method: 'hcaptcha',
      sitekey: siteKey,
      pageurl: pageUrl,
      ...(options.invisible ? { invisible: 1 } : {}),
      ...this._buildProxyParams(options),
    }, this.prices.hcaptcha, 'hcaptcha', pageUrl);
  }

  async solveTurnstile(siteKey, pageUrl, options = {}) {
    return await this._sendAndWait({
      method: 'turnstile',
      sitekey: siteKey,
      pageurl: pageUrl,
      ...(options.action ? { action: options.action } : {}),
      ...(options.cData ? { data: options.cData } : {}),
      ...this._buildProxyParams(options),
    }, this.prices.turnstile, 'turnstile', pageUrl);
  }

  async solveYandexSmart(siteKey, pageUrl, options = {}) {
    return await this._sendAndWait({
      method: 'yandex',
      sitekey: siteKey,
      pageurl: pageUrl,
      ...this._buildProxyParams(options),
    }, this.prices.yandex, 'yandex-smart', pageUrl);
  }

  async solveGeetest(gt, challenge, pageUrl, options = {}) {
    return await this._sendAndWait({
      method: 'geetest',
      gt: gt,
      challenge: challenge,
      pageurl: pageUrl,
      ...(options.apiServer ? { api_server: options.apiServer } : {}),
      ...this._buildProxyParams(options),
    }, this.prices.geetest, 'geetest', pageUrl);
  }

  async waitForResult(taskId, maxAttempts = 40, interval = 5000, initialDelay = 15000) {
    await this.sleep(initialDelay);
    for (let i = 0; i < maxAttempts; i++) {
      try {
        const response = await this._request(`/res.php?key=${this.apiKey}&action=get&id=${taskId}&json=1`);
        if (response.status === 1) {
          return { success: true, solution: response.request, taskId: taskId };
        } else if (response.request !== 'CAPCHA_NOT_READY') {
          return { success: false, error: response.request, taskId: taskId };
        }
      } catch (error) {}
      await this.sleep(interval);
    }
    return { success: false, error: 'Timeout: captcha not solved in time', taskId: taskId };
  }

  async reportBad(taskId) {
    try {
      await this._request(`/res.php?key=${this.apiKey}&action=reportbad&id=${taskId}&json=1`);
      return { success: true };
    } catch (error) { return { success: false, error: error.message }; }
  }

  async reportGood(taskId) {
    try {
      await this._request(`/res.php?key=${this.apiKey}&action=reportgood&id=${taskId}&json=1`);
      return { success: true };
    } catch (error) { return { success: false, error: error.message }; }
  }

  sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }
}

module.exports = { RuCaptchaAPI };
