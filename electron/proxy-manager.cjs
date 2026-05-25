/**
 * TrafficBot Pro v2.0 — Proxy Manager
 * 
 * Управление прокси: проверка, ротация, статистика.
 * 
 * НОВЫЙ ФАЙЛ: electron/proxy-manager.cjs
 */

const puppeteer = require('puppeteer');
const https = require('https');
const http = require('http');
const { URL } = require('url');

class ProxyManager {
  constructor() {
    this.proxies = [];
    this.currentIndex = 0;
    this.statistics = new Map(); // proxyId -> { success, fail, lastUsed, avgLatency }
  }

  /**
   * Загрузка списка прокси
   */
  setProxies(proxies) {
    this.proxies = proxies.filter(p => p.status === 'active');
    this.currentIndex = 0;
  }

  /**
   * Получение следующего прокси (ротация)
   */
  getNextProxy() {
    if (this.proxies.length === 0) return null;
    
    const proxy = this.proxies[this.currentIndex];
    this.currentIndex = (this.currentIndex + 1) % this.proxies.length;
    
    return proxy;
  }

  /**
   * Получение прокси для профиля
   * Если у профиля назначен прокси — возвращаем его
   * Иначе — следующий из списка
   */
  getProxyForProfile(profile, allProxies) {
    if (profile.proxyId) {
      const assigned = allProxies.find(p => p.id === profile.proxyId);
      if (assigned && assigned.status === 'active') {
        return assigned;
      }
    }
    
    return this.getNextProxy();
  }

  /**
   * Формирование URL прокси
   */
  static formatProxyUrl(proxy) {
    if (!proxy || !proxy.address || !proxy.port) return null;
    
    const type = (proxy.type || 'http').toLowerCase();
    let protocol;
    
    switch (type) {
      case 'socks4': protocol = 'socks4'; break;
      case 'socks5': protocol = 'socks5'; break;
      case 'https': protocol = 'https'; break;
      default: protocol = 'http';
    }
    
    if (proxy.login && proxy.password) {
      return `${protocol}://${proxy.login}:${proxy.password}@${proxy.address}:${proxy.port}`;
    }
    
    return `${protocol}://${proxy.address}:${proxy.port}`;
  }

  /**
   * Формирование аргументов для Puppeteer
   */
  static getPuppeteerArgs(proxy) {
    if (!proxy || !proxy.address || !proxy.port) return [];
    
    const type = (proxy.type || 'http').toLowerCase();
    let protocol;
    
    switch (type) {
      case 'socks4': protocol = 'socks4'; break;
      case 'socks5': protocol = 'socks5'; break;
      default: protocol = 'http';
    }
    
    return [`--proxy-server=${protocol}://${proxy.address}:${proxy.port}`];
  }

  /**
   * Быстрая проверка прокси через HTTP запрос
   */
  static async quickCheck(proxy, timeout = 10000) {
    return new Promise((resolve) => {
      const startTime = Date.now();
      
      const options = {
        hostname: 'httpbin.org',
        port: 80,
        path: '/ip',
        method: 'GET',
        timeout,
        agent: false,
      };
      
      // Для HTTP прокси используем http.request
      if (proxy.type === 'http' || proxy.type === 'https') {
        options.hostname = proxy.address;
        options.port = parseInt(proxy.port);
        options.path = 'http://httpbin.org/ip';
        options.headers = {
          'Host': 'httpbin.org',
        };
        
        if (proxy.login && proxy.password) {
          const auth = Buffer.from(`${proxy.login}:${proxy.password}`).toString('base64');
          options.headers['Proxy-Authorization'] = `Basic ${auth}`;
        }
      }
      
      const req = http.request(options, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          const latency = Date.now() - startTime;
          try {
            const json = JSON.parse(data);
            resolve({
              success: true,
              ip: json.origin,
              latency,
            });
          } catch {
            resolve({
              success: true,
              ip: 'Unknown',
              latency,
            });
          }
        });
      });
      
      req.on('error', (error) => {
        resolve({
          success: false,
          error: error.message,
        });
      });
      
