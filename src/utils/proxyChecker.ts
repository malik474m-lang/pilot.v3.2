/**
 * SEO Pilot — Утилита проверки прокси
 * 
 * Проверяет через:
 *   1. ip-api.com — бесплатный, без ключа (150 запросов/мин)
 *   2. ipinfo.io — бесплатный с ключом (1000 запросов/день)
 */

// Результат проверки одного прокси
export interface ProxyCheckResult {
  address: string;
  port: string;
  working: boolean;
  responseTime: number | null;
  country: string | null;
  city: string | null;
  ipType: string | null;    // residential, hosting, vpn, tor, etc.
  isProxy: boolean;
  isBot: boolean;
  error: string | null;
}

/**
 * Проверка прокси через ip-api.com (бесплатно, без ключа)
 * 
 * Если прокси рабочий — ip-api вернёт IP прокси с геоинформацией.
 * Если прокси нерабочий — запрос вернёт ошибку таймаута или ваш IP.
 */
export async function checkProxyViaIpApi(proxyHost: string, proxyPort: string, proxyType: string, timeoutMs = 10000): Promise<ProxyCheckResult> {
  const url = `http://${proxyHost}:${proxyPort}/http://ip-api.com/json/?fields=status,message,country,city,query,proxy,hosting,mobile`;
  
  const startTime = Date.now();
  
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const response = await fetch(url, {
      signal: controller.signal,
      redirect: 'follow',
    });
    clearTimeout(timeoutId);

    const responseTime = Date.now() - startTime;

    if (!response.ok) {
      return {
        address: proxyHost, port: proxyPort,
        working: false, responseTime, country: null, city: null,
        ipType: null, isProxy: false, isBot: false,
        error: `HTTP ${response.status}`,
      };
    }

    const data = await response.json();

    if (data.status !== 'success') {
      return {
        address: proxyHost, port: proxyPort,
        working: false, responseTime, country: null, city: null,
        ipType: null, isProxy: false, isBot: false,
        error: data.message || 'Unknown error',
      };
    }

    // Определяем тип соединения
    let ipType = 'residential';
    if (data.hosting) ipType = 'hosting';
    if (data.mobile) ipType = 'mobile';
    // proxy: true/false — ip-api не всегда точно определяет

    return {
      address: proxyHost, port: proxyPort,
      working: true, responseTime,
      country: data.country || null,
      city: data.city || null,
      ipType,
      isProxy: data.proxy === true,
      isBot: false,
      error: null,
    };
  } catch (err: any) {
    const responseTime = Date.now() - startTime;
    const isTimeout = err.name === 'AbortError' || err.message?.includes('timeout');

    return {
      address: proxyHost, port: proxyPort,
      working: false, responseTime: isTimeout ? null : responseTime,
      country: null, city: null,
      ipType: null, isProxy: false, isBot: false,
      error: isTimeout ? 'Таймаут (прокси не отвечает)' : err.message || 'Ошибка подключения',
    };
  }
}

/**
 * Проверка прокси через ipinfo.io (требует API ключ для полной инфы)
 * Без ключа — только базовая инфа (IP, страна, город)
 */
export async function checkProxyViaIpInfo(proxyHost: string, apiKey: string | null = null, timeoutMs = 10000): Promise<any> {
  const url = apiKey
    ? `https://ipinfo.io/${proxyHost}?token=${apiKey}`
    : `https://ipinfo.io/${proxyHost}/json`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) return { error: `HTTP ${response.status}` };
    return await response.json();
  } catch (err: any) {
    return { error: err.name === 'AbortError' ? 'Таймаут' : err.message };
  }
}

/**
 * Массовая проверка — последовательно, с задержкой между запросами
 */
export async function checkProxiesBatch(
  proxyList: Array<{ address: string; port: string }>,
  maxConcurrent = 3,
  delayMs = 500
): Promise<ProxyCheckResult[]> {
  const results: ProxyCheckResult[] = [];
  
  for (let i = 0; i < proxyList.length; i += maxConcurrent) {
    const batch = proxyList.slice(i, i + maxConcurrent);
    const batchResults = await Promise.all(
      batch.map(p => checkProxyViaIpApi(p.address, p.port, 'http'))
    );
    results.push(...batchResults);
    
    // Задержка между батчами чтобы не превысить лимит ip-api
    if (i + maxConcurrent < proxyList.length) {
      await new Promise(r => setTimeout(r, delayMs));
    }
  }
  
  return results;
}
