/**
 * v2/TopvisorPanel.tsx — ИСПРАВЛЕНО:
 * 1. regions_indexes теперь массив [0] вместо числа 0
 * 2. Позиции показываются по дням (колонки дат)
 * 3. Улучшен парсинг positionsData
 * 
 * ЗАМЕНИТЬ: src/components/TopvisorPanel.tsx
 */
import React, { useEffect, useState } from 'react';
import { useAppStore } from '../store/appStore';
import {
  BarChart3, RefreshCw, Loader2, AlertTriangle, ChevronDown, ChevronUp,
  Globe, TrendingUp, TrendingDown, Minus, Info, Search, Play, Key
} from 'lucide-react';

const getElectronAPI = (): any => {
  if (typeof window !== 'undefined' && (window as any).electronAPI?.isElectron) return (window as any).electronAPI;
  return null;
};

interface Project { id: number; name: string; site: string; }
interface PositionData {
  id?: number;
  name?: string;
  keyword?: string;
  positionsData?: Record<string, any>;
}

export const TopvisorPanel: React.FC = () => {
  const { apiSettings, addLog, setActiveTab } = useAppStore();
  const [loading, setLoading] = useState(false);
  const [balance, setBalance] = useState<number | null>(null);
  const [balanceError, setBalanceError] = useState<string | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [projectsError, setProjectsError] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [keywords, setKeywords] = useState<any[]>([]);
  const [positions, setPositions] = useState<PositionData[]>([]);
  const [positionDates, setPositionDates] = useState<string[]>([]);
  const [positionsLoading, setPositionsLoading] = useState(false);
  const [checkingPositions, setCheckingPositions] = useState(false);
  const [expandedProject, setExpandedProject] = useState<number | null>(null);

  const api = getElectronAPI();
  const isElectron = !!api;
  const isConfigured = apiSettings.topvisorEnabled && apiSettings.topvisorApiKey && apiSettings.topvisorUserId;

  const loadBalance = async () => {
    if (!isElectron || !isConfigured) return;
    setLoading(true); setBalanceError(null);
    try {
      const result = await api.getTopvisorBalance(apiSettings.topvisorUserId, apiSettings.topvisorApiKey);
      if (result?.success) {
        const bal = typeof result.balance === 'number' ? result.balance : parseFloat(result.balance) || 0;
        setBalance(bal); addLog({ level: 'success', message: `✅ Topvisor баланс: ${bal} ₽` });
      } else {
        setBalanceError(result?.error || 'Неизвестная ошибка');
        addLog({ level: 'error', message: `❌ Ошибка Topvisor: ${result?.error}` });
      }
    } catch (e: any) {
      setBalanceError(e?.message || 'Ошибка соединения');
    } finally { setLoading(false); }
  };

  const loadProjects = async () => {
    if (!isElectron || !isConfigured) return;
    setProjectsLoading(true); setProjectsError(null);
    try {
      const result = await api.topvisorGetProjects(apiSettings.topvisorUserId, apiSettings.topvisorApiKey);
      if (result?.success) {
        setProjects(Array.isArray(result.projects) ? result.projects : []);
        addLog({ level: 'success', message: `✅ Загружено ${(result.projects || []).length} проектов` });
      } else {
        setProjectsError(result?.error || 'Не удалось загрузить проекты');
      }
    } catch (e: any) {
      setProjectsError(e?.message || 'Ошибка соединения');
    } finally { setProjectsLoading(false); }
  };

  /**
   * ИСПРАВЛЕНО v2: regions_indexes = [0] (массив!)
   * Раньше передавался regionIndex: 0 (число) → ошибка API
   */
  const loadPositions = async (project: Project) => {
    if (!isElectron || !isConfigured) return;
    setSelectedProject(project); setPositionsLoading(true); setExpandedProject(project.id);
    try {
      // Загружаем ключевые слова
      try {
        const kw = await api.topvisorGetKeywords({
          userId: apiSettings.topvisorUserId,
          apiKey: apiSettings.topvisorApiKey,
          projectId: project.id,
        });
        if (kw?.success) setKeywords(Array.isArray(kw.keywords) ? kw.keywords : []);
      } catch { /* ignore */ }

      // ИСПРАВЛЕНО: regions_indexes как массив [0]
      const today = new Date();
      const weekAgo = new Date(today.getTime() - 7 * 86400000);

      const positionsResult = await api.topvisorGetPositions({
        userId: apiSettings.topvisorUserId,
        apiKey: apiSettings.topvisorApiKey,
        projectId: project.id,
        regionsIndexes: [0],              // ← ИСПРАВЛЕНО: массив вместо числа
        date1: weekAgo.toISOString().split('T')[0],
        date2: today.toISOString().split('T')[0],
        showHeaders: 1,
        showExistsDates: 1,
      });

      if (positionsResult?.success && positionsResult.positions) {
        const posData = positionsResult.positions;
        let keywordPositions: PositionData[] = [];

        if (posData.keywords && Array.isArray(posData.keywords)) {
          keywordPositions = posData.keywords;
        } else if (posData.result?.keywords && Array.isArray(posData.result.keywords)) {
          keywordPositions = posData.result.keywords;
        } else if (Array.isArray(posData)) {
          keywordPositions = posData;
        }

        // Извлекаем даты из headers или existsDates
        let dates: string[] = [];
        if (posData.headers?.dates) dates = posData.headers.dates;
        else if (posData.result?.headers?.dates) dates = posData.result.headers.dates;
        else if (posData.existsDates) dates = posData.existsDates;
        else if (posData.result?.existsDates) dates = posData.result.existsDates;
        else {
          // Фоллбэк: извлекаем даты из ключей positionsData
          const allDates = new Set<string>();
          keywordPositions.forEach(kw => {
            if (kw.positionsData) {
              Object.keys(kw.positionsData).forEach(key => {
                const datePart = key.split(':')[0];
                if (datePart && /^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
                  allDates.add(datePart);
                }
              });
            }
          });
          dates = Array.from(allDates).sort();
        }

        setPositionDates(dates);
        setPositions(keywordPositions);
        addLog({ level: 'success', message: `✅ Позиции для ${project.name}: ${keywordPositions.length} слов, ${dates.length} дат` });
      } else {
        setPositions([]);
        setPositionDates([]);
        const errMsg = positionsResult?.error || 'Нет данных. Запустите проверку позиций';
        addLog({ level: 'warn', message: `⚠️ Позиции: ${errMsg}` });
      }
    } catch (e: any) {
      setPositions([]);
      setPositionDates([]);
      addLog({ level: 'error', message: `❌ Ошибка: ${e?.message || e}` });
    } finally { setPositionsLoading(false); }
  };

  /**
   * ИСПРАВЛЕНО v2: regions_indexes = [0] (массив!)
   */
  const startPositionCheck = async (project: Project) => {
    if (!isElectron || !isConfigured) return;
    setCheckingPositions(true);
    try {
      const result = await api.topvisorCheckPositions({
        userId: apiSettings.topvisorUserId,
        apiKey: apiSettings.topvisorApiKey,
        projectId: project.id,
        regionsIndexes: [0],              // ← ИСПРАВЛЕНО: массив
      });
      if (result?.success) {
        addLog({ level: 'success', message: `✅ Проверка позиций запущена для ${project.name}` });
        setTimeout(loadBalance, 3000);
      } else { addLog({ level: 'error', message: `❌ ${result?.error}` }); }
    } catch (e: any) { addLog({ level: 'error', message: `❌ ${e?.message || e}` }); }
    finally { setCheckingPositions(false); }
  };

  useEffect(() => { if (isElectron && isConfigured) { loadBalance(); loadProjects(); } }, [isConfigured]);

  // Если не настроен
  if (!isConfigured) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2"><BarChart3 className="w-6 h-6 text-cyan-400" /> Позиции в поиске</h1>
          <p className="text-gray-400 text-sm mt-1">Отслеживание позиций сайтов через Topvisor</p>
        </div>
        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-12 text-center">
          <Key className="w-12 h-12 text-gray-700 mx-auto mb-3" />
          <p className="text-gray-400 font-medium">Topvisor не настроен</p>
          <p className="text-gray-600 text-sm mt-1 mb-4">Для отслеживания позиций настройте API-ключ Topvisor в разделе «API»</p>
          <button onClick={() => setActiveTab('api')} className="bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg text-sm">
            Перейти в настройки API
          </button>
        </div>
      </div>
    );
  }

  // Если не Electron
  if (!isElectron) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2"><BarChart3 className="w-6 h-6 text-cyan-400" /> Позиции в поиске</h1>
          <p className="text-gray-400 text-sm mt-1">Отслеживание позиций сайтов через Topvisor</p>
        </div>
        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-yellow-400 shrink-0" />
          <div>
            <p className="text-yellow-200 text-sm font-medium">Требуется Desktop версия</p>
            <p className="text-yellow-200/70 text-xs">Для работы с Topvisor API запустите START-ELECTRON.bat</p>
          </div>
        </div>
      </div>
    );
  }

  /**
   * ИСПРАВЛЕНО v2: Извлечение позиций по дням.
   * Ключи positionsData: "2024-01-15:project_id:region_index" → { position: 5 }
   */
  const getPositionByDate = (item: PositionData, date: string): number | null => {
    const pd = item.positionsData;
    if (!pd || typeof pd !== 'object') return null;

    // Ищем ключ, начинающийся с нужной даты
    for (const key of Object.keys(pd)) {
      if (key.startsWith(date)) {
        const val = pd[key];
        if (val == null) return null;
        const p = val.position ?? val;
        if (p === '--' || p === '-' || p === '' || p === null) return null;
        const n = parseInt(String(p), 10);
        return isNaN(n) ? null : n;
      }
    }
    return null;
  };

  const getPositionColor = (pos: number | null) => {
    if (pos === null) return 'text-gray-600';
    if (pos <= 3) return 'text-emerald-400 font-bold';
    if (pos <= 10) return 'text-green-400';
    if (pos <= 30) return 'text-yellow-400';
    if (pos <= 50) return 'text-orange-400';
    return 'text-red-400';
  };

  const getTrend = (current: number | null, previous: number | null) => {
    if (current === null || previous === null) return null;
    return previous - current; // положительное = рост
  };

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return `${d.getDate().toString().padStart(2, '0')}.${(d.getMonth() + 1).toString().padStart(2, '0')}`;
    } catch { return dateStr; }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2"><BarChart3 className="w-6 h-6 text-cyan-400" /> Позиции в поиске</h1>
          <p className="text-gray-400 text-sm mt-1">Отслеживание позиций по дням через Topvisor</p>
        </div>
        <div className="flex items-center gap-2">
          {balance !== null && <span className="text-emerald-400 text-sm font-medium">{balance.toFixed(2)} ₽</span>}
          <button onClick={loadBalance} disabled={loading} className="p-2 hover:bg-gray-700 rounded-lg">
            <RefreshCw className={`w-4 h-4 text-gray-400 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {(balanceError || projectsError) && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-red-400" />
          <span className="text-red-300 text-sm">{balanceError || projectsError}</span>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-3 text-center">
          <p className="text-xs text-gray-500">Баланс</p>
          <p className="text-lg font-bold text-white">{loading ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : balance !== null ? `${balance.toFixed(2)} ₽` : '—'}</p>
        </div>
        <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-3 text-center">
          <p className="text-xs text-gray-500">Проектов</p>
          <p className="text-lg font-bold text-cyan-400">{projects.length}</p>
        </div>
        <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-3 text-center">
          <p className="text-xs text-gray-500">Ключевых слов</p>
          <p className="text-lg font-bold text-purple-400">{keywords.length}</p>
        </div>
        <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-3 text-center">
          <p className="text-xs text-gray-500">Дат позиций</p>
          <p className="text-lg font-bold text-amber-400">{positionDates.length}</p>
        </div>
      </div>

      {/* Projects list */}
      <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-gray-700/50 flex items-center justify-between">
          <h3 className="text-white font-semibold flex items-center gap-2"><Globe className="w-4 h-4 text-cyan-400" /> Проекты ({projects.length})</h3>
          <button onClick={loadProjects} disabled={projectsLoading} className="p-1.5 hover:bg-gray-700 rounded">
            <RefreshCw className={`w-4 h-4 text-gray-400 ${projectsLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {projectsLoading ? (
          <div className="p-8 text-center"><Loader2 className="w-6 h-6 text-cyan-400 animate-spin mx-auto mb-2" /><p className="text-gray-500 text-sm">Загрузка...</p></div>
        ) : projects.length === 0 ? (
          <div className="p-8 text-center">
            <Search className="w-10 h-10 text-gray-700 mx-auto mb-2" />
            <p className="text-gray-400 text-sm">Нет проектов</p>
            <p className="text-gray-600 text-xs mt-1">Создайте проект в личном кабинете Topvisor</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-700/30">
            {projects.map(project => (
              <div key={project.id}>
                <div className="flex items-center justify-between p-4 hover:bg-gray-700/20 cursor-pointer"
                  onClick={() => { setExpandedProject(expandedProject === project.id ? null : project.id); if (expandedProject !== project.id) loadPositions(project); }}>
                  <div className="flex items-center gap-3">
                    <Globe className="w-4 h-4 text-cyan-400" />
                    <div>
                      <p className="text-white text-sm font-medium">{project.name}</p>
                      <p className="text-gray-500 text-xs">{project.site}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={(e) => { e.stopPropagation(); loadPositions(project); }}
                      className="px-3 py-1.5 bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-400 rounded text-xs">Позиции</button>
                    <button onClick={(e) => { e.stopPropagation(); startPositionCheck(project); }} disabled={checkingPositions}
                      className="px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 rounded text-xs flex items-center gap-1">
                      {checkingPositions ? <Loader2 className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />} Проверить
                    </button>
                    {expandedProject === project.id ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
                  </div>
                </div>

                {/* Развёрнутый вид: позиции ПО ДНЯМ */}
                {expandedProject === project.id && selectedProject?.id === project.id && (
                  <div className="px-4 pb-4">
                    {positionsLoading ? (
                      <div className="py-6 text-center"><Loader2 className="w-5 h-5 text-cyan-400 animate-spin mx-auto mb-2" /><p className="text-gray-500 text-sm">Загрузка позиций...</p></div>
                    ) : positions.length === 0 ? (
                      <div className="py-6 text-center">
                        <Search className="w-8 h-8 text-gray-700 mx-auto mb-2" />
                        <p className="text-gray-400 text-sm">Нет данных о позициях</p>
                        <p className="text-gray-600 text-xs mt-1">Нажмите "Проверить" для запуска сканирования</p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="border-b border-gray-700/50">
                              <th className="text-left py-2 px-2 text-gray-500 font-medium sticky left-0 bg-gray-800/50 min-w-[200px]">Ключевое слово</th>
                              {/* Колонки дат */}
                              {positionDates.map(date => (
                                <th key={date} className="text-center py-2 px-1.5 text-gray-500 font-medium whitespace-nowrap min-w-[50px]">
                                  {formatDate(date)}
                                </th>
                              ))}
                              <th className="text-center py-2 px-2 text-gray-500 font-medium min-w-[70px]">Δ тренд</th>
                            </tr>
                          </thead>
                          <tbody>
                            {positions.slice(0, 100).map((pos, idx) => {
                              const kwName = pos.name || pos.keyword || `#${pos.id || idx}`;
                              const posValues = positionDates.map(d => getPositionByDate(pos, d));
                              // Тренд: разница между предпоследним и последним значением
                              const lastNonNull = [...posValues].reverse().find(v => v !== null);
                              const prevIdx = posValues.lastIndexOf(lastNonNull as any);
                              const prevNonNull = prevIdx > 0 ? posValues.slice(0, prevIdx).reverse().find(v => v !== null) : null;
                              const diff = getTrend(lastNonNull ?? null, prevNonNull ?? null);

                              return (
                                <tr key={idx} className="border-b border-gray-700/20 hover:bg-gray-700/10">
                                  <td className="py-1.5 px-2 text-white sticky left-0 bg-gray-900/80 truncate max-w-[200px]" title={kwName}>{kwName}</td>
                                  {posValues.map((val, di) => (
                                    <td key={di} className={`py-1.5 px-1.5 text-center ${getPositionColor(val)}`}>
                                      {val !== null ? val : <span className="text-gray-700">—</span>}
                                    </td>
                                  ))}
                                  <td className="py-1.5 px-2 text-center">
                                    {diff !== null && diff > 0 && (
                                      <span className="text-emerald-400 flex items-center justify-center gap-0.5"><TrendingUp className="w-3 h-3" />+{diff}</span>
                                    )}
                                    {diff !== null && diff < 0 && (
                                      <span className="text-red-400 flex items-center justify-center gap-0.5"><TrendingDown className="w-3 h-3" />{diff}</span>
                                    )}
                                    {diff !== null && diff === 0 && (
                                      <span className="text-gray-500 flex items-center justify-center gap-0.5"><Minus className="w-3 h-3" />0</span>
                                    )}
                                    {diff === null && <span className="text-gray-700">—</span>}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                        {positions.length > 100 && <p className="text-gray-600 text-xs text-center mt-2">Показано 100 из {positions.length} ключевых слов</p>}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Info */}
      <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4 flex gap-3">
        <Info className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
        <div>
          <h4 className="text-white text-sm font-medium">Как работает Topvisor (v2)</h4>
          <p className="text-gray-400 text-xs mt-1">
            Topvisor проверяет позиции сайтов в Яндекс и Google. Позиции отображаются по дням за последние 7 дней.
            Нажмите "Проверить" для запуска сканирования. Стоимость зависит от количества ключевых слов.
            <br />
            <span className="text-cyan-400">Исправлено в v2:</span> параметр regions_indexes передаётся как массив [0].
          </p>
        </div>
      </div>
    </div>
  );
};
