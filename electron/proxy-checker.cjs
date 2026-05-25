/**
 * SEO Pilot - Proxy Checker
 *
 * Проверка прокси через:
 *   - ipinfo.io — гео, ISP, тип соединения
 *   - iphub.info — blacklist check (VPN/Proxy/Datacenter), abuse score
 *   - Пинг — измерение скорости (latency)
 */

const https = require('https');
const http = require('http');

class ProxyChecker {
  /**
   * Проверка одного прокси
   * @param {string} proxy — формат "IP:PORT" или "IP:PORT:LOGIN:PASS"
   * @param {string} type — http/https/socks4/socks5
   */
  async check(proxy, type = 'http') {
    const [host, port, login, pass] = proxy.split(':');

    const startTime = Date.now();

    try {
      // 1. Проверка через ipinfo.io
      const ipinfo = await this._checkIpInfo(host);
      
      // 2. Проверка через IPHub (blacklist)
      const iphub = await this._checkIpHub(host);

      // 3. Пинг (latency)
      const ping = await this._ping(host, port, login, pass, type);

      const result = {
        success: true,
        host,
        port: parseInt(port),
        type,
        latency: ping.latency,
        geo: ipinfo.geo,
        isp: ipinfo.isp,
        isProxy: iphub.isProxy,
        isBlacklisted: iphub.isBlacklisted,
        abuseScore: iphub.abuseScore,
        proxyType: iphub.proxyType,
        status: this._getStatus(ipinfo, iphub, ping),
      };

      return result;
    } catch (error) {
      return {
        success: false,
        host,
        port: parseInt(port),
        type,
        error: error.message,
        status: 'error',
      };
    }
  }

  async _checkIpInfo(host) {
    return new Promise((resolve, reject) => {
      https.get(`https://ipinfo.io/${host}/json`, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try {
            const json = JSON.parse(data);
            resolve({
              geo: {
                country: json.country || '??',
                city: json.city || 'Unknown',
                region: json.region || '',
              },
              isp: json.org || json.hostname || 'Unknown ISP',
            });
          } catch (e) {
            resolve({ geo: { country: '??', city: 'Unknown' }, isp: 'Unknown' });
          }
        });
      }).on('error', reject);
    });
  }

  async _checkIpHub(host) {
    return new Promise((resolve, reject) => {
      const options = {
        hostname: 'v2.api.iphub.info',
        path: `/${host}`,
        method: 'GET',
        headers: {
          'X-Key': 'free', // бесплатный режим (ограничен)
        },
      };

      https.get(options, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try {
            const json = JSON.parse(data);
            resolve({
              isProxy: json.block === 1,
              isBlacklisted: json.block === 1,
              abuseScore: json.score || 0,
              proxyType: json.block === 1 ? 'VPN/Proxy' : 'Residential',
            });
          } catch (e) {
            resolve({
              isProxy: false,
              isBlacklisted: false,
              abuseScore: 0,
              proxyType: 'Unknown',
            });
          }
        });
      }).on('error', () => {
        // Если IPHub не отвечает — считаем чистым
        resolve({
          isProxy: false,
          isBlacklisted: false,
          abuseScore: 0,
          proxyType: 'Unknown (IPHub offline)',
        });
      });
    });
  }

  async _ping(host, port, login, pass, type) {
    const start = Date.now();
    return new Promise((resolve) => {
      const options = {
        hostname: host,
        port: parseInt(port),
        method: 'GET',
        timeout: 8000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
        ...(login && pass ? {
          auth: `${login}:${pass}`,
        } : {}),
      };

      const req = (type === 'https' ? https : http).request(options, (res) => {
        res.on('data', () => {});
        res.on('end', () => {
          resolve({
            latency: Date.now() - start,
            status: res.statusCode,
          });
        });
      });

      req.on('error', () => {
        resolve({ latency: -1, status: 0 });
      });

      req.on('timeout', () => {
        req.destroy();
        resolve({ latency: -1, status: 0 });
      });

      req.setTimeout(8000);
      req.end();
    });
  }

  _getStatus(ipinfo, iphub, ping) {
    if (ping.latency === -1) return 'dead';
    if (iphub.isBlacklisted) return 'blacklisted';
    if (iphub.isProxy) return 'proxy';
    if (ping.latency > 800) return 'slow';
    return 'good';
  }

  /**
   * Массовый чек всех прокси
   */
  async checkAll(proxies) {
    const results = [];
    for (const proxy of proxies) {
      const result = await this.check(`${proxy.address}:${proxy.port}`, proxy.type);
      results.push({ ...proxy, checkResult: result });
    }
    return results;
  }
}

module.exports = { ProxyChecker };
