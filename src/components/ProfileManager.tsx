import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/appStore';
import {
  Users, Trash2, Upload, Wand2, Play, Square, Timer,
  Cookie, Unlock
} from 'lucide-react';

export const ProfileManager: React.FC = () => {
  const {
    profiles, proxies, behaviorSettings, warmupStatus,
    removeProfile, importUserAgents, generateProfiles, clearProfiles,
    releaseFromSandbox, startWarmupForProfiles, stopWarmup,
  } = useAppStore();

  const [showImportModal, setShowImportModal] = useState(false);
  const [importText, setImportText] = useState('');
  const [genCount, setGenCount] = useState(5);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Timer for sandbox countdown
  const [, setTick] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  const eligibleProfileIds = profiles
    .filter(p => p.warmupCount < behaviorSettings.warmupSitesCount && p.status !== 'working' && p.status !== 'sandbox')
    .map(p => p.id);

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (selectedIds.size === eligibleProfileIds.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(eligibleProfileIds));
  };

  const handleImport = () => {
    if (!importText.trim()) return;
    importUserAgents(importText);
    setImportText('');
    setShowImportModal(false);
  };

  const handleStartWarmup = () => {
    const ids = Array.from(selectedIds);
    startWarmupForProfiles(ids);
  };

  const getStatusBadge = (status: string) => {
    const map: Record<string, { color: string; label: string }> = {
      new: { color: 'bg-gray-500/20 text-gray-400', label: 'Новый' },
      warming: { color: 'bg-orange-500/20 text-orange-400', label: 'Нагул' },
      sandbox: { color: 'bg-yellow-500/20 text-yellow-400', label: 'Песочница' },
      ready: { color: 'bg-emerald-500/20 text-emerald-400', label: 'Готов' },
      working: { color: 'bg-blue-500/20 text-blue-400', label: 'Работает' },
    };
    const s = map[status] || map.new;
    return <span className={`text-xs px-2 py-0.5 rounded-full ${s.color}`}>{s.label}</span>;
  };

  const getProxyLabel = (proxyId: string | null) => {
    if (!proxyId) return <span className="text-gray-600 text-xs">—</span>;
    const proxy = proxies.find(p => p.id === proxyId);
    return proxy ? <span className="text-purple-400 text-xs font-mono">{proxy.address}:{proxy.port}</span> : <span className="text-red-400 text-xs">удалён</span>;
  };

  const formatRemaining = (ms: number) => {
    if (ms <= 0) return 'Готов';
    const s = Math.floor(ms / 1000);
    const m = Math.floor(s / 60);
    const h = Math.floor(m / 60);
    if (h > 0) return `${h}ч ${m % 60}м`;
    if (m > 0) return `${m}м ${s % 60}с`;
    return `${s}с`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-400" />
            Профили User-Agent
          </h1>
          <p className="text-gray-400 text-sm mt-1">Управление профилями для имитации реальных пользователей</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowImportModal(true)} className="flex items-center gap-1.5 bg-gray-700 hover:bg-gray-600 text-white px-3 py-2 rounded-lg text-sm">
            <Upload className="w-4 h-4" /> Импорт
          </button>
          <div className="flex items-center gap-1">
            <input type="number" value={genCount} onChange={e => setGenCount(Math.max(1, parseInt(e.target.value) || 1))} min={1} max={100} className="w-16 bg-gray-700 border border-gray-600 rounded-lg px-2 py-2 text-white text-sm text-center focus:outline-none" />
            <button onClick={() => generateProfiles(genCount)} className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white px-3 py-2 rounded-lg text-sm">
              <Wand2 className="w-4 h-4" /> Генерация
            </button>
          </div>
          {profiles.length > 0 && (
            <button onClick={clearProfiles} className="flex items-center gap-1.5 bg-red-600/20 hover:bg-red-600/30 text-red-400 px-3 py-2 rounded-lg text-sm">
              <Trash2 className="w-4 h-4" /> Очистить
            </button>
          )}
        </div>
      </div>

      {/* Warmup controls */}
      {profiles.length > 0 && (
        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={selectAll} className="text-xs text-gray-400 hover:text-white px-2 py-1 bg-gray-700 rounded">
              {selectedIds.size === eligibleProfileIds.length ? 'Снять все' : 'Выбрать все'}
            </button>
            <span className="text-xs text-gray-500">Выбрано: {selectedIds.size}</span>
          </div>
          {!warmupStatus.isRunning ? (
            <button onClick={handleStartWarmup} disabled={selectedIds.size === 0}
              className="flex items-center gap-1.5 bg-orange-600 hover:bg-orange-500 disabled:bg-gray-700 disabled:text-gray-500 text-white px-4 py-2 rounded-lg text-sm">
              <Play className="w-4 h-4" /> Запустить нагул
            </button>
          ) : (
            <button onClick={stopWarmup} className="flex items-center gap-1.5 bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded-lg text-sm">
              <Square className="w-4 h-4" /> Остановить нагул
            </button>
          )}
        </div>
      )}

      {/* Profiles table */}
      {profiles.length === 0 ? (
        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-12 text-center">
          <Users className="w-12 h-12 text-gray-700 mx-auto mb-3" />
          <p className="text-gray-400 font-medium">Нет профилей</p>
          <p className="text-gray-600 text-sm mt-1">Импортируйте User-Agent строки или сгенерируйте профили</p>
        </div>
      ) : (
        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-700/50">
                <th className="w-10 px-3 py-3"></th>
                <th className="text-left px-3 py-3 text-gray-400 font-medium">User-Agent</th>
                <th className="text-left px-3 py-3 text-gray-400 font-medium">Прокси</th>
                <th className="text-left px-3 py-3 text-gray-400 font-medium">Cookies</th>
                <th className="text-left px-3 py-3 text-gray-400 font-medium">Нагул</th>
                <th className="text-left px-3 py-3 text-gray-400 font-medium">Статус</th>
                <th className="text-left px-3 py-3 text-gray-400 font-medium">Действия</th>
              </tr>
            </thead>
            <tbody>
              {profiles.map(profile => {
                const isEligible = eligibleProfileIds.includes(profile.id);
                const isSelected = selectedIds.has(profile.id);
                const hasData = profile.cookies.length > 0 || (profile.diskCookiesCount || 0) > 0;
                const isSandbox = profile.status === 'sandbox' && profile.sandboxUntil;
                const remaining = isSandbox ? profile.sandboxUntil! - Date.now() : 0;

                return (
                  <tr key={profile.id} className="border-b border-gray-700/30 hover:bg-gray-700/20">
                    <td className="px-3 py-3 text-center">
                      <input type="checkbox" checked={isSelected} onChange={() => toggleSelect(profile.id)}
                        disabled={!isEligible || warmupStatus.isRunning}
                        className="rounded border-gray-600 bg-gray-700 text-blue-500 disabled:opacity-30" />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-1.5">
                        {hasData && <Cookie className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                        <span className="text-white text-xs font-mono truncate max-w-xs">
                          {profile.userAgent.length > 55 ? profile.userAgent.slice(0, 55) + '...' : profile.userAgent}
                        </span>
                      </div>
                      <div className="flex gap-2 mt-0.5">
                        <span className="text-gray-600 text-xs">{profile.language}</span>
                        <span className="text-gray-600 text-xs">{profile.platform}</span>
                        <span className="text-gray-600 text-xs">{profile.resolution}</span>
                      </div>
                    </td>
                    <td className="px-3 py-3">{getProxyLabel(profile.proxyId)}</td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-1">
                        <Cookie className="w-3 h-3 text-gray-500" />
                        <span className="text-white text-xs">{profile.cookies.length}</span>
                        {(profile.diskCookiesCount || 0) > 0 && (
                          <span className="text-gray-500 text-xs">+{profile.diskCookiesCount} 💾</span>
                        )}
                      </div>
                      <span className={`text-xs ${(profile.totalVisits || 0) > 0 ? 'text-emerald-400' : 'text-gray-600'}`}>
                        {profile.totalVisits || 0} визитов
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span className="text-xs text-gray-400">{profile.warmupCount}/{behaviorSettings.warmupSitesCount}</span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="space-y-1">
                        {getStatusBadge(profile.status)}
                        {isSandbox && (
                          <div className="text-xs">
                            {remaining > 0 ? (
                              <span className="text-yellow-400 flex items-center gap-1">
                                <Timer className="w-3 h-3" />
                                {formatRemaining(remaining)}
                              </span>
                            ) : (
                              <span className="text-emerald-400">Готов к выходу</span>
                            )}
                          </div>
                        )}
                        {profile.lastUsed && profile.status !== 'sandbox' && (
                          <span className="text-gray-600 text-xs block">
                            {new Date(profile.lastUsed).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex gap-1">
                        {profile.status === 'sandbox' && (
                          <button onClick={() => releaseFromSandbox(profile.id)} className="p-1.5 hover:bg-gray-700 rounded text-gray-400 hover:text-emerald-400" title="Выпустить из песочницы">
                            <Unlock className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button onClick={() => removeProfile(profile.id)} className="p-1.5 hover:bg-gray-700 rounded text-gray-400 hover:text-red-400">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={() => setShowImportModal(false)}>
          <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 w-full max-w-lg space-y-4" onClick={e => e.stopPropagation()}>
            <h3 className="text-white font-semibold text-lg">Импорт User-Agent</h3>
            <div>
              <label className="text-sm text-gray-400 block mb-1">User-Agent строки (по одной на строку)</label>
              <textarea value={importText} onChange={e => setImportText(e.target.value)} rows={8}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-blue-500 focus:outline-none font-mono resize-none"
                placeholder="Mozilla/5.0 (Windows NT 10.0; Win64; x64) ..." />
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowImportModal(false)} className="px-4 py-2 text-gray-400 hover:text-white text-sm">Отмена</button>
              <button onClick={handleImport} className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm">Импортировать</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
