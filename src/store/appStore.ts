/**
 * TrafficBot Pro v2.0 — App Store (Zustand)
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import { getLocaleByCountry, detectCountryByIP } from '../utils/geoLocale';

// ============================================
// ТИПЫ
// ============================================

export interface Proxy {
  id: string;
  address: string;
  port: string;
  login: string;
  password: string;
  type: 'http' | 'https' | 'socks4' | 'socks5';
  status: 'active' | 'inactive' | 'checking';
  lastCheck?: number;
  ip?: string;
  latency?: number;
  /** ISO-код страны прокси (DE, US, RU...) — для привязки локали */
  country?: string;
}

export interface ProfileValidation {
  status: 'valid' | 'outdated' | 'abusive' | 'invalid';
  reason: string;
  details: {
    browser: string;
    browserVersion: string;
    browserFull: string;
    os: string;
    osVersion: string;
    osFull: string;
    engine: string;
    engineVersion: string;
    hardwareType: string;
    isAbusive: boolean;
  } | null;
  checkedAt: number;
}

export interface UserAgentProfile {
  id: string;
  userAgent: string;
  proxyId: string | null;
  cookies: string[];
  status: 'new' | 'warming' | 'sandbox' | 'ready' | 'working';
  sandboxUntil: number | null;
  warmupCount: number;
  createdAt: number;
  lastUsed: number | null;
  resolution: string;
  language: string;
  platform: string;
  validation?: ProfileValidation;
  diskCookiesCount: number;
  cookieDomains: number;
  totalVisits: number;
}

export interface SearchTask {
  id: string;
  targetUrl: string;
  searchPhrases: string[];
  searchEngine: 'yandex' | 'google' | 'both';
  minTimeOnSite: number;
  maxTimeOnSite: number;
  maxSearchPages: number;
  enabled: boolean;
  completedRuns: number;
  status: 'idle' | 'running' | 'paused';
}

export interface BehaviorSettings {
  enableMouseMovement: boolean;
  enableScrolling: boolean;
  enableClicking: boolean;
  enableTyping: boolean;
  enablePageReading: boolean;
  scrollSpeedMin: number;
  scrollSpeedMax: number;
  mouseMovementIntensity: number;
  clickProbability: number;
  typingSpeedMin: number;
  typingSpeedMax: number;
  readingPauseMin: number;
  readingPauseMax: number;
  warmupSitesCount: number;
  sandboxDuration: number;
  useProxies: boolean;
  parallelProfiles: number;
}

export interface ApiSettings {
  rucaptchaApiKey: string;
  rucaptchaEnabled: boolean;
  whatismybrowserApiKey: string;
  whatismybrowserEnabled: boolean;
  topvisorUserId: string;
  topvisorApiKey: string;
  topvisorEnabled: boolean;
}

export interface LogEntry {
  id: string;
  timestamp: number;
  level: 'info' | 'warn' | 'error' | 'success';
  message: string;
  profileId?: string;
  taskId?: string;
}

export interface WorkerStatus {
  activeProfiles: number;
  totalTasks: number;
  completedTasks: number;
  isRunning: boolean;
  startedAt: number | null;
}

export interface WarmupStatus {
  isRunning: boolean;
  profileIds: string[];
  completedCount: number;
  totalCount: number;
  startedAt: number | null;
}

export interface Statistics {
  totalVisits: number;
  totalTimeSpent: number;
  sessionsCompleted: number;
  profilesWarmedUp: number;
  lastRunDate: number | null;
}

export interface CurrentAction {
  type: 'idle' | 'searching' | 'navigating' | 'mouse' | 'scroll' | 'click' | 'typing' | 'reading' | 'warmup';
  description: string;
  profileId: string | null;
  taskId: string | null;
  url: string | null;
  searchQuery: string | null;
  progress: number;
}

interface AppState {
  proxies: Proxy[];
  profiles: UserAgentProfile[];
  tasks: SearchTask[];
  logs: LogEntry[];
  behaviorSettings: BehaviorSettings;
  apiSettings: ApiSettings;
  workerStatus: WorkerStatus;
  warmupStatus: WarmupStatus;
  statistics: Statistics;
  currentAction: CurrentAction;
  activeTab: string;
  simulationInterval: number | null;
  warmupInterval: number | null;

  setActiveTab: (tab: string) => void;

  addProxy: (proxy: Omit<Proxy, 'id' | 'status'>) => void;
  removeProxy: (id: string) => void;
  updateProxy: (id: string, data: Partial<Proxy>) => void;
  importProxies: (text: string, type: Proxy['type']) => void;
  clearProxies: () => void;
  checkProxy: (id: string) => Promise<void>;
  checkAllProxies: () => Promise<void>;

  addProfile: (profile: Omit<UserAgentProfile, 'id' | 'createdAt' | 'lastUsed' | 'warmupCount' | 'cookies' | 'diskCookiesCount' | 'cookieDomains' | 'totalVisits'>) => void;
  removeProfile: (id: string) => void;
  updateProfile: (id: string, data: Partial<UserAgentProfile>) => void;
  importUserAgents: (text: string) => void;
  generateProfiles: (count: number) => void;
  clearProfiles: () => void;
  releaseFromSandbox: (id: string) => void;
  checkSandboxTimers: () => void;

