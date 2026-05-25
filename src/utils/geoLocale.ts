/**
 * v2/geoLocale.ts — Привязка локали к гео прокси
 * 
 * Если IP прокси из Германии → Accept-Language: de-DE, timezone: Europe/Berlin
 * Повышает trust профиля, т.к. locale совпадает с GeoIP
 * 
 * НОВЫЙ ФАЙЛ: src/utils/geoLocale.ts
 */

export interface GeoLocaleInfo {
  language: string;
  languages: string[];
  timezone: string;
  acceptLanguage: string;
  country: string;
  countryName: string;
}

/**
 * Маппинг ISO-кода страны → локаль, язык, таймзона
 */
export const GEO_LOCALE_MAP: Record<string, GeoLocaleInfo> = {
  'RU': { language: 'ru-RU', languages: ['ru-RU', 'ru', 'en-US', 'en'], timezone: 'Europe/Moscow', acceptLanguage: 'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7', country: 'RU', countryName: 'Россия' },
  'DE': { language: 'de-DE', languages: ['de-DE', 'de', 'en-US', 'en'], timezone: 'Europe/Berlin', acceptLanguage: 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7', country: 'DE', countryName: 'Германия' },
  'US': { language: 'en-US', languages: ['en-US', 'en'], timezone: 'America/New_York', acceptLanguage: 'en-US,en;q=0.9', country: 'US', countryName: 'США' },
  'GB': { language: 'en-GB', languages: ['en-GB', 'en'], timezone: 'Europe/London', acceptLanguage: 'en-GB,en;q=0.9', country: 'GB', countryName: 'Великобритания' },
  'FR': { language: 'fr-FR', languages: ['fr-FR', 'fr', 'en-US', 'en'], timezone: 'Europe/Paris', acceptLanguage: 'fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7', country: 'FR', countryName: 'Франция' },
  'IT': { language: 'it-IT', languages: ['it-IT', 'it', 'en-US', 'en'], timezone: 'Europe/Rome', acceptLanguage: 'it-IT,it;q=0.9,en-US;q=0.8,en;q=0.7', country: 'IT', countryName: 'Италия' },
  'ES': { language: 'es-ES', languages: ['es-ES', 'es', 'en-US', 'en'], timezone: 'Europe/Madrid', acceptLanguage: 'es-ES,es;q=0.9,en-US;q=0.8,en;q=0.7', country: 'ES', countryName: 'Испания' },
  'PT': { language: 'pt-PT', languages: ['pt-PT', 'pt', 'en-US', 'en'], timezone: 'Europe/Lisbon', acceptLanguage: 'pt-PT,pt;q=0.9,en-US;q=0.8,en;q=0.7', country: 'PT', countryName: 'Португалия' },
  'NL': { language: 'nl-NL', languages: ['nl-NL', 'nl', 'en-US', 'en'], timezone: 'Europe/Amsterdam', acceptLanguage: 'nl-NL,nl;q=0.9,en-US;q=0.8,en;q=0.7', country: 'NL', countryName: 'Нидерланды' },
  'PL': { language: 'pl-PL', languages: ['pl-PL', 'pl', 'en-US', 'en'], timezone: 'Europe/Warsaw', acceptLanguage: 'pl-PL,pl;q=0.9,en-US;q=0.8,en;q=0.7', country: 'PL', countryName: 'Польша' },
  'CZ': { language: 'cs-CZ', languages: ['cs-CZ', 'cs', 'en-US', 'en'], timezone: 'Europe/Prague', acceptLanguage: 'cs-CZ,cs;q=0.9,en-US;q=0.8,en;q=0.7', country: 'CZ', countryName: 'Чехия' },
  'AT': { language: 'de-AT', languages: ['de-AT', 'de', 'en-US', 'en'], timezone: 'Europe/Vienna', acceptLanguage: 'de-AT,de;q=0.9,en-US;q=0.8,en;q=0.7', country: 'AT', countryName: 'Австрия' },
  'CH': { language: 'de-CH', languages: ['de-CH', 'de', 'fr-CH', 'fr', 'en'], timezone: 'Europe/Zurich', acceptLanguage: 'de-CH,de;q=0.9,fr;q=0.8,en;q=0.7', country: 'CH', countryName: 'Швейцария' },
  'SE': { language: 'sv-SE', languages: ['sv-SE', 'sv', 'en-US', 'en'], timezone: 'Europe/Stockholm', acceptLanguage: 'sv-SE,sv;q=0.9,en-US;q=0.8,en;q=0.7', country: 'SE', countryName: 'Швеция' },
  'NO': { language: 'nb-NO', languages: ['nb-NO', 'nb', 'en-US', 'en'], timezone: 'Europe/Oslo', acceptLanguage: 'nb-NO,nb;q=0.9,en-US;q=0.8,en;q=0.7', country: 'NO', countryName: 'Норвегия' },
  'FI': { language: 'fi-FI', languages: ['fi-FI', 'fi', 'en-US', 'en'], timezone: 'Europe/Helsinki', acceptLanguage: 'fi-FI,fi;q=0.9,en-US;q=0.8,en;q=0.7', country: 'FI', countryName: 'Финляндия' },
  'DK': { language: 'da-DK', languages: ['da-DK', 'da', 'en-US', 'en'], timezone: 'Europe/Copenhagen', acceptLanguage: 'da-DK,da;q=0.9,en-US;q=0.8,en;q=0.7', country: 'DK', countryName: 'Дания' },
  'UA': { language: 'uk-UA', languages: ['uk-UA', 'uk', 'ru-RU', 'ru', 'en'], timezone: 'Europe/Kiev', acceptLanguage: 'uk-UA,uk;q=0.9,ru;q=0.8,en;q=0.7', country: 'UA', countryName: 'Украина' },
  'BY': { language: 'be-BY', languages: ['be-BY', 'be', 'ru-RU', 'ru', 'en'], timezone: 'Europe/Minsk', acceptLanguage: 'be-BY,be;q=0.9,ru;q=0.8,en;q=0.7', country: 'BY', countryName: 'Беларусь' },
  'KZ': { language: 'kk-KZ', languages: ['kk-KZ', 'kk', 'ru-RU', 'ru', 'en'], timezone: 'Asia/Almaty', acceptLanguage: 'kk-KZ,kk;q=0.9,ru;q=0.8,en;q=0.7', country: 'KZ', countryName: 'Казахстан' },
  'TR': { language: 'tr-TR', languages: ['tr-TR', 'tr', 'en-US', 'en'], timezone: 'Europe/Istanbul', acceptLanguage: 'tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7', country: 'TR', countryName: 'Турция' },
  'JP': { language: 'ja-JP', languages: ['ja-JP', 'ja', 'en-US', 'en'], timezone: 'Asia/Tokyo', acceptLanguage: 'ja-JP,ja;q=0.9,en-US;q=0.8,en;q=0.7', country: 'JP', countryName: 'Япония' },
  'KR': { language: 'ko-KR', languages: ['ko-KR', 'ko', 'en-US', 'en'], timezone: 'Asia/Seoul', acceptLanguage: 'ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7', country: 'KR', countryName: 'Южная Корея' },
  'CN': { language: 'zh-CN', languages: ['zh-CN', 'zh', 'en-US', 'en'], timezone: 'Asia/Shanghai', acceptLanguage: 'zh-CN,zh;q=0.9,en-US;q=0.8,en;q=0.7', country: 'CN', countryName: 'Китай' },
  'IN': { language: 'hi-IN', languages: ['hi-IN', 'hi', 'en-IN', 'en'], timezone: 'Asia/Kolkata', acceptLanguage: 'hi-IN,hi;q=0.9,en-IN;q=0.8,en;q=0.7', country: 'IN', countryName: 'Индия' },
  'BR': { language: 'pt-BR', languages: ['pt-BR', 'pt', 'en-US', 'en'], timezone: 'America/Sao_Paulo', acceptLanguage: 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7', country: 'BR', countryName: 'Бразилия' },
  'CA': { language: 'en-CA', languages: ['en-CA', 'en', 'fr-CA', 'fr'], timezone: 'America/Toronto', acceptLanguage: 'en-CA,en;q=0.9,fr-CA;q=0.8,fr;q=0.7', country: 'CA', countryName: 'Канада' },
  'AU': { language: 'en-AU', languages: ['en-AU', 'en'], timezone: 'Australia/Sydney', acceptLanguage: 'en-AU,en;q=0.9', country: 'AU', countryName: 'Австралия' },
  'MX': { language: 'es-MX', languages: ['es-MX', 'es', 'en-US', 'en'], timezone: 'America/Mexico_City', acceptLanguage: 'es-MX,es;q=0.9,en-US;q=0.8,en;q=0.7', country: 'MX', countryName: 'Мексика' },
  'AR': { language: 'es-AR', languages: ['es-AR', 'es', 'en-US', 'en'], timezone: 'America/Argentina/Buenos_Aires', acceptLanguage: 'es-AR,es;q=0.9,en-US;q=0.8,en;q=0.7', country: 'AR', countryName: 'Аргентина' },
  'IL': { language: 'he-IL', languages: ['he-IL', 'he', 'en-US', 'en'], timezone: 'Asia/Jerusalem', acceptLanguage: 'he-IL,he;q=0.9,en-US;q=0.8,en;q=0.7', country: 'IL', countryName: 'Израиль' },
  'AE': { language: 'ar-AE', languages: ['ar-AE', 'ar', 'en-US', 'en'], timezone: 'Asia/Dubai', acceptLanguage: 'ar-AE,ar;q=0.9,en-US;q=0.8,en;q=0.7', country: 'AE', countryName: 'ОАЭ' },
  'RO': { language: 'ro-RO', languages: ['ro-RO', 'ro', 'en-US', 'en'], timezone: 'Europe/Bucharest', acceptLanguage: 'ro-RO,ro;q=0.9,en-US;q=0.8,en;q=0.7', country: 'RO', countryName: 'Румыния' },
  'BG': { language: 'bg-BG', languages: ['bg-BG', 'bg', 'en-US', 'en'], timezone: 'Europe/Sofia', acceptLanguage: 'bg-BG,bg;q=0.9,en-US;q=0.8,en;q=0.7', country: 'BG', countryName: 'Болгария' },
  'HU': { language: 'hu-HU', languages: ['hu-HU', 'hu', 'en-US', 'en'], timezone: 'Europe/Budapest', acceptLanguage: 'hu-HU,hu;q=0.9,en-US;q=0.8,en;q=0.7', country: 'HU', countryName: 'Венгрия' },
  'GR': { language: 'el-GR', languages: ['el-GR', 'el', 'en-US', 'en'], timezone: 'Europe/Athens', acceptLanguage: 'el-GR,el;q=0.9,en-US;q=0.8,en;q=0.7', country: 'GR', countryName: 'Греция' },
  'SK': { language: 'sk-SK', languages: ['sk-SK', 'sk', 'en-US', 'en'], timezone: 'Europe/Bratislava', acceptLanguage: 'sk-SK,sk;q=0.9,en-US;q=0.8,en;q=0.7', country: 'SK', countryName: 'Словакия' },
  'HR': { language: 'hr-HR', languages: ['hr-HR', 'hr', 'en-US', 'en'], timezone: 'Europe/Zagreb', acceptLanguage: 'hr-HR,hr;q=0.9,en-US;q=0.8,en;q=0.7', country: 'HR', countryName: 'Хорватия' },
  'LT': { language: 'lt-LT', languages: ['lt-LT', 'lt', 'en-US', 'en'], timezone: 'Europe/Vilnius', acceptLanguage: 'lt-LT,lt;q=0.9,en-US;q=0.8,en;q=0.7', country: 'LT', countryName: 'Литва' },
  'LV': { language: 'lv-LV', languages: ['lv-LV', 'lv', 'en-US', 'en'], timezone: 'Europe/Riga', acceptLanguage: 'lv-LV,lv;q=0.9,en-US;q=0.8,en;q=0.7', country: 'LV', countryName: 'Латвия' },
  'EE': { language: 'et-EE', languages: ['et-EE', 'et', 'en-US', 'en'], timezone: 'Europe/Tallinn', acceptLanguage: 'et-EE,et;q=0.9,en-US;q=0.8,en;q=0.7', country: 'EE', countryName: 'Эстония' },
  'GE': { language: 'ka-GE', languages: ['ka-GE', 'ka', 'ru-RU', 'ru', 'en'], timezone: 'Asia/Tbilisi', acceptLanguage: 'ka-GE,ka;q=0.9,ru;q=0.8,en;q=0.7', country: 'GE', countryName: 'Грузия' },
  'MD': { language: 'ro-MD', languages: ['ro-MD', 'ro', 'ru-RU', 'ru', 'en'], timezone: 'Europe/Chisinau', acceptLanguage: 'ro-MD,ro;q=0.9,ru;q=0.8,en;q=0.7', country: 'MD', countryName: 'Молдова' },
  'UZ': { language: 'uz-UZ', languages: ['uz-UZ', 'uz', 'ru-RU', 'ru', 'en'], timezone: 'Asia/Tashkent', acceptLanguage: 'uz-UZ,uz;q=0.9,ru;q=0.8,en;q=0.7', country: 'UZ', countryName: 'Узбекистан' },
};

/**
 * Получить локаль по коду страны.
 * Fallback — русская локаль.
 */
export function getLocaleByCountry(countryCode: string): GeoLocaleInfo {
  const upper = countryCode.toUpperCase();
  return GEO_LOCALE_MAP[upper] || GEO_LOCALE_MAP['RU'];
}

/**
 * Список всех поддерживаемых стран для UI-селектора
 */
export function getCountryList(): Array<{ code: string; name: string }> {
  return Object.entries(GEO_LOCALE_MAP).map(([code, info]) => ({
    code,
    name: info.countryName,
  })).sort((a, b) => a.name.localeCompare(b.name, 'ru'));
}

/**
 * Определение страны по IP через бесплатный API (ip-api.com)
 * Работает и в браузере, и в Electron
 * Лимит: 45 запросов/мин
 */
export async function detectCountryByIP(ip: string): Promise<string | null> {
  try {
    const res = await fetch(`http://ip-api.com/json/${ip}?fields=countryCode`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.countryCode || null;
  } catch {
    return null;
  }
}

/**
 * Пакетное определение стран для массива IP
 * ip-api.com поддерживает batch: POST http://ip-api.com/batch
 */
export async function detectCountriesBatch(ips: string[]): Promise<Record<string, string>> {
  const result: Record<string, string> = {};
  if (ips.length === 0) return result;

  try {
    const body = ips.slice(0, 100).map(ip => ({ query: ip, fields: 'countryCode,query' }));
    const res = await fetch('http://ip-api.com/batch?fields=countryCode,query', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return result;
    const data = await res.json();
    if (Array.isArray(data)) {
      for (const item of data) {
        if (item.query && item.countryCode) {
          result[item.query] = item.countryCode;
        }
      }
    }
  } catch {
    // Fallback: поочерёдное определение
    for (const ip of ips.slice(0, 10)) {
      const country = await detectCountryByIP(ip);
      if (country) result[ip] = country;
    }
  }
  return result;
}
