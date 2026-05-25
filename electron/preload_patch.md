# Патч для electron/preload.cjs

## Что добавить

Внутрь объекта `contextBridge.exposeInMainWorld('electronAPI', { ... })` добавьте две новые строки рядом с другими методами WhatIsMyBrowser/RuCaptcha.

Найдите место, где у вас, например:
```js
getRuCaptchaBalance: (apiKey) => ipcRenderer.invoke('rucaptcha-balance', apiKey),
```

Добавьте после него (или в любом удобном месте):

```js
// WhatIsMyBrowser — индивидуальная валидация UA профиля
validateUserAgent: (apiKey, userAgent, thresholds) =>
  ipcRenderer.invoke('whatismybrowser-validate-ua', { apiKey, userAgent, thresholds }),

// WhatIsMyBrowser — информация об аккаунте/баланс запросов
getWhatIsMyBrowserAccount: (apiKey) =>
  ipcRenderer.invoke('whatismybrowser-account', apiKey),
```

## ⚠️ Важно

После изменений **полный перезапуск Electron** (Ctrl+C → `npm run electron:dev`).