  addTask: (task: Omit<SearchTask, 'id' | 'completedRuns' | 'status'>) => void;
  removeTask: (id: string) => void;
  updateTask: (id: string, data: Partial<SearchTask>) => void;

  updateBehaviorSettings: (settings: Partial<BehaviorSettings>) => void;
  updateApiSettings: (settings: Partial<ApiSettings>) => void;

  startWorker: () => void;
  stopWorker: () => void;
  startWarmupForProfiles: (profileIds: string[]) => void;
  stopWarmup: () => void;

  addLog: (entry: Omit<LogEntry, 'id' | 'timestamp'>) => void;
  clearLogs: () => void;
  setCurrentAction: (action: Partial<CurrentAction>) => void;
  resetStatistics: () => void;
}

// ============================================
// DEFAULTS
// ============================================

const DEFAULT_BEHAVIOR: BehaviorSettings = {
  enableMouseMovement: true,
  enableScrolling: true,
  enableClicking: true,
  enableTyping: true,
  enablePageReading: true,
  scrollSpeedMin: 50,
  scrollSpeedMax: 200,
  mouseMovementIntensity: 5,
  clickProbability: 30,
  typingSpeedMin: 120,
  typingSpeedMax: 300,
  readingPauseMin: 3,
  readingPauseMax: 15,
  warmupSitesCount: 10,
  sandboxDuration: 5,
  useProxies: true,
  parallelProfiles: 1,
};

const DEFAULT_API: ApiSettings = {
  rucaptchaApiKey: '',
  rucaptchaEnabled: false,
  whatismybrowserApiKey: '',
  whatismybrowserEnabled: false,
  topvisorUserId: '',
  topvisorApiKey: '',
  topvisorEnabled: false,
};

const DEFAULT_STATISTICS: Statistics = {
  totalVisits: 0,
  totalTimeSpent: 0,
  sessionsCompleted: 0,
  profilesWarmedUp: 0,
  lastRunDate: null,
};

const DEFAULT_ACTION: CurrentAction = {
  type: 'idle',
  description: 'Ожидание запуска...',
  profileId: null,
  taskId: null,
  url: null,
  searchQuery: null,
  progress: 0,
};

const DEFAULT_WARMUP_STATUS: WarmupStatus = {
  isRunning: false,
  profileIds: [],
  completedCount: 0,
  totalCount: 0,
  startedAt: null,
};

const SAMPLE_USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.2903.86',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1.1 Safari/605.1.15',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.6778.135 Mobile Safari/537.36',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1.1 Mobile/15E148 Safari/604.1',
];

const RESOLUTIONS = ['1920x1080', '1366x768', '1536x864', '1440x900', '1280x720', '2560x1440', '1600x900'];
const LANGUAGES = ['ru-RU', 'ru', 'en-US', 'en'];
const PLATFORMS = ['Win32', 'Win64'];

const WARMUP_SITES = [
  'youtube.com', 'vk.com', 'mail.ru', 'ok.ru', 'wikipedia.org',
  'dzen.ru', 'avito.ru', 'ozon.ru', 'wildberries.ru', 'habr.com',
  'pikabu.ru', 'livejournal.com', 'sports.ru', 'kinopoisk.ru', 'rbc.ru'
];

const WARMUP_RANDOM_QUERIES = [
  'новости сегодня', 'погода на завтра', 'купить кроссовки',
  'лучший смартфон 2024', 'рецепт борща', 'доставка еды',
  'новые фильмы 2024', 'вакансии', 'курс доллара',
  'обзор iphone', 'куда поехать отдохнуть', 'ремонт квартиры',
  'калькулятор онлайн',
];

// ============================================
// HELPERS
// ============================================

const getElectronAPI = (): any => {
  if (typeof window !== 'undefined' && (window as any).electronAPI?.isElectron) {
    return (window as any).electronAPI;
  }
  return null;
};

const getProxyForProfile = (profile: UserAgentProfile, proxies: Proxy[], useProxies: boolean): Proxy | null => {
  if (!useProxies) return null;
  if (proxies.length === 0) return null;
  if (profile.proxyId) {
    const assigned = proxies.find(p => p.id === profile.proxyId && p.status === 'active');
    if (assigned) return assigned;
  }
  const activeProxies = proxies.filter(p => p.status === 'active');
  if (activeProxies.length === 0) return null;
  return activeProxies[Math.floor(Math.random() * activeProxies.length)];
};

const getWarmupQuery = (): string => {
  return WARMUP_RANDOM_QUERIES[Math.floor(Math.random() * WARMUP_RANDOM_QUERIES.length)];
};

// ============================================
// SIMULATION
// ============================================

const checkSandbox = (get: () => AppState, set: (fn: (state: AppState) => Partial<AppState>) => void) => {
  const state = get();
  const now = Date.now();
  state.profiles.forEach(profile => {
    if (profile.status === 'sandbox' && profile.sandboxUntil && profile.sandboxUntil < now) {
      set((s) => ({
        profiles: s.profiles.map(p =>
          p.id === profile.id ? { ...p, status: 'ready' as const, sandboxUntil: null } : p
        ),
      }));
      state.addLog({ level: 'success', message: `✅ Профиль вышел из песочницы`, profileId: profile.id });
    }
  });
};

