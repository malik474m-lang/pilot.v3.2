/**
 * TrafficBot Pro — Antidetect Profile Checker
 *
 * Проверка профиля через детекторы антидетекта:
 *   - bot.sannysoft.com — webdriver, plugins, languages, WebGL, Chrome runtime
 *   - pixelscan.net — согласованность fingerprint
 *   - abrahamjuliot.github.io/creepjs — Trust score, lies, уникальность
 *
 * Возвращает структурированный результат для отображения в UI.
 */

const DETECTORS = {
  sannysoft: {
    url: 'https://bot.sannysoft.com/',
    waitMs: 8000,
  },
  pixelscan: {
    url: 'https://pixelscan.net/',
    waitMs: 12000,
  },
  creepjs: {
    url: 'https://abrahamjuliot.github.io/creepjs/',
    waitMs: 15000,
  },
};

/**
 * Главная функция проверки — открывает 3 детектора, парсит результаты
 *
 * @param {BrowserAutomation} automation - инстанс автоматизации
 * @param {object} profile - профиль пользователя
 * @param {object} onProgress - callback(stage, message)
 */
async function checkProfileAntidetect(automation, profile, onProgress = () => {}) {
  if (!automation || !automation.browser) {
    return {
      success: false,
      error: 'Automation не запущен',
    };
  }

  automation.setProfile(profile.id, profile);
  const page = await automation.createPage(profile.id);

  const results = {
    success: true,
    profileId: profile.id,
    checkedAt: Date.now(),
    sannysoft: null,
    pixelscan: null,
    creepjs: null,
    overall: null,
  };

  try {
    // 1. bot.sannysoft.com
    onProgress('sannysoft', '🤖 Проверка bot.sannysoft.com...');
    try {
      results.sannysoft = await checkSannysoft(page);
    } catch (e) {
      results.sannysoft = { error: e.message };
    }

    // 2. pixelscan.net
    onProgress('pixelscan', '🔍 Проверка pixelscan.net...');
    try {
      results.pixelscan = await checkPixelscan(page);
    } catch (e) {
      results.pixelscan = { error: e.message };
    }

    // 3. creepjs
    onProgress('creepjs', '🧪 Проверка creepjs...');
    try {
      results.creepjs = await checkCreepjs(page);
    } catch (e) {
      results.creepjs = { error: e.message };
    }

    // Финальная оценка
    results.overall = calculateOverallScore(results);

    onProgress('done', '✅ Проверка завершена');

    return results;
  } finally {
    try { await page.close(); } catch (e) {}
    automation.removeProfile(profile.id);
  }
}

// ============================================================
// 1. bot.sannysoft.com
// ============================================================
async function checkSannysoft(page) {
  await page.goto(DETECTORS.sannysoft.url, {
    waitUntil: 'domcontentloaded',
    timeout: 30000,
  });

  // Ждём пока все JS-тесты отработают
  await new Promise(r => setTimeout(r, DETECTORS.sannysoft.waitMs));

  // Парсим таблицу с тестами
  const data = await page.evaluate(() => {
    const tests = [];
    const rows = document.querySelectorAll('table tr');

    rows.forEach(row => {
      const cells = row.querySelectorAll('td');
      if (cells.length < 2) return;

      const name = (cells[0]?.textContent || '').trim();
      const valueCell = cells[1];
      const value = (valueCell?.textContent || '').trim();
      if (!name) return;

      // Sannysoft красит ячейки фоном: красный = плохо, зелёный = хорошо
      const bgColor = valueCell?.style?.backgroundColor || '';
      const className = valueCell?.className || '';

      let status = 'unknown';
      if (bgColor.includes('255') && bgColor.includes('0, 0)') || className.includes('failed')) {
        status = 'failed';
      } else if (className.includes('passed') || /passed|ok/i.test(value)) {
        status = 'passed';
      } else if (value.length > 0) {
        // Эвристика: если значение содержит "missing", "absent" — плохо
        if (/missing|absent|no value|undefined/i.test(value)) {
          status = 'failed';
        } else if (value.length < 100) {
          status = 'passed';
        }
      }

      tests.push({ name, value: value.slice(0, 80), status });
    });

    return tests;
  });

  const total = data.length;
  const passed = data.filter(t => t.status === 'passed').length;
  const failed = data.filter(t => t.status === 'failed').length;
  const score = total > 0 ? Math.round((passed / total) * 100) : 0;

  return {
    score,
    total,
    passed,
    failed,
    tests: data.slice(0, 20), // первые 20 для UI
  };
}