      req.on('timeout', () => {
        req.destroy();
        resolve({
          success: false,
          error: 'Timeout',
        });
      });
      
      req.end();
    });
  }

  /**
   * Полная проверка прокси через Puppeteer
   */
  static async fullCheck(proxy, timeout = 30000) {
    let browser;
    const startTime = Date.now();
    
    try {
      const args = [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        ...ProxyManager.getPuppeteerArgs(proxy),
      ];
      
      browser = await puppeteer.launch({
        headless: true,
        args,
        timeout: 30000,
      });
      
      const page = await browser.newPage();
      page.setDefaultNavigationTimeout(timeout);
      page.setDefaultTimeout(timeout);
      
      // Аутентификация прокси
      if (proxy.login && proxy.password) {
        await page.authenticate({
          username: proxy.login,
          password: proxy.password,
        });
      }
      
      // Проверяем IP
      await page.goto('https://api.ipify.org?format=json', { waitUntil: 'networkidle2' });
      const content = await page.content();
      const latency = Date.now() - startTime;
      
      await browser.close();
      
      // Извлекаем IP
      const match = content.match(/"ip":\s*"([^"]+)"/);
      const ip = match ? match[1] : null;
      
      if (ip) {
        return {
          success: true,
          ip,
          latency,
          working: true,
        };
      } else {
        return {
          success: false,
          error: 'Could not determine IP',
          working: false,
        };
      }
    } catch (error) {
      if (browser) await browser.close().catch(() => {});
      return {
        success: false,
        error: error.message,
        working: false,
      };
    }
  }

  /**
   * Проверка списка прокси
   */
  static async checkBatch(proxies, options = {}) {
    const { 
      concurrency = 5, 
      useFullCheck = false,
      onProgress = () => {},
    } = options;
    
    const results = [];
    const total = proxies.length;
    let completed = 0;
    
    const checkFn = useFullCheck ? ProxyManager.fullCheck : ProxyManager.quickCheck;
    
    for (let i = 0; i < proxies.length; i += concurrency) {
      const batch = proxies.slice(i, i + concurrency);
      
      const batchResults = await Promise.all(
        batch.map(async (proxy) => {
          const result = await checkFn(proxy);
          completed++;
          onProgress({ completed, total, proxy, result });
          return { proxy, ...result };
        })
      );
      
      results.push(...batchResults);
    }
    
    return results;
  }

  /**
   * Обновление статистики прокси
   */
  updateStatistics(proxyId, success, latency = null) {
    if (!this.statistics.has(proxyId)) {
      this.statistics.set(proxyId, {
        success: 0,
        fail: 0,
        totalLatency: 0,
        requestCount: 0,
        lastUsed: null,
      });
    }
    
    const stats = this.statistics.get(proxyId);
    
    if (success) {
      stats.success++;
      if (latency) {
        stats.totalLatency += latency;
        stats.requestCount++;
      }
    } else {
      stats.fail++;
    }
    
    stats.lastUsed = Date.now();
  }

  /**
   * Получение статистики прокси
   */
  getStatistics(proxyId) {
    const stats = this.statistics.get(proxyId);
    if (!stats) return null;
    
    return {
      ...stats,
      avgLatency: stats.requestCount > 0 ? Math.round(stats.totalLatency / stats.requestCount) : null,
      successRate: stats.success + stats.fail > 0 
        ? Math.round((stats.success / (stats.success + stats.fail)) * 100)
        : 100,
    };
  }

  /**
   * Получение лучших прокси по статистике
   */
  getBestProxies(count = 10) {
    const ranked = this.proxies
      .map(proxy => ({
        proxy,
        stats: this.getStatistics(proxy.id),
      }))
      .filter(item => item.stats)
      .sort((a, b) => {
        // Сортируем по success rate, потом по latency
        const rateA = a.stats.successRate;
        const rateB = b.stats.successRate;
        if (rateA !== rateB) return rateB - rateA;
        
        const latA = a.stats.avgLatency || 9999;
        const latB = b.stats.avgLatency || 9999;
        return latA - latB;
      });
    
    return ranked.slice(0, count).map(item => item.proxy);
  }
}

module.exports = { ProxyManager };
