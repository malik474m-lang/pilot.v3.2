# TrafficBot Pro v2.0 — Исправления v1

## 🔧 Что исправлено

### Проблема 1: Прокси не работали в Desktop режиме
### Проблема 2: Topvisor не проверял баланс и позиции
### Проблема 3: Не было кнопки проверки прокси

### Решение
Добавлена полная интеграция:

**Прокси:**
1. `electron/main.cjs` — IPC-хендлеры `check-proxy`, `check-proxies-batch`
2. `electron/preload.cjs` — Bridge с методами `checkProxy`, `checkProxiesBatch`
3. `electron/browser-automation.cjs` — Puppeteer с `--proxy-server` и `page.authenticate()`
4. `src/components/ProxyManager.tsx` — UI с кнопкой **"Проверить все"**

**Topvisor:**
1. `electron/main.cjs` — IPC-хендлеры:
   - `get-topvisor-balance` — проверка баланса
   - `topvisor-get-projects` — список проектов
   - `topvisor-get-positions` — получение позиций
   - `topvisor-check-positions` — запуск проверки
   - `topvisor-get-keywords` — ключевые слова
2. `electron/preload.cjs` — Все методы Topvisor API
3. `src/components/TopvisorPanel.tsx` — Полноценный UI с проектами и позициями
4. `src/components/ApiSettings.tsx` — Исправлена проверка баланса

---

## 📁 Структура файлов v1

```
v1/
├── electron/
│   ├── main.cjs                 # ЗАМЕНИТЬ: + Topvisor API
│   ├── preload.cjs              # ЗАМЕНИТЬ: + методы Topvisor
│   ├── browser-automation.cjs   # ЗАМЕНИТЬ: Puppeteer с прокси
│   └── proxy-manager.cjs        # НОВЫЙ: Управление прокси
├── src/
│   ├── store/
│   │   └── appStore.ts          # ЗАМЕНИТЬ: + checkProxy
│   └── components/
│       ├── ProxyManager.tsx     # ЗАМЕНИТЬ: + "Проверить все"
│       ├── TopvisorPanel.tsx    # ЗАМЕНИТЬ: Полный Topvisor
│       └── ApiSettings.tsx      # ЗАМЕНИТЬ: + проверка баланса
├── package.json                 # ЗАМЕНИТЬ: Зависимости
├── electron-builder.json        # НОВЫЙ: Конфигурация сборки
├── index.js                     # НОВЫЙ: Entry point
├── START.bat                    # НОВЫЙ: Запуск Web версии
├── START-ELECTRON.bat           # НОВЫЙ: Запуск Desktop версии
└── BUILD-EXE.bat                # НОВЫЙ: Сборка EXE
```

---

## 🚀 Как использовать

### Вариант 1: Скопировать файлы вручную
1. Создайте папку `electron/` в корне проекта (если нет)
2. Скопируйте файлы из `v1/electron/` в `electron/`
3. Замените `src/store/appStore.ts`
4. Замените `src/components/ProxyManager.tsx`
5. Замените `src/components/TopvisorPanel.tsx`
6. Замените `src/components/ApiSettings.tsx`
7. Замените `package.json`
8. Скопируйте `.bat` файлы и `index.js` в корень

### Вариант 2: Использовать папку v1 как проект
1. Скопируйте остальные файлы из `src/` (компоненты, стили)
2. Запустите `npm install`
3. Запустите `START-ELECTRON.bat`

---

## 🌐 Как теперь работают прокси

