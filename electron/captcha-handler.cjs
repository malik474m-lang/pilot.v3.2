/**
 * TrafficBot Pro — Universal Captcha Handler
 *
 * Автоматическое обнаружение и решение всех типов капчи на страницах Puppeteer.
 *
 * Использование (внутри browser-automation.cjs):
 *
 *   const { setupCaptchaHandler } = require('./captcha-handler.cjs');
 *
 *   async createPage(profileId) {
 *     const page = await this.browser.newPage();
 *     // ... ваш существующий код настройки fingerprint ...
 *
 *     // Подключаем авторазгадывание капчи:
 *     await setupCaptchaHandler(page, {
 *       solver: this.captchaSolver,
 *       proxy: profileProxy,        // (опц.) для повышения доверия токена
 *       userAgent: profileUA,       // (опц.)
 *       onLog: (level, msg) => this.onLog?.(level, msg),
 *     });
 *
 *     return page;
 *   }
 */

const CHECK_INTERVAL_MS = 3000;     // как часто сканировать страницу
const SAME_CAPTCHA_COOLDOWN = 60000; // не пытаться решать ту же капчу чаще, чем раз в минуту

/**
 * Главная функция — подключает авторазгадывание к Puppeteer-странице.
 */
async function setupCaptchaHandler(page, options = {}) {
  const {
    solver,
    proxy = null,
    userAgent = null,
    onLog = () => {},
    autoSolve = true,        // если false — только детект, без решения
    checkInterval = CHECK_INTERVAL_MS,
  } = options;

  if (!solver) {
    onLog('warn', '⚠️ Captcha handler: solver не передан, авторазгадывание отключено');
    return;
  }

  // Кэш уже обработанных капч (sitekey → timestamp)
  const handled = new Map();

  const isCooldown = (key) => {
    const last = handled.get(key);
    return last && Date.now() - last < SAME_CAPTCHA_COOLDOWN;
  };

  const markHandled = (key) => {
    handled.set(key, Date.now());
  };

  // Основная процедура сканирования
  const scan = async () => {
    if (page.isClosed()) return;

    try {
      const detected = await detectCaptcha(page);
      if (!detected) return;

      const cacheKey = `${detected.type}:${detected.siteKey || detected.imageSrc || detected.url}`;
      if (isCooldown(cacheKey)) return;
      markHandled(cacheKey);

      onLog('info', `🤖 Обнаружена капча [${detected.type}] на ${page.url()}`);

      if (!autoSolve) return;

      const pageUrl = page.url();
      const solveOptions = { proxy, userAgent, proxyType: 'HTTP' };
      let result;

      switch (detected.type) {
        case 'recaptcha-v2':
          result = await solver.solveRecaptchaV2(detected.siteKey, pageUrl, {
            ...solveOptions,
            invisible: detected.invisible,
          });
          if (result.success) {
            await injectRecaptchaToken(page, result.solution);
          }
          break;

        case 'recaptcha-v3':
          result = await solver.solveRecaptchaV3(
            detected.siteKey,
            pageUrl,
            detected.action || 'verify',
            0.3,
            solveOptions
          );
          if (result.success) {
            await injectRecaptchaToken(page, result.solution);
          }
          break;

        case 'hcaptcha':
          result = await solver.solveHCaptcha(detected.siteKey, pageUrl, solveOptions);
          if (result.success) {
            await injectHCaptchaToken(page, result.solution);
          }
          break;

        case 'turnstile':
          result = await solver.solveTurnstile(detected.siteKey, pageUrl, {
            ...solveOptions,
            action: detected.action,
            cData: detected.cData,
          });
          if (result.success) {
            await injectTurnstileToken(page, result.solution);
          }
          break;

        case 'yandex-smart':
          result = await solver.solveYandexSmart(detected.siteKey, pageUrl, solveOptions);
          if (result.success) {
            await injectYandexToken(page, result.solution);
          }
          break;

        case 'image':
          result = await solveImageCaptcha(page, solver, detected, solveOptions);
          break;

        default:
          onLog('warn', `Неизвестный тип капчи: ${detected.type}`);
          return;
      }

      if (result && result.success) {
        onLog('success', `✅ Капча [${detected.type}] решена за ${formatPrice(detected.type)}`);
        // Триггерим колбэки и пробуем сабмитить форму
        await triggerCallbacksAndSubmit(page, detected.type);
      } else {
        const err = result?.error || 'unknown';
        onLog('error', `❌ Не удалось решить капчу [${detected.type}]: ${err}`);
        // Сбрасываем кэш — попробуем ещё раз через минуту
        handled.delete(cacheKey);
      }
    } catch (err) {
      onLog('error', `Captcha handler error: ${err.message}`);
    }
  };

  // Запускаем сканирование при загрузке страницы и периодически
  page.on('domcontentloaded', () => {
    setTimeout(scan, 1500); // даём JS капчи отрендериться
  });

  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) {
      setTimeout(scan, 1500);
    }
  });

  const intervalId = setInterval(() => {
    if (page.isClosed()) {
      clearInterval(intervalId);
      return;
    }
    scan();
  }, checkInterval);

  page.once('close', () => {
    clearInterval(intervalId);
  });
}

