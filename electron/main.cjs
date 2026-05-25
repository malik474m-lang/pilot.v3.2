/**
 * TrafficBot Pro v2.0 — Main Process (Electron)
 * 
 * v2 ИСПРАВЛЕНИЯ:
 * 1. RuCaptcha: API v2 (getBalance) вместо устаревшего v1 (res.php)
 * 2. Topvisor: regions_indexes = [0] (массив, не число)
 * 3. Topvisor: убран невалидный параметр fields из positions_2/history
 * 4. Topvisor: positions_fields: ['position'] для получения данных
 * 5. rucaptchaApiKey передаётся в automation.start()
 * 6. Диалоги открытия/сохранения файлов
 *
 * ЗАМЕНИТЬ: electron/main.cjs
 */

const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { BrowserAutomation } = require('./browser-automation.cjs');

let mainWindow = null;
let automation = null;

const isDev = process.argv.includes('--dev');

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    backgroundColor: '#111827',
    titleBarStyle: 'default',
    show: false,
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// ============================================
// IPC — Автоматизация браузера
// ============================================

ipcMain.handle('start-automation', async (event, options) => {
  try {
    if (automation) await automation.stop();

    automation = new BrowserAutomation({
      onLog: (level, message, data) => {
        mainWindow?.webContents.send('automation-log', { level, message, data });
      },
      onScreenshot: (data) => {
        mainWindow?.webContents.send('automation-screenshot', data);
      },
      onAction: (action) => {
        mainWindow?.webContents.send('automation-action', action);
      },
    });

    // ИСПРАВЛЕНО v2: передаём rucaptchaApiKey
    await automation.start({
      rucaptchaApiKey: options.rucaptchaApiKey || null,
    });
    return { success: true };
  } catch (error) {
    console.error('Start automation error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('stop-automation', async () => {
  try {
    if (automation) { await automation.stop(); automation = null; }
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('run-search-task', async (event, { profile, task, proxy, behaviorSettings }) => {
  try {
    if (!automation) return { success: false, error: 'Automation not started' };
    return await automation.runSearchTask(profile, task, proxy, behaviorSettings);
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('warmup-profile', async (event, { profile, sites, proxy }) => {
  try {
    if (!automation) return { success: false, error: 'Automation not started' };
    return await automation.warmupProfile(profile, sites, proxy);
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// ============================================
// IPC — Прокси
// ============================================

ipcMain.handle('check-proxy', async (event, proxy) => {
  try {
    return await BrowserAutomation.checkProxy(proxy);
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('check-proxies-batch', async (event, proxies) => {
  try {
    const results = [];
    for (const proxy of proxies) {
      const result = await BrowserAutomation.checkProxy(proxy);
      results.push({ ...proxy, ...result });
    }
    return { success: true, results };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// ============================================
// IPC — Cookies
// ============================================

ipcMain.handle('get-profile-cookies-info', async (event, profileId) => {
  try {
    const storagePath = path.join(app.getPath('userData'), 'profile-storage');
    const cookiePath = path.join(storagePath, `${profileId}.json`);
    if (!fs.existsSync(cookiePath)) return { success: true, count: 0, domains: 0, size: 0 };
    const raw = fs.readFileSync(cookiePath, 'utf8');
    const cookies = JSON.parse(raw);
    const domains = new Set(cookies.map(c => c.domain || '').filter(Boolean));
    return { success: true, count: cookies.length, domains: domains.size, size: Buffer.byteLength(raw, 'utf8'), domainsList: Array.from(domains) };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('clear-profile-cookies', async (event, profileId) => {
  try {
    const cookiePath = path.join(app.getPath('userData'), 'profile-storage', `${profileId}.json`);
    if (fs.existsSync(cookiePath)) fs.unlinkSync(cookiePath);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('get-app-path', async () => app.getPath('userData'));

// ============================================
// IPC — Диалоги файлов
// ============================================

ipcMain.handle('openFileDialog', async (event, options) => {
  try {
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openFile'],
      filters: options?.filters || [{ name: 'Все файлы', extensions: ['*'] }],
    });
    if (result.canceled || result.filePaths.length === 0) return { canceled: true };
    const filePath = result.filePaths[0];
    const content = fs.readFileSync(filePath, 'utf8');
    return { success: true, canceled: false, path: filePath, content };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('saveFileDialog', async (event, content, defaultName) => {
  try {
    const result = await dialog.showSaveDialog(mainWindow, { defaultPath: defaultName || 'export.txt' });
    if (result.canceled) return { canceled: true };
    fs.writeFileSync(result.filePath, content, 'utf8');
    return { success: true, canceled: false, path: result.filePath };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// ============================================
// RuCaptcha API v2
// ИСПРАВЛЕНО: getBalance вместо res.php
// ============================================

ipcMain.handle('get-rucaptcha-balance', async (event, apiKey) => {
  try {
    const fetch = (await import('node-fetch')).default;
    const response = await fetch('https://api.rucaptcha.com/getBalance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientKey: apiKey }),
    });
    const data = await response.json();
    if (data.errorId && data.errorId > 0) {
      return { success: false, error: data.errorCode || data.errorDescription || 'Unknown error' };
    }
    return { success: true, balance: data.balance };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// ============================================
// TOPVISOR API v2
// Документация: https://topvisor.com/ru/api/
// ============================================

async function topvisorFetch(userId, apiKey, apiPath, body = {}) {
  const fetch = (await import('node-fetch')).default;
  const url = `https://api.topvisor.com/v2/json${apiPath}`;
  console.log(`[TV] → POST ${url}`);
  console.log(`[TV]   body: ${JSON.stringify(body).substring(0, 300)}`);

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Id': String(userId),
      'Authorization': `bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  const text = await res.text();
  console.log(`[TV] ← ${res.status} ${text.substring(0, 400)}`);

  if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.substring(0, 200)}`);

  let json;
  try { json = JSON.parse(text); }
  catch { throw new Error(`Невалидный JSON: ${text.substring(0, 200)}`); }

  if (json.errors && json.errors.length > 0) {
    const msg = json.errors.map(e =>
      typeof e === 'string' ? e : (e.message || e.string || JSON.stringify(e))
    ).join('; ');
    throw new Error(msg);
  }

  return json;
}

// --- Баланс ---
ipcMain.handle('get-topvisor-balance', async (event, userId, apiKey) => {
  try {
    const json = await topvisorFetch(userId, apiKey, '/get/bank_2/info', {});
    const result = json.result || json;
    const balance = result.balance_all ?? result.balance ?? 0;
    return { success: true, balance: parseFloat(balance) };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// --- Проекты ---
ipcMain.handle('topvisor-get-projects', async (event, userId, apiKey) => {
  try {
    const json = await topvisorFetch(userId, apiKey, '/get/projects_2/projects', {
      show_site_stat: 0,
    });
    const projects = json.result || [];
    return { success: true, projects };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// --- Ключевые слова ---
ipcMain.handle('topvisor-get-keywords', async (event, params) => {
  try {
    const json = await topvisorFetch(params.userId, params.apiKey,
      '/get/keywords_2/keywords', {
        project_id: params.projectId,
      });
    const keywords = json.result || [];
    return { success: true, keywords };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// --- Позиции ---
// ИСПРАВЛЕНО v2:
//   1) regions_indexes = [0]  (массив, не число!)
//   2) убран fields (он для keywords_2, не для positions_2)
//   3) добавлен positions_fields: ['position']
ipcMain.handle('topvisor-get-positions', async (event, params) => {
  try {
    const json = await topvisorFetch(params.userId, params.apiKey,
      '/get/positions_2/history', {
        project_id: params.projectId,
        regions_indexes: params.regionsIndexes || [0],
        date1: params.date1,
        date2: params.date2,
        show_headers: 1,
        show_exists_dates: 1,
        positions_fields: ['position'],
        type_range: 0,
      });

    return { success: true, positions: json.result || json };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// --- Запуск проверки позиций ---
// ИСПРАВЛЕНО v2: regions_indexes = [0]
ipcMain.handle('topvisor-check-positions', async (event, params) => {
  try {
    const json = await topvisorFetch(params.userId, params.apiKey,
      '/get/positions_2/checker_start', {
        project_id: params.projectId,
        regions_indexes: params.regionsIndexes || [0],
      });
    return { success: true, result: json.result || json };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

console.log('TrafficBot Pro v2.0 — Main process loaded');
