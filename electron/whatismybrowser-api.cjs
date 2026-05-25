/**
 * TrafficBot Pro - WhatIsMyBrowser API модуль (ИСПРАВЛЕНО)
 *
 * Использует API v2: https://developers.whatismybrowser.com/api/docs/v2/
 *
 * ✨ ИЗМЕНЕНИЕ:
 *   getAccountInfo() теперь использует /user_agent_parse (бесплатный endpoint)
 *   вместо /account/account_information (требует платный план).
 *   Проверка соединения = "если парсинг тестового UA проходит — ключ работает".
 */

const https = require('https');

class WhatIsMyBrowserAPI {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.host = 'api.whatismybrowser.com';
    this.basePath = '/api/v2';
  }

  _request(method, path, body = null) {
    return new Promise((resolve, reject) => {
      const data = body ? JSON.stringify(body) : null;

      const options = {
        hostname: this.host,
        port: 443,
        path: this.basePath + path,
        method: method,
        headers: {
          'X-API-KEY': this.apiKey,
          'Content-Type': 'application/json',
          'User-Agent': 'TrafficBotPro/2.0',
          ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
        },
      };

      console.log(`[WhatIsMyBrowser] ${method} https://${this.host}${this.basePath}${path}`);

      const req = https.request(options, (res) => {
        let raw = '';
        res.on('data', chunk => raw += chunk);
        res.on('end', () => {
          console.log(`[WhatIsMyBrowser] Response status: ${res.statusCode}`);
          try {
            resolve({ status: res.statusCode, data: JSON.parse(raw), raw });
          } catch (e) {
            resolve({ status: res.statusCode, data: null, raw });
          }
        });
      });

      req.on('error', (err) => {
        console.error(`[WhatIsMyBrowser] Request error:`, err.message);
        reject(err);
      });

      req.setTimeout(15000, () => {
        console.error(`[WhatIsMyBrowser] Request timeout (15s)`);
        req.destroy(new Error('Request timeout'));
      });

      if (data) req.write(data);
      req.end();
    });
  }

  /**
   * ✨ ИСПРАВЛЕНО: Проверка работоспособности ключа через бесплатный endpoint
   * Делает простой parse тестового UA — если возвращает success, ключ валиден.
   *
   * Endpoint /account/account_information в v2 доступен не всем планам
   * и часто возвращает "invalid_end_point" → используем безопасную альтернативу.
   */
  async getAccountInfo() {
    try {
      // Используем бесплатный endpoint парсинга для проверки ключа
      const testUA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
      const res = await this._request('POST', '/user_agent_parse', { user_agent: testUA });

      if (res.status === 401 || res.status === 403) {
        return { success: false, error: 'Неверный API ключ или нет прав доступа' };
      }
      if (res.status === 429) {
        return { success: false, error: 'Превышен лимит запросов (rate limit)' };
      }
      if (res.status !== 200) {
        return { success: false, error: `HTTP ${res.status}: ${(res.raw || '').slice(0, 200) || 'нет ответа'}` };
      }
      if (!res.data) {
        return { success: false, error: `Невалидный ответ сервера` };
      }

      const result = res.data.result;
      if (result && result.code === 'success') {
        return {
          success: true,
          info: {
            status: 'API ключ работает',
            apiVersion: 'v2',
            testParseSuccess: true,
          },
        };
      }

      return {
        success: false,
        error: (result && result.message) || 'Не удалось проверить ключ',
      };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  /**
   * Парсинг User-Agent на компоненты
   */
  async parseUserAgent(userAgent) {
    if (!userAgent || typeof userAgent !== 'string') {
      return { success: false, error: 'User-Agent не указан' };
    }

    try {
      const res = await this._request('POST', '/user_agent_parse', {
        user_agent: userAgent.trim(),
      });

      if (res.status === 401 || res.status === 403) {
        return { success: false, error: 'Неверный API ключ или нет прав доступа' };
      }
      if (res.status === 429) {
        return { success: false, error: 'Превышен лимит запросов (rate limit)' };
      }
      if (res.status !== 200) {
        return { success: false, error: `HTTP ${res.status}: ${(res.raw || '').slice(0, 200)}` };
      }
      if (!res.data) {
        return { success: false, error: 'Невалидный ответ сервера' };
      }

      const result = res.data.result;
      if (result && result.code === 'success') {
        return { success: true, parse: res.data.parse || {} };
      }

      return {
        success: false,
        error: (result && result.message) || 'Не удалось разобрать User-Agent',
      };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  /**
   * Высокоуровневая валидация UA — парсит и возвращает оценку статуса
   */
  async validateUserAgent(userAgent, thresholds = {}) {
    const {
      chromeMinVersion = 110,
      firefoxMinVersion = 110,
      edgeMinVersion = 110,
      safariMinVersion = 15,
    } = thresholds;

    const parsed = await this.parseUserAgent(userAgent);

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error,
        status: 'invalid',
        reason: parsed.error || 'Не удалось распарсить',
        details: null,
        checkedAt: Date.now(),
      };
    }

    const p = parsed.parse;
    const browserName = (p.software_name || '').toLowerCase();
    const browserVersion = parseInt(p.software_version || '0', 10) || 0;
    const isAbusive = p.is_abusive === true;

    const details = {
      browser: p.software_name || 'Unknown',
      browserVersion: p.software_version || '?',
      browserFull: p.software || `${p.software_name || ''} ${p.software_version || ''}`.trim() || 'Unknown',
      os: p.operating_system_name || p.operating_platform || 'Unknown',
      osVersion: p.operating_system_version_full || p.operating_system_version || '?',
      osFull: p.operating_system || `${p.operating_system_name || ''} ${p.operating_system_version_full || ''}`.trim() || 'Unknown',
      engine: p.layout_engine_name || 'Unknown',
      engineVersion: p.layout_engine_version || '?',
      hardwareType: p.hardware_type || 'unknown',
      isAbusive: isAbusive,
    };

    if (isAbusive) {
      return {
        success: true,
        status: 'abusive',
        reason: 'UA помечен в базе как часто используемый ботами',
        details,
        checkedAt: Date.now(),
      };
    }

    let minVersion = 0;
    if (browserName.includes('chrome')) minVersion = chromeMinVersion;
    else if (browserName.includes('firefox')) minVersion = firefoxMinVersion;
    else if (browserName.includes('edge')) minVersion = edgeMinVersion;
    else if (browserName.includes('safari')) minVersion = safariMinVersion;

    if (minVersion > 0 && browserVersion > 0 && browserVersion < minVersion) {
      return {
        success: true,
        status: 'outdated',
        reason: `${details.browser} ${browserVersion} устарел (актуальный ${minVersion}+)`,
        details,
        checkedAt: Date.now(),
      };
    }

    return {
      success: true,
      status: 'valid',
      reason: `${details.browser} ${browserVersion} на ${details.os}`,
      details,
      checkedAt: Date.now(),
    };
  }
}

module.exports = { WhatIsMyBrowserAPI };