const performWarmupSimulation = async (
  get: () => AppState,
  set: (fn: (state: AppState) => Partial<AppState>) => void,
  profile: UserAgentProfile,
  source: 'worker' | 'manual'
) => {
  const state = get();
  const { behaviorSettings, proxies } = state;
  const warmupSite = WARMUP_SITES[profile.warmupCount % WARMUP_SITES.length];
  const searchQuery = getWarmupQuery();

  const proxy = getProxyForProfile(profile, proxies, behaviorSettings.useProxies);

  if (behaviorSettings.useProxies && !proxy) {
    state.addLog({
      level: 'error',
      message: `❌ Прокси включены, но нет доступных прокси для профиля. Пропуск нагула.`,
      profileId: profile.id,
    });
    return;
  }

  const proxyInfo = proxy ? ` через ${proxy.address}:${proxy.port}` : ' (без прокси)';

  set((s) => ({
    profiles: s.profiles.map(p => p.id === profile.id ? { ...p, status: 'warming' as const } : p),
    currentAction: {
      type: 'searching' as const,
      description: `🔍 Нагул [${profile.warmupCount + 1}/${behaviorSettings.warmupSitesCount}]: "${searchQuery}"${proxyInfo}`,
      profileId: profile.id,
      taskId: null,
      url: `https://${warmupSite}`,
      searchQuery,
      progress: 50,
    },
  }));

  state.addLog({
    level: 'info',
    message: `${source === 'manual' ? '🎯' : '🔄'} Нагул: "${searchQuery}" → ${warmupSite}${proxyInfo}`,
    profileId: profile.id,
  });

  const api = getElectronAPI();
  if (api) {
    try {
      const result = await api.warmupProfile({
        profile: { id: profile.id, userAgent: profile.userAgent, resolution: profile.resolution, language: profile.language },
        sites: [warmupSite],
        proxy: proxy ? { address: proxy.address, port: proxy.port, login: proxy.login, password: proxy.password, type: proxy.type } : null,
      });

      if (result.success) {
        const newWarmupCount = profile.warmupCount + 1;
        const isComplete = newWarmupCount >= behaviorSettings.warmupSitesCount;
        set((s) => ({
          profiles: s.profiles.map(p => {
            if (p.id !== profile.id) return p;
            if (isComplete) {
              return { ...p, warmupCount: newWarmupCount, cookies: [...p.cookies, `cookie_${warmupSite}`], status: 'sandbox' as const, sandboxUntil: Date.now() + behaviorSettings.sandboxDuration * 3600000, lastUsed: Date.now() };
            }
            return { ...p, warmupCount: newWarmupCount, cookies: [...p.cookies, `cookie_${warmupSite}`], status: 'new' as const, lastUsed: Date.now() };
          }),
          statistics: {
            ...s.statistics,
            profilesWarmedUp: isComplete ? s.statistics.profilesWarmedUp + 1 : s.statistics.profilesWarmedUp,
          },
        }));
        state.addLog({ level: 'success', message: `🍪 Нагул: +${result.cookies || 1} cookies${isComplete ? ` → песочница` : ''}`, profileId: profile.id });
        return;
      }
    } catch (e) {
      state.addLog({ level: 'error', message: `❌ Ошибка: ${e}`, profileId: profile.id });
    }
  }

  // Fallback web simulation
  await new Promise(resolve => setTimeout(resolve, 3000 + Math.random() * 2000));
  if (!get().workerStatus.isRunning && !get().warmupStatus.isRunning) return;

  const newCookie = `session_${warmupSite}_${Date.now()}`;
  const newWarmupCount = profile.warmupCount + 1;
  const isComplete = newWarmupCount >= behaviorSettings.warmupSitesCount;

  set((s) => ({
    profiles: s.profiles.map(p => {
      if (p.id !== profile.id) return p;
      if (isComplete) {
        const sandboxMs = behaviorSettings.sandboxDuration * 1000 * 2;
        return { ...p, warmupCount: newWarmupCount, cookies: [...p.cookies, newCookie], status: 'sandbox' as const, sandboxUntil: Date.now() + sandboxMs, lastUsed: Date.now() };
      }
      return { ...p, warmupCount: newWarmupCount, cookies: [...p.cookies, newCookie], status: 'new' as const, lastUsed: Date.now() };
    }),
    statistics: {
      ...s.statistics,
      profilesWarmedUp: isComplete ? s.statistics.profilesWarmedUp + 1 : s.statistics.profilesWarmedUp,
    },
  }));

  state.addLog({
    level: 'success',
    message: `🍪 Cookies собраны${isComplete ? ` → песочница ${behaviorSettings.sandboxDuration}ч` : ''}`,
    profileId: profile.id,
  });
};

