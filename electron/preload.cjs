/**
 * TrafficBot Pro v2.0 — Preload Script
 * 
 * Безопасный мост между Main и Renderer процессами.
 * Выставляет window.electronAPI для использования в React.
 * 
 * ЗАМЕНИТЬ: electron/preload.cjs
 */

const { contextBridge, ipcRenderer } = require('electron');

// Храним callbacks для событий
const listeners = {
  log: [],
  screenshot: [],
  action: [],
};

// Слушаем события от Main процесса
ipcRenderer.on('automation-log', (event, data) => {
  listeners.log.forEach(cb => cb(data));
});

ipcRenderer.on('automation-screenshot', (event, data) => {
  listeners.screenshot.forEach(cb => cb(data));
});

ipcRenderer.on('automation-action', (event, data) => {
  listeners.action.forEach(cb => cb(data));
});

contextBridge.exposeInMainWorld('electronAPI', {
  // Флаг что мы в Electron
  isElectron: true,
  
  // ============================================
  // АВТОМАТИЗАЦИЯ БРАУЗЕРА
  // ============================================
  
  /**
   * Запуск автоматизации
   * @param {Object} options - { rucaptchaApiKey, proxy, ... }
   */
  startAutomation: (options) => ipcRenderer.invoke('start-automation', options),
  
  /**
   * Остановка автоматизации
   */
  stopAutomation: () => ipcRenderer.invoke('stop-automation'),
  
  /**
   * Выполнение поисковой задачи
   * @param {Object} params - { profile, task, proxy, behaviorSettings }
   */
  runSearchTask: (params) => ipcRenderer.invoke('run-search-task', params),
  
  /**
   * Нагул профиля
   * @param {Object} params - { profile, sites, proxy }
   */
  warmupProfile: (params) => ipcRenderer.invoke('warmup-profile', params),
  
  // ============================================
  // ПРОКСИ
  // ============================================
  
  /**
   * Проверка одного прокси
   * @param {Object} proxy - { address, port, login, password, type }
   */
  checkProxy: (proxy) => ipcRenderer.invoke('check-proxy', proxy),
  
  /**
   * Массовая проверка прокси
   * @param {Array} proxies - массив прокси
   */
  checkProxiesBatch: (proxies) => ipcRenderer.invoke('check-proxies-batch', proxies),
  
  // ============================================
  // API ИНТЕГРАЦИИ
  // ============================================
  
  /**
   * Получение баланса RuCaptcha
   */
  getRuCaptchaBalance: (apiKey) => ipcRenderer.invoke('get-rucaptcha-balance', apiKey),
  
  /**
   * Получение баланса Topvisor
   */
  getTopvisorBalance: (userId, apiKey) => ipcRenderer.invoke('get-topvisor-balance', userId, apiKey),
  
  /**
   * Получение проектов Topvisor
   */
  topvisorGetProjects: (userId, apiKey) => ipcRenderer.invoke('topvisor-get-projects', userId, apiKey),
  
  /**
   * Получение позиций Topvisor
   */
  topvisorGetPositions: (params) => ipcRenderer.invoke('topvisor-get-positions', params),
  topvisorCheckPositions: (params) => ipcRenderer.invoke('topvisor-check-positions', params), 
  
  /**
   * Запуск проверки позиций Topvisor
   */
  topvisorCheckPositions: (params) => ipcRenderer.invoke('topvisor-check-positions', params),
  
  /**
   * Получение ключевых слов Topvisor
   */
  topvisorGetKeywords: (params) => ipcRenderer.invoke('topvisor-get-keywords', params),
  
  // ============================================
  // COOKIES НА ДИСКЕ
  // ============================================
  
  /**
   * Получение информации о cookies профиля
   */
  getProfileCookiesInfo: (profileId) => ipcRenderer.invoke('get-profile-cookies-info', profileId),
  
  /**
   * Удаление cookies профиля с диска
   */
  clearProfileCookies: (profileId) => ipcRenderer.invoke('clear-profile-cookies', profileId),
  
  // ============================================
  // СИСТЕМНЫЕ
  // ============================================
  
  /**
   * Получение пути к данным приложения
   */
  getAppPath: () => ipcRenderer.invoke('get-app-path'),
  
  // ============================================
  // СОБЫТИЯ ОТ АВТОМАТИЗАЦИИ
  // ============================================
  
  /**
   * Подписка на логи
   */
  onAutomationLog: (callback) => {
    listeners.log.push(callback);
  },
  
  /**
   * Подписка на скриншоты
   */
  onAutomationScreenshot: (callback) => {
    listeners.screenshot.push(callback);
  },
  
  /**
   * Подписка на действия
   */
  onAutomationAction: (callback) => {
    listeners.action.push(callback);
  },
  
  /**
   * Отписка от всех событий
   */
  removeAutomationListeners: () => {
    listeners.log = [];
    listeners.screenshot = [];
    listeners.action = [];
  },
});

console.log('TrafficBot Pro — Preload script loaded');