function formatPrice(type) {
  const prices = {
    'image': '~0.05₽',
    'recaptcha-v2': '~0.06₽',
    'recaptcha-v3': '~0.10₽',
    'hcaptcha': '~0.10₽',
    'turnstile': '~0.10₽',
    'yandex-smart': '~0.10₽',
  };
  return prices[type] || '?';
}

// ============================================================
// ДЕТЕКТОР КАПЧИ
// Возвращает: null | { type, siteKey, ...extras } | { type: 'image', imageSrc, inputSelector }
// ============================================================
async function detectCaptcha(page) {
  try {
    return await page.evaluate(() => {
      // --- 1. Yandex SmartCaptcha ---
      const yandexEl = document.querySelector(
        '.smart-captcha[data-sitekey], [class*="SmartCaptcha"][data-sitekey], div[data-sitekey][class*="captcha" i]'
      );
      if (yandexEl) {
        const sitekey = yandexEl.getAttribute('data-sitekey');
        if (sitekey) return { type: 'yandex-smart', siteKey: sitekey };
      }
      // Альтернативный детект через iframe
      const yandexIframe = document.querySelector('iframe[src*="smartcaptcha.yandexcloud"], iframe[src*="captcha-api.yandex"]');
      if (yandexIframe) {
        // Пытаемся найти sitekey в скриптах
        const scripts = document.querySelectorAll('script');
        for (const s of scripts) {
          const m = s.textContent.match(/sitekey['":\s]+([a-zA-Z0-9_-]+)/);
          if (m) return { type: 'yandex-smart', siteKey: m[1] };
        }
      }

      // --- 2. Cloudflare Turnstile ---
      const turnstileEl = document.querySelector('.cf-turnstile[data-sitekey], div[data-sitekey][class*="turnstile" i]');
      if (turnstileEl) {
        return {
          type: 'turnstile',
          siteKey: turnstileEl.getAttribute('data-sitekey'),
          action: turnstileEl.getAttribute('data-action') || undefined,
          cData: turnstileEl.getAttribute('data-cdata') || undefined,
        };
      }
      const turnstileIframe = document.querySelector('iframe[src*="challenges.cloudflare.com"]');
      if (turnstileIframe) {
        // Пытаемся найти sitekey в URL или DOM
        const src = turnstileIframe.getAttribute('src') || '';
        const m = src.match(/[?&]sitekey=([^&]+)/);
        if (m) return { type: 'turnstile', siteKey: decodeURIComponent(m[1]) };
      }

      // --- 3. hCaptcha ---
      const hcaptchaEl = document.querySelector('.h-captcha[data-sitekey], [data-sitekey][data-hcaptcha-widget-id]');
      if (hcaptchaEl) {
        return {
          type: 'hcaptcha',
          siteKey: hcaptchaEl.getAttribute('data-sitekey'),
        };
      }
      const hcaptchaIframe = document.querySelector('iframe[src*="hcaptcha.com"]');
      if (hcaptchaIframe) {
        const src = hcaptchaIframe.getAttribute('src') || '';
        const m = src.match(/sitekey=([^&]+)/);
        if (m) return { type: 'hcaptcha', siteKey: decodeURIComponent(m[1]) };
      }

      // --- 4. reCAPTCHA (v2 чекбокс или v3) ---
      const recaptchaEl = document.querySelector('.g-recaptcha[data-sitekey], div[data-sitekey][class*="recaptcha" i]');
      if (recaptchaEl) {
        const sitekey = recaptchaEl.getAttribute('data-sitekey');
        const size = recaptchaEl.getAttribute('data-size');
        return {
          type: 'recaptcha-v2',
          siteKey: sitekey,
          invisible: size === 'invisible',
        };
      }
      // v3 — обычно невидимая, ищем по __recaptcha_cfg или скриптам
      if (window.___grecaptcha_cfg && window.___grecaptcha_cfg.clients) {
        try {
          const clients = window.___grecaptcha_cfg.clients;
          for (const id in clients) {
            const client = clients[id];
            // Достаём sitekey из глубоко вложенной структуры
            const stack = [client];
            while (stack.length) {
              const cur = stack.pop();
              if (cur && typeof cur === 'object') {
                if (cur.sitekey) {
                  return { type: 'recaptcha-v3', siteKey: cur.sitekey, action: 'verify' };
                }
                for (const k in cur) {
                  if (cur[k] && typeof cur[k] === 'object') stack.push(cur[k]);
                }
              }
            }
          }
        } catch (e) {}
      }
      const recaptchaIframe = document.querySelector('iframe[src*="recaptcha/api2"], iframe[src*="recaptcha/enterprise"]');
      if (recaptchaIframe) {
        const src = recaptchaIframe.getAttribute('src') || '';
        const m = src.match(/[?&]k=([^&]+)/);
        if (m) return { type: 'recaptcha-v2', siteKey: decodeURIComponent(m[1]) };
      }

      // --- 5. Image CAPTCHA (картинка с текстом) ---
      const imgCaptcha = document.querySelector(
        'img[src*="captcha" i], img[alt*="captcha" i], img[id*="captcha" i], img[class*="captcha" i]'
      );
      if (imgCaptcha) {
        // Ищем ближайшее поле ввода
        let inputSel = null;
        const form = imgCaptcha.closest('form');
        if (form) {
          const input = form.querySelector('input[type="text"]:not([readonly]):not([disabled])');
          if (input) {
            inputSel = input.id ? `#${input.id}` :
                       input.name ? `input[name="${input.name}"]` : null;
          }
        }
        return {
          type: 'image',
          imageSrc: imgCaptcha.src,
          imageSelector: imgCaptcha.id ? `#${imgCaptcha.id}` :
                         imgCaptcha.className ? `img.${imgCaptcha.className.split(' ')[0]}` : null,
          inputSelector: inputSel,
        };
      }

      return null;
    });
  } catch (err) {
    return null;
  }
}

// ============================================================
// ИНЪЕКЦИЯ ТОКЕНОВ В СТРАНИЦУ
// ============================================================

async function injectRecaptchaToken(page, token) {
  await page.evaluate((tok) => {
    // 1) Заполняем все textarea с id=g-recaptcha-response*
    document.querySelectorAll('textarea[id^="g-recaptcha-response"]').forEach(el => {
      el.value = tok;
      el.innerHTML = tok;
      el.style.display = '';
    });
    // 2) Если нет textarea — создаём
    if (!document.querySelector('textarea[id="g-recaptcha-response"]')) {
      const ta = document.createElement('textarea');
      ta.id = 'g-recaptcha-response';
      ta.name = 'g-recaptcha-response';
      ta.value = tok;
      ta.style.display = 'none';
      document.body.appendChild(ta);
    }
    // 3) Триггерим callback reCAPTCHA (для невидимой)
    try {
      if (window.___grecaptcha_cfg && window.___grecaptcha_cfg.clients) {
        const clients = window.___grecaptcha_cfg.clients;
        for (const id in clients) {
          const stack = [clients[id]];
          while (stack.length) {
            const cur = stack.pop();
            if (cur && typeof cur === 'object') {
              if (typeof cur.callback === 'function') {
                try { cur.callback(tok); } catch (e) {}
              }
              for (const k in cur) {
                if (cur[k] && typeof cur[k] === 'object') stack.push(cur[k]);
              }
            }
          }
        }
      }
    } catch (e) {}
  }, token);
}

async function injectHCaptchaToken(page, token) {
  await page.evaluate((tok) => {
    // hCaptcha заполняет ОБА поля
    ['h-captcha-response', 'g-recaptcha-response'].forEach(name => {
      document.querySelectorAll(`[name="${name}"]`).forEach(el => {
        el.value = tok;
        if (el.tagName === 'TEXTAREA') el.innerHTML = tok;
      });
    });
    // Создаём поле, если его нет
    if (!document.querySelector('[name="h-captcha-response"]')) {
      const ta = document.createElement('textarea');
      ta.name = 'h-captcha-response';
      ta.value = tok;
      ta.style.display = 'none';
      document.body.appendChild(ta);
    }
  }, token);
}

async function injectTurnstileToken(page, token) {
  await page.evaluate((tok) => {
    document.querySelectorAll('[name="cf-turnstile-response"]').forEach(el => {
      el.value = tok;
    });
    if (!document.querySelector('[name="cf-turnstile-response"]')) {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = 'cf-turnstile-response';
      input.value = tok;
      document.body.appendChild(input);
    }
  }, token);
}

async function injectYandexToken(page, token) {
  await page.evaluate((tok) => {
    document.querySelectorAll('[name="smart-token"]').forEach(el => {
      el.value = tok;
    });
    if (!document.querySelector('[name="smart-token"]')) {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = 'smart-token';
      input.value = tok;
      document.body.appendChild(input);
    }
    // Триггерим колбэк, если Яндекс капча его ждёт
    try {
      if (window.smartCaptcha && typeof window.smartCaptcha.execute === 'function') {
        // ничего — токен уже в input
      }
    } catch (e) {}
  }, token);
}

// ============================================================
// IMAGE CAPTCHA — скачиваем картинку, отправляем, вводим ответ
// ============================================================
async function solveImageCaptcha(page, solver, detected, solveOptions) {
  if (!detected.imageSrc) {
    return { success: false, error: 'Image src not found' };
  }

  try {
    // Скачиваем картинку через контекст браузера (используя те же cookies/прокси)
    const base64 = await page.evaluate(async (src) => {
      const response = await fetch(src);
      const blob = await response.blob();
      return await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.readAsDataURL(blob);
      });
    }, detected.imageSrc);

    if (!base64) {
      return { success: false, error: 'Failed to download captcha image' };
    }

    const result = await solver.solveImage(base64, solveOptions);

    if (result.success && detected.inputSelector) {
      // Вводим решение в поле
      await page.evaluate((sel, text) => {
        const input = document.querySelector(sel);
        if (input) {
          input.value = text;
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }, detected.inputSelector, result.solution);
    }

    return result;
  } catch (err) {
    return { success: false, error: err.message };
  }
}

// ============================================================
// Триггер callback'ов и попытка submit формы
// ============================================================
async function triggerCallbacksAndSubmit(page, type) {
  try {
    await page.evaluate((capType) => {
      // Yandex — пытаемся вызвать колбэк
      if (capType === 'yandex-smart' && window.smartCaptcha) {
        try {
          // Большинство реализаций сами подхватывают input
        } catch (e) {}
      }

      // Ищем кнопку submit в форме, где есть поле капчи
      const candidates = [
        '[name="g-recaptcha-response"]',
        '[name="h-captcha-response"]',
        '[name="cf-turnstile-response"]',
        '[name="smart-token"]',
      ];

      for (const sel of candidates) {
        const el = document.querySelector(sel);
        if (!el) continue;
        const form = el.closest('form');
        if (!form) continue;

        // Не сабмитим автоматически Yandex search/login форму — пусть это решает основной код
        // Только триггерим события, чтобы JS на странице понял, что капча решена
        const submitBtn = form.querySelector('button[type="submit"], input[type="submit"]');
        if (submitBtn && !submitBtn.disabled) {
          // НЕ кликаем автоматически — это потенциально опасно.
          // Просто диспатчим события на поле капчи:
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }
        break;
      }
    }, type);
  } catch (e) {
    // ignore
  }
}

module.exports = { setupCaptchaHandler, detectCaptcha };