const runManualWarmupStep = async (
  get: () => AppState,
  set: (fn: (state: AppState) => Partial<AppState>) => void
) => {
  const state = get();
  if (!state.warmupStatus.isRunning) return;
  const { behaviorSettings, warmupStatus } = state;
  checkSandbox(get, set);
  const currentState = get();

  const pendingProfiles = warmupStatus.profileIds
    .map(id => currentState.profiles.find(p => p.id === id))
    .filter((p): p is UserAgentProfile => !!p && p.warmupCount < behaviorSettings.warmupSitesCount && p.status !== 'warming' && p.status !== 'sandbox');

  const inProgressProfiles = warmupStatus.profileIds
    .map(id => currentState.profiles.find(p => p.id === id))
    .filter((p): p is UserAgentProfile => !!p && p.status === 'warming');

  if (pendingProfiles.length === 0 && inProgressProfiles.length === 0) {
    if (currentState.warmupInterval) clearInterval(currentState.warmupInterval);
    set(() => ({ warmupStatus: { ...DEFAULT_WARMUP_STATUS }, warmupInterval: null, currentAction: { ...DEFAULT_ACTION } }));
    currentState.addLog({ level: 'success', message: `✅ Ручной нагул завершён` });
    return;
  }

  if (pendingProfiles.length === 0) return;
  if (inProgressProfiles.length >= behaviorSettings.parallelProfiles) return;
  const profile = pendingProfiles[0];
  performWarmupSimulation(get, set, profile, 'manual');
};

const runSimulationStep = async (get: () => AppState, set: (fn: (state: AppState) => Partial<AppState>) => void) => {
  const state = get();
  if (!state.workerStatus.isRunning) return;
  const { tasks, behaviorSettings, warmupStatus, proxies } = state;
  checkSandbox(get, set);
  const currentState = get();

  const availableProfiles = currentState.profiles.filter(p =>
    (p.status === 'new' || p.status === 'ready') && !warmupStatus.profileIds.includes(p.id)
  );
  const workingProfiles = currentState.profiles.filter(p => p.status === 'working' || p.status === 'warming');

  if (workingProfiles.length >= behaviorSettings.parallelProfiles) return;

  if (availableProfiles.length === 0) {
    const sandboxCount = currentState.profiles.filter(p => p.status === 'sandbox').length;
    if (sandboxCount > 0 && workingProfiles.length === 0) {
      set((s) => ({
        currentAction: { ...s.currentAction, type: 'idle', description: `⏳ ${sandboxCount} профилей в песочнице. Ожидание...`, progress: 0 },
      }));
    }
    return;
  }

  const profile = availableProfiles[Math.floor(Math.random() * availableProfiles.length)];

  if (profile.warmupCount < behaviorSettings.warmupSitesCount) {
    await performWarmupSimulation(get, set, profile, 'worker');
    return;
  }

  const enabledTasks = tasks.filter(t => t.enabled);
  if (enabledTasks.length === 0) {
    set((s) => ({ currentAction: { ...s.currentAction, type: 'idle', description: 'Нет активных задач', progress: 0 } }));
    return;
  }

  const task = enabledTasks[Math.floor(Math.random() * enabledTasks.length)];
  const phrase = task.searchPhrases[Math.floor(Math.random() * task.searchPhrases.length)];
  const engine = task.searchEngine === 'both' ? (Math.random() > 0.5 ? 'Yandex' : 'Google') : task.searchEngine === 'yandex' ? 'Yandex' : 'Google';
  const proxy = getProxyForProfile(profile, proxies, behaviorSettings.useProxies);

  if (behaviorSettings.useProxies && !proxy) {
    state.addLog({ level: 'error', message: `❌ Прокси включены, но нет доступных прокси. Задача пропущена.`, profileId: profile.id, taskId: task.id });
    set((s) => ({ profiles: s.profiles.map(p => p.id === profile.id ? { ...p, status: 'ready' as const } : p) }));
    return;
  }

  const proxyInfo = proxy ? ` [${proxy.address}:${proxy.port}]` : ' [локальный IP]';

  set((s) => ({
    profiles: s.profiles.map(p => p.id === profile.id ? { ...p, status: 'working' as const } : p),
    currentAction: {
      type: 'searching',
      description: `🔍 ${engine}: "${phrase}"${proxyInfo}`,
      profileId: profile.id,
      taskId: task.id,
      url: engine === 'Yandex' ? 'https://yandex.ru/search' : 'https://google.com/search',
      searchQuery: phrase,
      progress: 10,
    },
  }));

  state.addLog({ level: 'info', message: `🔍 ${engine}: "${phrase}" → ${task.targetUrl}${proxyInfo}`, profileId: profile.id, taskId: task.id });

  const api = getElectronAPI();
  if (api) {
    try {
      const result = await api.runSearchTask({
        profile: { id: profile.id, userAgent: profile.userAgent, resolution: profile.resolution, language: profile.language },
        task: { targetUrl: task.targetUrl, searchPhrases: [phrase], searchEngine: task.searchEngine, minTimeOnSite: task.minTimeOnSite, maxTimeOnSite: task.maxTimeOnSite, maxSearchPages: task.maxSearchPages },
        proxy: proxy ? { address: proxy.address, port: proxy.port, login: proxy.login, password: proxy.password, type: proxy.type } : null,
        behaviorSettings,
      });

      set((s) => ({
        profiles: s.profiles.map(p => p.id === profile.id ? {
          ...p, status: 'ready' as const, lastUsed: Date.now(),
          totalVisits: (p.totalVisits || 0) + (result.success ? 1 : 0),
          diskCookiesCount: (p.diskCookiesCount || 0) + (result.cookies || 0),
        } : p),
        tasks: s.tasks.map(t => t.id === task.id ? { ...t, completedRuns: t.completedRuns + (result.success ? 1 : 0) } : t),
        workerStatus: { ...s.workerStatus, completedTasks: s.workerStatus.completedTasks + (result.success ? 1 : 0) },
        statistics: result.success ? {
          ...s.statistics, totalVisits: s.statistics.totalVisits + 1,
          totalTimeSpent: s.statistics.totalTimeSpent + (result.timeSpent || 0),
          sessionsCompleted: s.statistics.sessionsCompleted + 1, lastRunDate: Date.now(),
        } : s.statistics,
        currentAction: {
          type: 'idle', description: result.success ? `✅ Визит завершён` : `⚠️ ${result.error}`,
          profileId: null, taskId: null, url: null, searchQuery: null, progress: 100,
        },
      }));

      state.addLog({
        level: result.success ? 'success' : 'warn',
        message: result.success ? `✅ Визит на ${task.targetUrl} завершён` : `⚠️ ${result.error}`,
        profileId: profile.id, taskId: task.id,
      });
      return;
    } catch (e) {
      state.addLog({ level: 'error', message: `❌ Ошибка: ${e}`, profileId: profile.id });
    }
  }

  // Web fallback simulation
  setTimeout(() => {
    const s = get();
    if (!s.workerStatus.isRunning) return;
    set((state) => ({
      currentAction: { ...state.currentAction, type: 'navigating', description: `📄 Переход на ${task.targetUrl}`, url: `https://${task.targetUrl}`, progress: 25 },
    }));
    state.addLog({ level: 'info', message: `📄 Найден: ${task.targetUrl}`, profileId: profile.id });

    const timeOnSite = task.minTimeOnSite + Math.random() * (task.maxTimeOnSite - task.minTimeOnSite);
    setTimeout(() => {
      set((s) => ({
        profiles: s.profiles.map(p => p.id === profile.id ? { ...p, status: 'ready' as const, lastUsed: Date.now(), totalVisits: (p.totalVisits || 0) + 1 } : p),
        tasks: s.tasks.map(t => t.id === task.id ? { ...t, completedRuns: t.completedRuns + 1 } : t),
        workerStatus: { ...s.workerStatus, completedTasks: s.workerStatus.completedTasks + 1 },
        statistics: {
          ...s.statistics, totalVisits: s.statistics.totalVisits + 1,
          totalTimeSpent: s.statistics.totalTimeSpent + Math.round(timeOnSite),
          sessionsCompleted: s.statistics.sessionsCompleted + 1, lastRunDate: Date.now(),
        },
        currentAction: {
          type: 'idle', description: `✅ Визит завершён (${Math.round(timeOnSite)}с)`,
          profileId: null, taskId: null, url: null, searchQuery: null, progress: 100,
        },
      }));
      state.addLog({ level: 'success', message: `✅ Визит на ${task.targetUrl} завершён (${Math.round(timeOnSite)}с)`, profileId: profile.id, taskId: task.id });
    }, timeOnSite * 100);
  }, 1500 + Math.random() * 1000);
};