// ============================================================
// 2. pixelscan.net
// ============================================================
async function checkPixelscan(page) {
  await page.goto(DETECTORS.pixelscan.url, {
    waitUntil: 'domcontentloaded',
    timeout: 30000,
  });

  // pixelscan делает кучу JS-проверок асинхронно
  await new Promise(r => setTimeout(r, DETECTORS.pixelscan.waitMs));

  const data = await page.evaluate(() => {
    // pixelscan показывает общий статус в виде "Consistent" / "Inconsistent"
    // или зелёного/красного индикатора
    const text = document.body.innerText || '';

    // Ищем ключевые маркеры
    const consistent = /consistent|valid|no bot/i.test(text) && !/inconsistent|invalid|bot detected/i.test(text);
    const isBotDetected = /bot detected|automation detected|inconsistent/i.test(text);

    // Пробуем найти конкретные метрики
    const metrics = [];

    // Ищем элементы с классом, содержащим status/result
    document.querySelectorAll('[class*="result"], [class*="status"], [class*="check"], [class*="test"]').forEach(el => {
      const label = el.querySelector('h3, h4, .label, .title, span')?.textContent?.trim();
      const value = el.querySelector('.value, .status-text, p, span:last-child')?.textContent?.trim();
      if (label && value && label.length < 50 && value.length < 100) {
        metrics.push({ label, value });
      }
    });

    return {
      consistent,
      isBotDetected,
      pageTitle: document.title,
      metrics: metrics.slice(0, 10),
      pageUrl: window.location.href,
    };
  });

  let score = 50;
  if (data.consistent) score = 90;
  if (data.isBotDetected) score = 20;

  return {
    score,
    consistent: data.consistent,
    isBotDetected: data.isBotDetected,
    metrics: data.metrics,
  };
}

// ============================================================
// 3. creepjs (самый строгий)
// ============================================================
async function checkCreepjs(page) {
  await page.goto(DETECTORS.creepjs.url, {
    waitUntil: 'domcontentloaded',
    timeout: 45000,
  });

  // creepjs очень тяжёлый — ждём дольше
  await new Promise(r => setTimeout(r, DETECTORS.creepjs.waitMs));

  const data = await page.evaluate(() => {
    // creepjs показывает Trust Score в виде "XX%"
    const text = document.body.innerText || '';

    // Поиск Trust Score: формат "{X}% trust score"
    let trustScore = null;
    const trustMatch = text.match(/(\d+(?:\.\d+)?)\s*%\s*(?:trust\s*score|трастовый)/i);
    if (trustMatch) trustScore = parseFloat(trustMatch[1]);

    // Альтернативный поиск — большое число с % рядом со словом "trust"
    if (trustScore === null) {
      const altMatch = text.match(/trust[^\d]{0,30}(\d{1,3})/i);
      if (altMatch) trustScore = parseInt(altMatch[1], 10);
    }

    // Количество "lies" (несоответствий)
    let liesCount = null;
    const liesMatch = text.match(/(\d+)\s*(?:lies|ложь|fake)/i);
    if (liesMatch) liesCount = parseInt(liesMatch[1], 10);

    // Fingerprint hash
    let fpHash = null;
    const hashMatch = text.match(/fingerprint[^a-z0-9]{0,10}([a-f0-9]{8,})/i);
    if (hashMatch) fpHash = hashMatch[1].slice(0, 16);

    // Bot detection
    const isBot = /bot[\s:]+(?:true|yes|detected)/i.test(text);

    // Ищем основные метрики
    const checks = [];
    document.querySelectorAll('.visitor-info, .info, [class*="result"]').forEach(el => {
      const label = el.querySelector('strong, b, .label')?.textContent?.trim();
      const value = el.querySelector('.value, span:last-child')?.textContent?.trim();
      if (label && value && label.length < 60) {
        checks.push({ label, value: value.slice(0, 80) });
      }
    });

    return {
      trustScore,
      liesCount,
      fpHash,
      isBot,
      checks: checks.slice(0, 15),
    };
  });

  // Если trustScore не нашли — ставим по эвристикам
  let score = data.trustScore;
  if (score === null) {
    score = data.isBot ? 30 : 60;
    if (data.liesCount !== null) {
      score -= Math.min(40, data.liesCount * 5);
    }
    score = Math.max(0, Math.min(100, score));
  }

  return {
    score: Math.round(score),
    trustScore: data.trustScore,
    liesCount: data.liesCount,
    fpHash: data.fpHash,
    isBot: data.isBot,
    checks: data.checks,
  };
}

// ============================================================
// Общая оценка
// ============================================================
function calculateOverallScore(results) {
  const scores = [];
  if (results.sannysoft && !results.sannysoft.error && typeof results.sannysoft.score === 'number') {
    scores.push({ name: 'Sannysoft', score: results.sannysoft.score, weight: 30 });
  }
  if (results.pixelscan && !results.pixelscan.error && typeof results.pixelscan.score === 'number') {
    scores.push({ name: 'Pixelscan', score: results.pixelscan.score, weight: 30 });
  }
  if (results.creepjs && !results.creepjs.error && typeof results.creepjs.score === 'number') {
    scores.push({ name: 'CreepJS', score: results.creepjs.score, weight: 40 });
  }

  if (scores.length === 0) {
    return { score: 0, rating: 'bad', label: 'Не удалось проверить' };
  }

  const totalWeight = scores.reduce((s, x) => s + x.weight, 0);
  const weighted = scores.reduce((s, x) => s + x.score * x.weight, 0);
  const finalScore = Math.round(weighted / totalWeight);

  let rating, label;
  if (finalScore >= 85) { rating = 'excellent'; label = 'Отличная защита'; }
  else if (finalScore >= 70) { rating = 'good';      label = 'Хорошая защита'; }
  else if (finalScore >= 50) { rating = 'warning';   label = 'Средняя защита'; }
  else                       { rating = 'bad';       label = 'Слабая защита'; }

  return { score: finalScore, rating, label, details: scores };
}

module.exports = { checkProfileAntidetect };