### 1. Запуск браузера с прокси
```javascript
// electron/browser-automation.cjs
const launchOptions = {
  args: [
    `--proxy-server=${protocol}://${proxy.address}:${proxy.port}`
  ]
};
puppeteer.launch(launchOptions);
```

### 2. Аутентификация прокси (логин/пароль)
```javascript
// electron/browser-automation.cjs
if (proxy.login && proxy.password) {
  await page.authenticate({
    username: proxy.login,
    password: proxy.password,
  });
}
```

### 3. Привязка прокси к профилю
```javascript
// src/store/appStore.ts
const proxy = getProxyForProfile(profile, proxies, useProxies);
await api.runSearchTask({ profile, task, proxy, behaviorSettings });
```

### 4. Проверка прокси
```javascript
// electron/browser-automation.cjs
static async checkProxy(proxy) {
  const browser = await puppeteer.launch({
    args: [`--proxy-server=${proxyString}`]
  });
  const page = await browser.newPage();
  await page.authenticate({ username, password });
  await page.goto('https://httpbin.org/ip');
  // Извлекаем IP из ответа
}
```

---

## 📋 Поддерживаемые типы прокси

| Тип | Формат | Пример |
|-----|--------|--------|
| HTTP | `http://IP:PORT` | `http://1.2.3.4:8080` |
| HTTPS | `https://IP:PORT` | `https://1.2.3.4:8080` |
| SOCKS4 | `socks4://IP:PORT` | `socks4://1.2.3.4:1080` |
| SOCKS5 | `socks5://IP:PORT` | `socks5://1.2.3.4:1080` |

### С аутентификацией
```
IP:PORT:LOGIN:PASSWORD
1.2.3.4:8080:myuser:mypass
```

---

## ⚙️ Настройки поведения

В разделе **"Поведение"** можно настроить:
- ✅ **Использовать прокси** — вкл/выкл
- ✅ **Параллельных профилей** — сколько браузеров одновременно

При включённых прокси:
- Каждый профиль получает свой прокси
- Если прокси меньше профилей — используется ротация
- Неактивные прокси автоматически пропускаются

---

## 🔍 Проверка прокси

В разделе **"Прокси"**:
1. Нажмите **"Проверить все"** — массовая проверка
2. Или **🔄** у конкретного прокси — индивидуальная проверка

После проверки отображается:
- ✅ Статус (Активен / Неактивен)
- 🌐 Реальный IP
- ⏱ Latency (задержка)

---

## 🐛 Отладка

Если прокси не работают:

1. **Проверьте формат** — `IP:PORT` или `IP:PORT:LOGIN:PASS`
2. **Проверьте тип** — HTTP/HTTPS/SOCKS4/SOCKS5
3. **Проверьте доступность** — кнопка "Проверить"
4. **Посмотрите логи** — раздел "Логи"

В логах будут сообщения:
```
🌐 Прокси: http://1.2.3.4:8080
🔐 Аутентификация прокси: myuser
✅ Прокси 1.2.3.4:8080 работает (IP: 1.2.3.4)
```

---

## 📊 Topvisor API

### Функции:
- **Проверка баланса** — кнопка "Баланс" в разделе API
- **Список проектов** — автоматическая загрузка при открытии раздела "Позиции"
- **Просмотр позиций** — кнопка "Позиции" у каждого проекта
- **Запуск проверки** — кнопка "Проверить" запускает сканирование в Topvisor

### Как настроить:
1. Зарегистрируйтесь на [topvisor.com](https://topvisor.com)
2. Перейдите в **Настройки → API**
3. Скопируйте **User ID** (число)
4. Создайте **API ключ**
5. Вставьте в раздел **"API"** программы
6. Включите тумблер **"Отслеживание позиций"**

### API методы:
```javascript
// electron/main.cjs
ipcMain.handle('get-topvisor-balance', ...)      // Баланс
ipcMain.handle('topvisor-get-projects', ...)     // Проекты
ipcMain.handle('topvisor-get-positions', ...)    // Позиции
ipcMain.handle('topvisor-check-positions', ...)  // Запуск проверки
ipcMain.handle('topvisor-get-keywords', ...)     // Ключевые слова
```

---

## 📞 Поддержка

При возникновении проблем:
1. Проверьте раздел "Логи"
2. Убедитесь что используете Desktop режим (START-ELECTRON.bat)
3. Проверьте что Puppeteer установлен (`npm install puppeteer`)
4. Для Topvisor — проверьте User ID и API ключ в личном кабинете
