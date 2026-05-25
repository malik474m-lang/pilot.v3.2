# Патч для electron/main.cjs

## Что добавить

### 1. В начало файла — импорт нового модуля

Найдите блок импортов:
```js
const { BrowserAutomation } = require('./browser-automation.cjs');
const { RuCaptchaAPI } = require('./rucaptcha-api.cjs');
```

Добавьте после них:
```js
const { WhatIsMyBrowserAPI } = require('./whatismybrowser-api.cjs');
```

### 2. В блок IPC-хендлеров — два новых обработчика

Добавьте в любое удобное место (например, рядом с `rucaptcha-balance`):

```js
// ============================================================
// WhatIsMyBrowser — индивидуальная валидация User-Agent
// ============================================================
ipcMain.handle('whatismybrowser-validate-ua', async (event, { apiKey, userAgent, thresholds }) => {
  try {
    if (!apiKey || typeof apiKey !== 'string' || apiKey.trim().length === 0) {
      return { success: false, error: 'API ключ WhatIsMyBrowser не указан' };
    }
    if (!userAgent || typeof userAgent !== 'string') {
      return { success: false, error: 'User-Agent не указан' };
    }

    const api = new WhatIsMyBrowserAPI(apiKey.trim());
    const result = await api.validateUserAgent(userAgent, thresholds || {});
    return result;
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// Проверка ключа WhatIsMyBrowser + информация об аккаунте
ipcMain.handle('whatismybrowser-account', async (event, apiKey) => {
  try {
    if (!apiKey || typeof apiKey !== 'string' || apiKey.trim().length === 0) {
      return { success: false, error: 'API ключ не указан' };
    }
    const api = new WhatIsMyBrowserAPI(apiKey.trim());
    return await api.getAccountInfo();
  } catch (error) {
    return { success: false, error: error.message };
  }
});
```

### ⚠️ Важно

После изменений **полный перезапуск Electron** (Ctrl+C → `npm run electron:dev`). Hot-reload main-процесс не подхватит.
