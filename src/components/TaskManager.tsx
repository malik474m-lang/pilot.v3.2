import React, { useState } from 'react';
import { useAppStore } from '../store/appStore';
import {
  ListChecks, Plus, Trash2, X, Search, Globe, Clock,
  ToggleLeft, ToggleRight, FileText, FileJson, Upload, Download, Copy
} from 'lucide-react';

export const TaskManager: React.FC = () => {
  const { tasks, addTask, removeTask, updateTask, addLog } = useAppStore();
  const [showAddModal, setShowAddModal] = useState(false);
  const [appendTaskId, setAppendTaskId] = useState<string | null>(null); // ID задачи для добавления фраз из файла
  const [exportTaskId, setExportTaskId] = useState<string | null>(null); // ID задачи для экспорта фраз
  const [loadingFile, setLoadingFile] = useState(false);
  const [savingFile, setSavingFile] = useState(false);

  const [newTask, setNewTask] = useState({
    targetUrl: '',
    searchPhrases: '',
    searchEngine: 'both' as 'yandex' | 'google' | 'both',
    minTimeOnSite: 60,
    maxTimeOnSite: 300,
    maxSearchPages: 5,
    enabled: true,
  });

  const handleAdd = () => {
    if (!newTask.targetUrl || !newTask.searchPhrases.trim()) {
      addLog({ level: 'error', message: 'Заполните URL сайта и поисковые фразы' });
      return;
    }
    addTask({
      ...newTask,
      searchPhrases: newTask.searchPhrases.split('\n').map(l => l.trim()).filter(Boolean),
    });
    setNewTask({
      targetUrl: '',
      searchPhrases: '',
      searchEngine: 'both',
      minTimeOnSite: 60,
      maxTimeOnSite: 300,
      maxSearchPages: 5,
      enabled: true,
    });
    setShowAddModal(false);
    addLog({ level: 'success', message: `Задача для ${newTask.targetUrl} создана` });
  };

  const toggleTask = (id: string, enabled: boolean) => {
    updateTask(id, { enabled: !enabled });
  };

  // ============================================================
  // ✅ Универсальный загрузчик файла → массив фраз
  // ============================================================
  const loadPhrasesFromFile = async (format: 'txt' | 'json'): Promise<string[] | null> => {
    const api = (window as any).electronAPI;
    if (!api || !api.isElectron) {
      addLog({ level: 'error', message: '❌ Загрузка файлов доступна только в Desktop-версии' });
      return null;
    }

    try {
      const filters = format === 'json'
        ? [{ name: 'JSON файлы', extensions: ['json'] }, { name: 'Все файлы', extensions: ['*'] }]
        : [{ name: 'Текстовые файлы', extensions: ['txt'] }, { name: 'Все файлы', extensions: ['*'] }];

      const result = await api.openFileDialog({ filters });

      if (result.canceled) return null;

      if (!result.success) {
        addLog({ level: 'error', message: `❌ Ошибка чтения файла: ${result.error}` });
        return null;
      }

      let phrases: string[] = [];

      if (format === 'json') {
        let parsed: any;
        try {
          parsed = JSON.parse(result.content);
        } catch (parseErr: any) {
          addLog({ level: 'error', message: `❌ Невалидный JSON: ${parseErr?.message || parseErr}` });
          return null;
        }
        phrases = extractPhrasesFromJson(parsed);
      } else {
        phrases = result.content
          .split('\n')
          .map((l: string) => l.trim())
          .filter(Boolean);
      }

      if (phrases.length === 0) {
        addLog({
          level: 'error',
          message: format === 'json'
            ? '❌ В JSON не найдено фраз. Ожидается: ["фраза1", "фраза2"] или {"phrases": [...]}'
            : '❌ Файл пустой',
        });
        return null;
      }

      addLog({ level: 'success', message: `📂 Файл загружен: ${result.path} (${phrases.length} фраз)` });
      return phrases;
    } catch (err: any) {
      addLog({ level: 'error', message: `❌ Сбой загрузки: ${err?.message || err}` });
      return null;
    }
  };

  // ============================================================
  // ✅ Загрузка фраз в форму создания задачи
  // ============================================================
  const handleLoadIntoForm = async (format: 'txt' | 'json') => {
    setLoadingFile(true);
    try {
      const phrases = await loadPhrasesFromFile(format);
      if (phrases) {
        // Объединяем с тем, что уже введено (если есть)
        const existing = newTask.searchPhrases.split('\n').map(l => l.trim()).filter(Boolean);
        const combined = Array.from(new Set([...existing, ...phrases])); // убираем дубликаты
        setNewTask({ ...newTask, searchPhrases: combined.join('\n') });
      }
    } finally {
      setLoadingFile(false);
    }
  };

  // ============================================================
  // ✅ Добавление фраз из файла к СУЩЕСТВУЮЩЕЙ задаче
  // ============================================================
  const handleAppendToTask = async (format: 'txt' | 'json') => {
    if (!appendTaskId) return;
    const task = tasks.find(t => t.id === appendTaskId);
    if (!task) return;

    setLoadingFile(true);
    try {
      const phrases = await loadPhrasesFromFile(format);
      if (phrases) {
        // Объединяем без дубликатов
        const combined = Array.from(new Set([...task.searchPhrases, ...phrases]));
        const addedCount = combined.length - task.searchPhrases.length;
        updateTask(appendTaskId, { searchPhrases: combined });
        addLog({
          level: 'success',
          message: `✅ К задаче ${task.targetUrl} добавлено ${addedCount} новых фраз (всего: ${combined.length})`,
        });
        setAppendTaskId(null);
      }
    } finally {
      setLoadingFile(false);
    }
  };

  // ============================================================
  // ✅ Экспорт фраз задачи
  // ============================================================
  const exportPhrasesToClipboard = () => {
    const task = tasks.find(t => t.id === exportTaskId);
    if (!task) return;
    const text = task.searchPhrases.join('\n');
    navigator.clipboard.writeText(text);
    addLog({ level: 'success', message: `📋 Скопировано в буфер: ${task.searchPhrases.length} фраз` });
    setExportTaskId(null);
  };

  const exportPhrasesToTxt = async () => {
    const task = tasks.find(t => t.id === exportTaskId);
    if (!task) return;

    const api = (window as any).electronAPI;
    if (!api || !api.isElectron) {
      addLog({ level: 'error', message: '❌ Сохранение в файл доступно только в Desktop-версии' });
      return;
    }

    setSavingFile(true);
    try {
      const text = task.searchPhrases.join('\n');
      const safeName = task.targetUrl.replace(/[^a-z0-9.-]/gi, '_');
      const defaultName = `phrases-${safeName}-${new Date().toISOString().slice(0, 10)}.txt`;

      const result = await api.saveFileDialog(text, defaultName);

      if (result.canceled) {
        setSavingFile(false);
        return;
      }

      if (result.success) {
        addLog({ level: 'success', message: `💾 Экспортировано: ${result.path}` });
        setExportTaskId(null);
      } else {
        addLog({ level: 'error', message: `❌ Ошибка сохранения: ${result.error}` });
      }
    } catch (err: any) {
      addLog({ level: 'error', message: `❌ Сбой сохранения: ${err?.message || err}` });
    } finally {
      setSavingFile(false);
    }
  };

  const exportPhrasesToJson = async () => {
    const task = tasks.find(t => t.id === exportTaskId);
    if (!task) return;

    const api = (window as any).electronAPI;
    if (!api || !api.isElectron) {
      addLog({ level: 'error', message: '❌ Сохранение в файл доступно только в Desktop-версии' });
      return;
    }

    setSavingFile(true);
    try {
      const exportData = {
        version: '2.0',
        exportedAt: new Date().toISOString(),
        targetUrl: task.targetUrl,
        searchEngine: task.searchEngine,
        count: task.searchPhrases.length,
        phrases: task.searchPhrases,
      };

      const json = JSON.stringify(exportData, null, 2);
      const safeName = task.targetUrl.replace(/[^a-z0-9.-]/gi, '_');
      const defaultName = `phrases-${safeName}-${new Date().toISOString().slice(0, 10)}.json`;

      const result = await api.saveFileDialog(json, defaultName);

      if (result.canceled) {
        setSavingFile(false);
        return;
      }

      if (result.success) {
        addLog({ level: 'success', message: `💾 Экспортировано (JSON): ${result.path}` });
        setExportTaskId(null);
      } else {
        addLog({ level: 'error', message: `❌ Ошибка сохранения: ${result.error}` });
      }
    } catch (err: any) {
      addLog({ level: 'error', message: `❌ Сбой сохранения: ${err?.message || err}` });
    } finally {
      setSavingFile(false);
    }
  };

  const getEngineLabel = (engine: string) => {
    switch (engine) {
      case 'yandex': return 'Яндекс';
      case 'google': return 'Google';
      case 'both': return 'Оба';
      default: return engine;
    }
  };

  const getEngineColor = (engine: string) => {
    switch (engine) {
      case 'yandex': return 'bg-red-500/20 text-red-400';
      case 'google': return 'bg-blue-500/20 text-blue-400';
      case 'both': return 'bg-purple-500/20 text-purple-400';
      default: return 'bg-gray-500/20 text-gray-400';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <ListChecks className="w-6 h-6 text-amber-400" />
            Поисковые задачи
          </h1>
          <p className="text-gray-400 text-sm mt-1">Настройка поисковых фраз и целевых сайтов</p>
        </div>
        <button onClick={() => setShowAddModal(true)} className="flex items-center gap-1.5 bg-amber-600 hover:bg-amber-500 text-white px-4 py-2 rounded-lg text-sm transition-all">
          <Plus className="w-4 h-4" /> Новая задача
        </button>
      </div>

      {/* Task Cards */}
      {tasks.length === 0 ? (
        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl text-center py-16">
          <Search className="w-12 h-12 text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400 mb-2">Нет поисковых задач</p>
          <p className="text-gray-500 text-sm">Создайте задачу с поисковыми фразами и целевым URL</p>
        </div>
      ) : (
        <div className="space-y-4">
          {tasks.map((task) => (
            <div key={task.id} className={`bg-gray-800/50 border rounded-xl p-5 transition-all ${
              task.enabled ? 'border-gray-700/50' : 'border-gray-700/30 opacity-60'
            }`}>
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <Globe className="w-4 h-4 text-blue-400" />
                    <span className="text-white font-medium">{task.targetUrl}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${getEngineColor(task.searchEngine)}`}>
                      {getEngineLabel(task.searchEngine)}
                    </span>
                    {task.status === 'running' && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center gap-1">
                        <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                        Работает
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-4 text-xs text-gray-500">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {task.minTimeOnSite}—{task.maxTimeOnSite} сек на сайте
                    </span>
                    <span className="flex items-center gap-1">
                      <Search className="w-3 h-3" />
                      До {task.maxSearchPages} стр. поиска
                    </span>
                    <span className="flex items-center gap-1">
                      ✅ {task.completedRuns} визитов
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {/* ✅ НОВОЕ: Добавить фразы из файла */}
                  <button
                    onClick={() => setAppendTaskId(task.id)}
                    className="p-1.5 text-gray-500 hover:text-blue-400 transition-colors"
                    title="Добавить фразы из файла"
                  >
                    <Upload className="w-4 h-4" />
                  </button>
                  {/* ✅ НОВОЕ: Экспорт фраз */}
                  <button
                    onClick={() => setExportTaskId(task.id)}
                    className="p-1.5 text-gray-500 hover:text-emerald-400 transition-colors"
                    title="Экспорт фраз"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => toggleTask(task.id, task.enabled)}
                    className="transition-colors"
                    title={task.enabled ? 'Отключить' : 'Включить'}
                  >
                    {task.enabled ? (
                      <ToggleRight className="w-7 h-7 text-emerald-400" />
                    ) : (
                      <ToggleLeft className="w-7 h-7 text-gray-500" />
                    )}
                  </button>
                  <button
                    onClick={() => removeTask(task.id)}
                    className="p-1.5 text-gray-500 hover:text-red-400 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Search Phrases */}
              <div className="mt-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-gray-500">
                    Поисковые фразы: <span className="text-gray-400 font-semibold">{task.searchPhrases.length}</span>
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {task.searchPhrases.map((phrase, i) => (
                    <span key={i} className="text-xs bg-gray-700/50 text-gray-300 px-2.5 py-1 rounded-md border border-gray-600/30">
                      {phrase}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-white">Новая поисковая задача</h3>
              <button onClick={() => setShowAddModal(false)} className="text-gray-500 hover:text-gray-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-sm text-gray-400 mb-1 block">Целевой сайт (URL)</label>
                <input
                  value={newTask.targetUrl}
                  onChange={(e) => setNewTask({...newTask, targetUrl: e.target.value})}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-amber-500 focus:outline-none"
                  placeholder="example.com"
                />
              </div>
              <div>
                <label className="text-sm text-gray-400 mb-1 block">Поисковая система</label>
                <select
                  value={newTask.searchEngine}
                  onChange={(e) => setNewTask({...newTask, searchEngine: e.target.value as 'yandex' | 'google' | 'both'})}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-amber-500 focus:outline-none"
                >
                  <option value="both">Яндекс + Google</option>
                  <option value="yandex">Только Яндекс</option>
                  <option value="google">Только Google</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-sm text-gray-400">
                    Поисковые фразы (по одной на строку)
                  </label>
                  {newTask.searchPhrases.trim() && (
                    <span className="text-xs text-gray-500">
                      Будет добавлено: <span className="text-amber-400 font-semibold">
                        {newTask.searchPhrases.split('\n').filter(l => l.trim()).length}
                      </span>
                    </span>
                  )}
                </div>

                {/* ✅ НОВОЕ: Кнопки загрузки в форму */}
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <button
                    type="button"
                    onClick={() => handleLoadIntoForm('txt')}
                    disabled={loadingFile}
                    className="flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-600 text-gray-200 py-2 rounded-lg text-xs font-medium transition-all"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    {loadingFile ? 'Загрузка...' : 'Загрузить .txt'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLoadIntoForm('json')}
                    disabled={loadingFile}
                    className="flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-600 text-gray-200 py-2 rounded-lg text-xs font-medium transition-all"
                  >
                    <FileJson className="w-3.5 h-3.5" />
                    {loadingFile ? 'Загрузка...' : 'Загрузить .json'}
                  </button>
                </div>

                <textarea
                  value={newTask.searchPhrases}
                  onChange={(e) => setNewTask({...newTask, searchPhrases: e.target.value})}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-amber-500 focus:outline-none h-32 font-mono"
                  placeholder={"купить товар москва\nинтернет магазин доставка\nлучшие цены на товар\n..."}
                />
                <p className="text-xs text-gray-500 mt-1">
                  💡 Загрузка из файла добавит фразы к уже введённым. Дубликаты будут автоматически удалены.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-sm text-gray-400 mb-1 block">Мин. время (сек)</label>
                  <input
                    type="number"
                    value={newTask.minTimeOnSite}
                    onChange={(e) => setNewTask({...newTask, minTimeOnSite: parseInt(e.target.value) || 30})}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-400 mb-1 block">Макс. время (сек)</label>
                  <input
                    type="number"
                    value={newTask.maxTimeOnSite}
                    onChange={(e) => setNewTask({...newTask, maxTimeOnSite: parseInt(e.target.value) || 300})}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-400 mb-1 block">Макс. стр. поиска</label>
                  <input
                    type="number"
                    value={newTask.maxSearchPages}
                    onChange={(e) => setNewTask({...newTask, maxSearchPages: parseInt(e.target.value) || 5})}
                    className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>
              <button
                onClick={handleAdd}
                className="w-full bg-amber-600 hover:bg-amber-500 text-white py-2.5 rounded-lg font-medium transition-all"
              >
                Создать задачу
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ✅ НОВОЕ: Append Phrases Modal — добавить фразы из файла к существующей задаче */}
      {appendTaskId && (() => {
        const task = tasks.find(t => t.id === appendTaskId);
        if (!task) return null;
        return (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 w-full max-w-lg shadow-2xl">
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-lg font-semibold text-white">Добавить фразы к задаче</h3>
                <button onClick={() => setAppendTaskId(null)} className="text-gray-500 hover:text-gray-300">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-3">
                <p className="text-sm text-gray-400">
                  Задача: <span className="text-white font-semibold">{task.targetUrl}</span>
                </p>
                <p className="text-xs text-gray-500">
                  Сейчас в задаче: <span className="text-amber-400 font-semibold">{task.searchPhrases.length}</span> фраз.
                  Новые фразы будут добавлены, дубликаты пропущены.
                </p>

                <button
                  onClick={() => handleAppendToTask('txt')}
                  disabled={loadingFile}
                  className="w-full flex items-center gap-3 bg-gray-700 hover:bg-gray-600 disabled:opacity-50 text-gray-200 px-4 py-3 rounded-lg text-sm font-medium transition-all"
                >
                  <FileText className="w-5 h-5 text-blue-400" />
                  <div className="text-left flex-1">
                    <div>{loadingFile ? 'Загрузка...' : 'Загрузить из .txt'}</div>
                    <div className="text-xs text-gray-500 font-normal">одна фраза на строку</div>
                  </div>
                </button>

                <button
                  onClick={() => handleAppendToTask('json')}
                  disabled={loadingFile}
                  className="w-full flex items-center gap-3 bg-gray-700 hover:bg-gray-600 disabled:opacity-50 text-gray-200 px-4 py-3 rounded-lg text-sm font-medium transition-all"
                >
                  <FileJson className="w-5 h-5 text-emerald-400" />
                  <div className="text-left flex-1">
                    <div>{loadingFile ? 'Загрузка...' : 'Загрузить из .json'}</div>
                    <div className="text-xs text-gray-500 font-normal">массив строк или {`{"phrases": [...]}`}</div>
                  </div>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ✅ НОВОЕ: Export Phrases Modal */}
      {exportTaskId && (() => {
        const task = tasks.find(t => t.id === exportTaskId);
        if (!task) return null;
        return (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 w-full max-w-lg shadow-2xl">
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-lg font-semibold text-white">Экспорт поисковых фраз</h3>
                <button onClick={() => setExportTaskId(null)} className="text-gray-500 hover:text-gray-300">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-3">
                <p className="text-sm text-gray-400">
                  Задача: <span className="text-white font-semibold">{task.targetUrl}</span>
                </p>
                <p className="text-xs text-gray-500">
                  Будет экспортировано: <span className="text-amber-400 font-semibold">{task.searchPhrases.length}</span> фраз
                </p>

                <button
                  onClick={exportPhrasesToClipboard}
                  disabled={savingFile}
                  className="w-full flex items-center gap-3 bg-gray-700 hover:bg-gray-600 disabled:opacity-50 text-gray-200 px-4 py-3 rounded-lg text-sm font-medium transition-all"
                >
                  <Copy className="w-5 h-5 text-gray-400" />
                  <div className="text-left flex-1">
                    <div>Скопировать в буфер</div>
                    <div className="text-xs text-gray-500 font-normal">одна фраза на строку</div>
                  </div>
                </button>

                <button
                  onClick={exportPhrasesToTxt}
                  disabled={savingFile}
                  className="w-full flex items-center gap-3 bg-gray-700 hover:bg-gray-600 disabled:opacity-50 text-gray-200 px-4 py-3 rounded-lg text-sm font-medium transition-all"
                >
                  <FileText className="w-5 h-5 text-blue-400" />
                  <div className="text-left flex-1">
                    <div>{savingFile ? 'Сохранение...' : 'Сохранить как .txt'}</div>
                    <div className="text-xs text-gray-500 font-normal">одна фраза на строку</div>
                  </div>
                </button>

                <button
                  onClick={exportPhrasesToJson}
                  disabled={savingFile}
                  className="w-full flex items-center gap-3 bg-gray-700 hover:bg-gray-600 disabled:opacity-50 text-gray-200 px-4 py-3 rounded-lg text-sm font-medium transition-all"
                >
                  <FileJson className="w-5 h-5 text-emerald-400" />
                  <div className="text-left flex-1">
                    <div>{savingFile ? 'Сохранение...' : 'Сохранить как .json'}</div>
                    <div className="text-xs text-gray-500 font-normal">с информацией о задаче (URL, поисковик)</div>
                  </div>
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

// ============================================================
// Хелпер: извлечение поисковых фраз из произвольного JSON
// Поддерживает:
//   1) ["фраза1", "фраза2", ...]
//   2) {"phrases": [...]}  /  {"queries": [...]}  /  {"keywords": [...]}
//   3) {"searchPhrases": [...]} — формат экспорта из этого приложения
//   4) [{"phrase": "..."}] или [{"query": "..."}] или [{"keyword": "..."}]
// ============================================================
function extractPhrasesFromJson(data: any): string[] {
  if (!data) return [];

  const result: string[] = [];

  if (Array.isArray(data)) {
    for (const item of data) {
      if (typeof item === 'string' && item.trim()) {
        result.push(item.trim());
      } else if (item && typeof item === 'object') {
        const phrase = item.phrase || item.query || item.keyword || item.text;
        if (typeof phrase === 'string' && phrase.trim()) {
          result.push(phrase.trim());
        }
      }
    }
    return result;
  }

  if (typeof data === 'object') {
    const wrapped =
      data.phrases ||
      data.queries ||
      data.keywords ||
      data.searchPhrases ||
      data.search_phrases;
    if (Array.isArray(wrapped)) {
      return extractPhrasesFromJson(wrapped);
    }
  }

  return result;
}