// ============================================
// STORE
// ============================================

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      proxies: [],
      profiles: [],
      tasks: [],
      logs: [],
      behaviorSettings: DEFAULT_BEHAVIOR,
      apiSettings: DEFAULT_API,
      workerStatus: { activeProfiles: 0, totalTasks: 0, completedTasks: 0, isRunning: false, startedAt: null },
      warmupStatus: DEFAULT_WARMUP_STATUS,
      statistics: DEFAULT_STATISTICS,
      currentAction: DEFAULT_ACTION,
      activeTab: 'dashboard',
      simulationInterval: null,
      warmupInterval: null,

      setActiveTab: (tab) => set({ activeTab: tab }),

      // PROXIES
      addProxy: (proxy) => set((state) => ({
        proxies: [...state.proxies, { ...proxy, id: uuidv4(), status: 'active' as const }],
      })),
      removeProxy: (id) => set((state) => ({
        proxies: state.proxies.filter((p) => p.id !== id),
        profiles: state.profiles.map(p => p.proxyId === id ? { ...p, proxyId: null } : p),
      })),
      updateProxy: (id, data) => set((state) => ({
        proxies: state.proxies.map((p) => (p.id === id ? { ...p, ...data } : p)),
      })),
      importProxies: (text, type) => {
        const lines = text.split('\n').filter((l) => l.trim());
        const newProxies: Proxy[] = lines.map((line) => {
          const parts = line.trim().split(':');
          return { id: uuidv4(), address: parts[0] || '', port: parts[1] || '', login: parts[2] || '', password: parts[3] || '', type, status: 'active' as const };
        });
        set((state) => ({ proxies: [...state.proxies, ...newProxies] }));
        get().addLog({ level: 'success', message: `✅ Импортировано ${newProxies.length} прокси (${type.toUpperCase()})` });
      },
      clearProxies: () => {
        set((state) => ({ proxies: [], profiles: state.profiles.map(p => ({ ...p, proxyId: null })) }));
        get().addLog({ level: 'info', message: '🗑 Все прокси удалены' });
      },
      checkProxy: async (id) => {
        const state = get();
        const proxy = state.proxies.find(p => p.id === id);
        if (!proxy) return;
        set((s) => ({ proxies: s.proxies.map(p => p.id === id ? { ...p, status: 'checking' as const } : p) }));
        state.addLog({ level: 'info', message: `🔍 Проверка прокси ${proxy.address}:${proxy.port}...` });

        const api = getElectronAPI();
        if (api) {
          try {
            const result = await api.checkProxy({ address: proxy.address, port: proxy.port, login: proxy.login, password: proxy.password, type: proxy.type });
            // Автоопределение страны по IP (geo-locale binding)
            let detectedCountry = proxy.country;
            if (result.success && result.ip && !proxy.country) {
              try {
                detectedCountry = await detectCountryByIP(result.ip) || undefined;
              } catch { /* ignore */ }
            }
            set((s) => ({
              proxies: s.proxies.map(p => p.id === id ? { ...p, status: result.success ? 'active' as const : 'inactive' as const, lastCheck: Date.now(), ip: result.ip, latency: result.latency, country: detectedCountry || p.country } : p),
            }));
            const countryInfo = detectedCountry ? `, страна: ${detectedCountry}` : '';
            state.addLog({ level: result.success ? 'success' : 'error', message: result.success ? `✅ Прокси ${proxy.address}:${proxy.port} работает (IP: ${result.ip}${countryInfo})` : `❌ Прокси ${proxy.address}:${proxy.port} не работает: ${result.error}` });
          } catch (_e) {
            set((s) => ({ proxies: s.proxies.map(p => p.id === id ? { ...p, status: 'inactive' as const } : p) }));
          }
        } else {
          // Веб-режим: пробуем определить страну по IP прокси
          await new Promise(r => setTimeout(r, 1000));
          let detectedCountry = proxy.country;
          if (!detectedCountry) {
            try { detectedCountry = await detectCountryByIP(proxy.address) || undefined; } catch { /* ignore */ }
          }
          set((s) => ({
            proxies: s.proxies.map(p => p.id === id ? { ...p, status: Math.random() > 0.2 ? 'active' as const : 'inactive' as const, lastCheck: Date.now(), country: detectedCountry || p.country } : p),
          }));
          const countryInfo = detectedCountry ? ` (страна: ${detectedCountry})` : '';
          state.addLog({ level: 'warn', message: `⚠️ Симуляция проверки${countryInfo}. Для реальной — Desktop версия` });
        }
      },
      checkAllProxies: async () => {
        const state = get();
        state.addLog({ level: 'info', message: `🔍 Проверка ${state.proxies.length} прокси...` });
        for (const proxy of state.proxies) {
          await get().checkProxy(proxy.id);
        }
        const active = get().proxies.filter(p => p.status === 'active').length;
        state.addLog({ level: 'success', message: `✅ Проверка завершена: ${active}/${state.proxies.length} активных` });
      },

      // PROFILES
      addProfile: (profile) => set((state) => ({
        profiles: [...state.profiles, { ...profile, id: uuidv4(), createdAt: Date.now(), lastUsed: null, warmupCount: 0, cookies: [], diskCookiesCount: 0, cookieDomains: 0, totalVisits: 0 }],
      })),
      removeProfile: (id) => set((state) => ({ profiles: state.profiles.filter((p) => p.id !== id) })),
      updateProfile: (id, data) => set((state) => ({ profiles: state.profiles.map((p) => (p.id === id ? { ...p, ...data } : p)) })),
      importUserAgents: (text) => {
        const lines = text.split('\n').filter((l) => l.trim());
        const { proxies, behaviorSettings } = get();
        const useProxies = behaviorSettings.useProxies && proxies.length > 0;
        const activeProxies = proxies.filter(p => p.status === 'active');
        const newProfiles: UserAgentProfile[] = lines.map((line, i) => {
          const assignedProxy = useProxies && activeProxies.length > 0 ? activeProxies[i % activeProxies.length] : null;
          const geoLocale = assignedProxy?.country ? getLocaleByCountry(assignedProxy.country) : null;
          return {
            id: uuidv4(), userAgent: line.trim(),
            proxyId: assignedProxy?.id || null,
            cookies: [], status: 'new' as const, sandboxUntil: null, warmupCount: 0, createdAt: Date.now(), lastUsed: null,
            resolution: RESOLUTIONS[Math.floor(Math.random() * RESOLUTIONS.length)],
            language: geoLocale ? geoLocale.language : LANGUAGES[Math.floor(Math.random() * 2)],
            platform: PLATFORMS[Math.floor(Math.random() * PLATFORMS.length)],
            diskCookiesCount: 0, cookieDomains: 0, totalVisits: 0,
          };
        });
        set((state) => ({ profiles: [...state.profiles, ...newProfiles] }));
        const proxyMsg = useProxies && activeProxies.length > 0 ? ` (привязано к ${activeProxies.length} прокси)` : '';
        get().addLog({ level: 'success', message: `✅ Импортировано ${newProfiles.length} профилей${proxyMsg}` });
      },
      generateProfiles: (count) => {
        const { proxies, behaviorSettings } = get();
        const useProxies = behaviorSettings.useProxies && proxies.length > 0;
        const activeProxies = proxies.filter(p => p.status === 'active');
        const newProfiles: UserAgentProfile[] = Array.from({ length: count }, (_, i) => {
          const assignedProxy = useProxies && activeProxies.length > 0 ? activeProxies[i % activeProxies.length] : null;
          // Привязка локали к гео прокси — если у прокси есть country, используем его локаль
          const geoLocale = assignedProxy?.country ? getLocaleByCountry(assignedProxy.country) : null;
          return {
            id: uuidv4(),
            userAgent: SAMPLE_USER_AGENTS[Math.floor(Math.random() * SAMPLE_USER_AGENTS.length)],
            proxyId: assignedProxy?.id || null,
            cookies: [], status: 'new' as const, sandboxUntil: null, warmupCount: 0, createdAt: Date.now(), lastUsed: null,
            resolution: RESOLUTIONS[Math.floor(Math.random() * RESOLUTIONS.length)],
            language: geoLocale ? geoLocale.language : LANGUAGES[Math.floor(Math.random() * 2)],
            platform: PLATFORMS[Math.floor(Math.random() * PLATFORMS.length)],
            diskCookiesCount: 0, cookieDomains: 0, totalVisits: 0,
          };
        });
        set((state) => ({ profiles: [...state.profiles, ...newProfiles] }));
        const geoCount = newProfiles.filter(p => {
          const px = activeProxies.find(pr => pr.id === p.proxyId);
          return px?.country;
        }).length;
        const proxyMsg = useProxies && activeProxies.length > 0 ? ` с ${activeProxies.length} прокси` : ' без прокси';
        const geoMsg = geoCount > 0 ? ` (${geoCount} привязаны к гео)` : '';
        get().addLog({ level: 'success', message: `✅ Сгенерировано ${count} профилей${proxyMsg}${geoMsg}` });
      },
      releaseFromSandbox: (id: string) => {
        set((state) => ({
          profiles: state.profiles.map(p => p.id === id && p.status === 'sandbox' ? { ...p, status: 'ready' as const, sandboxUntil: null } : p),
        }));
        get().addLog({ level: 'success', message: '✅ Профиль принудительно выведен из песочницы', profileId: id });
      },
      checkSandboxTimers: () => {
        const now = Date.now();
        const state = get();
        let changed = false;
        const updatedProfiles = state.profiles.map(p => {
          if (p.status === 'sandbox' && p.sandboxUntil && p.sandboxUntil < now) {
            changed = true;
            return { ...p, status: 'ready' as const, sandboxUntil: null };
          }
          return p;
        });
        if (changed) set({ profiles: updatedProfiles });
      },
      clearProfiles: () => set({ profiles: [] }),

      // TASKS
      addTask: (task) => set((state) => ({
        tasks: [...state.tasks, { ...task, id: uuidv4(), completedRuns: 0, status: 'idle' as const }],
      })),
      removeTask: (id) => set((state) => ({ tasks: state.tasks.filter((t) => t.id !== id) })),
      updateTask: (id, data) => set((state) => ({ tasks: state.tasks.map((t) => (t.id === id ? { ...t, ...data } : t)) })),

      // SETTINGS
      updateBehaviorSettings: (settings) => set((state) => ({ behaviorSettings: { ...state.behaviorSettings, ...settings } })),
      updateApiSettings: (settings) => set((state) => ({ apiSettings: { ...state.apiSettings, ...settings } })),

      // WORKER
      startWorker: async () => {
        const state = get();
        if (state.tasks.length === 0) { state.addLog({ level: 'error', message: '❌ Нет задач для выполнения' }); return; }
        if (state.profiles.length === 0) { state.addLog({ level: 'error', message: '❌ Нет профилей' }); return; }

        const activeProxies = state.proxies.filter(p => p.status === 'active');
        const proxyMode = state.behaviorSettings.useProxies
          ? (activeProxies.length > 0 ? `с ${activeProxies.length} прокси` : '⚠️ прокси не загружены!')
          : 'без прокси (локальный IP)';

        const api = getElectronAPI();
        const isElectron = !!api;

        set({
          workerStatus: { ...state.workerStatus, isRunning: true, startedAt: Date.now(), totalTasks: state.tasks.length, completedTasks: 0 },
          currentAction: { type: 'idle', description: 'Запуск...', profileId: null, taskId: null, url: null, searchQuery: null, progress: 0 },
        });

        state.addLog({ level: 'info', message: `🚀 Воркер запущен — ${proxyMode}` });
        state.addLog({ level: 'info', message: `📊 Профилей: ${state.profiles.length}, Задач: ${state.tasks.filter(t => t.enabled).length}` });

        if (isElectron) {
          state.addLog({ level: 'info', message: '🖥️ Desktop режим — реальный браузер Puppeteer' });
          if (state.behaviorSettings.useProxies && activeProxies.length > 0) {
            state.addLog({ level: 'info', message: `🌐 Режим прокси: каждый профиль → свой прокси (${activeProxies.length} доступно)` });
          } else if (state.behaviorSettings.useProxies && activeProxies.length === 0) {
            state.addLog({ level: 'error', message: '❌ Включён режим прокси, но нет активных прокси!' });
            set((s) => ({ workerStatus: { ...s.workerStatus, isRunning: false, startedAt: null } }));
            return;
          } else {
            state.addLog({ level: 'warn', message: '⚠️ Режим без прокси — все запросы идут с вашего IP' });
          }
          try {
            const result = await api.startAutomation({ rucaptchaApiKey: state.apiSettings.rucaptchaEnabled ? state.apiSettings.rucaptchaApiKey : null });
            if (result.success) { state.addLog({ level: 'success', message: '✅ Автоматизация активирована' }); }
            else { state.addLog({ level: 'error', message: `❌ Ошибка: ${result.error}` }); }
          } catch (e) { state.addLog({ level: 'error', message: `❌ Ошибка: ${e}` }); }
        } else {
          state.addLog({ level: 'warn', message: '⚠️ Веб-режим — посещения НЕ РЕАЛЬНЫЕ.' });
        }

        const intervalId = window.setInterval(() => { runSimulationStep(get, set); }, isElectron ? 5000 : 3000);
        set({ simulationInterval: intervalId });
        setTimeout(() => runSimulationStep(get, set), 500);
      },

      stopWorker: async () => {
        const state = get();
        if (state.simulationInterval) clearInterval(state.simulationInterval);
        const api = getElectronAPI();
        if (api && !state.warmupStatus.isRunning) {
          try { await api.stopAutomation(); } catch (e) { console.error('Error stopping:', e); }
        }
        set((s) => ({
          workerStatus: { ...s.workerStatus, isRunning: false, startedAt: null },
          simulationInterval: null,
          currentAction: s.warmupStatus.isRunning ? s.currentAction : DEFAULT_ACTION,
          profiles: s.profiles.map(p =>
            (p.status === 'working' || (p.status === 'warming' && !s.warmupStatus.profileIds.includes(p.id)))
              ? { ...p, status: p.warmupCount >= s.behaviorSettings.warmupSitesCount ? ('ready' as const) : ('new' as const) }
              : p
          ),
        }));
        get().addLog({ level: 'warn', message: '⏹ Воркер остановлен' });
      },

      startWarmupForProfiles: async (profileIds: string[]) => {
        const state = get();
        if (state.warmupStatus.isRunning) { state.addLog({ level: 'warn', message: '⚠️ Нагул уже запущен' }); return; }
        if (profileIds.length === 0) { state.addLog({ level: 'error', message: '❌ Не выбрано профилей' }); return; }

        const eligibleIds = profileIds.filter(id => {
          const p = state.profiles.find(pp => pp.id === id);
          if (!p) return false;
          if (p.warmupCount >= state.behaviorSettings.warmupSitesCount) return false;
          if (p.status === 'working' || p.status === 'sandbox') return false;
          return true;
        });
        if (eligibleIds.length === 0) { state.addLog({ level: 'warn', message: '⚠️ Нет подходящих профилей для нагула' }); return; }

        const api = getElectronAPI();
        const isElectron = !!api;

        set({ warmupStatus: { isRunning: true, profileIds: eligibleIds, completedCount: 0, totalCount: eligibleIds.length, startedAt: Date.now() } });
        state.addLog({ level: 'info', message: `🎯 Запущен нагул для ${eligibleIds.length} профилей` });

        if (isElectron && !state.workerStatus.isRunning) {
          try {
            await api.startAutomation({});
            state.addLog({ level: 'success', message: '✅ Автоматизация для нагула активирована' });
          } catch (e) {
            state.addLog({ level: 'error', message: `❌ Ошибка: ${e}` });
            set({ warmupStatus: DEFAULT_WARMUP_STATUS });
            return;
          }
        }
        if (!isElectron) { state.addLog({ level: 'warn', message: '⚠️ Веб-режим — нагул симулируется' }); }

        const intervalId = window.setInterval(() => { runManualWarmupStep(get, set); }, 5000);
        set({ warmupInterval: intervalId });
        setTimeout(() => runManualWarmupStep(get, set), 500);
      },

      stopWarmup: async () => {
        const state = get();
        if (state.warmupInterval) clearInterval(state.warmupInterval);
        const api = getElectronAPI();
        if (api && !state.workerStatus.isRunning) {
          try { await api.stopAutomation(); } catch (e) { console.error('Error stopping:', e); }
        }
        set((s) => ({
          warmupStatus: DEFAULT_WARMUP_STATUS,
          warmupInterval: null,
          currentAction: s.workerStatus.isRunning ? s.currentAction : DEFAULT_ACTION,
          profiles: s.profiles.map(p =>
            (p.status === 'warming' && s.warmupStatus.profileIds.includes(p.id)) ? { ...p, status: 'new' as const } : p
          ),
        }));
        get().addLog({ level: 'warn', message: '⏹ Нагул остановлен' });
      },

      // LOGS
      addLog: (entry) => set((state) => ({
        logs: [{ ...entry, id: uuidv4(), timestamp: Date.now() }, ...state.logs].slice(0, 500),
      })),
      clearLogs: () => set({ logs: [] }),
      setCurrentAction: (action) => set((state) => ({ currentAction: { ...state.currentAction, ...action } })),
      resetStatistics: () => set({ statistics: DEFAULT_STATISTICS }),
    }),
    {
      name: 'trafficbot-storage',
      partialize: (state) => ({
        proxies: state.proxies,
        profiles: state.profiles,
        tasks: state.tasks,
        behaviorSettings: state.behaviorSettings,
        apiSettings: state.apiSettings,
        statistics: state.statistics,
      }),
    }
  )
);
