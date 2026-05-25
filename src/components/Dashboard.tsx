import React, { useEffect, useState } from 'react';
import { useAppStore } from '../store/appStore';
import { BehaviorVisualizer } from './BehaviorVisualizer';
import {
  Activity, Users, Server, ListChecks, Play, Square,
  Clock, CheckCircle, AlertTriangle, TrendingUp, Timer, RotateCcw
} from 'lucide-react';

export const Dashboard: React.FC = () => {
  const {
    proxies, profiles, tasks, workerStatus, logs, statistics,
    startWorker, stopWorker, behaviorSettings, resetStatistics
  } = useAppStore();

  const [uptime, setUptime] = useState(0);

  // Обновление аптайма
  useEffect(() => {
    if (!workerStatus.isRunning || !workerStatus.startedAt) {
      setUptime(0);
      return;
    }

    const interval = setInterval(() => {
      setUptime(Math.floor((Date.now() - workerStatus.startedAt!) / 1000));
    }, 1000);

    return () => clearInterval(interval);
  }, [workerStatus.isRunning, workerStatus.startedAt]);

  const isElectronMode = typeof window !== 'undefined' && !!(window as any).electronAPI?.isElectron;
  const readyProfiles = profiles.filter(p => p.status === 'ready').length;
  const warmingProfiles = profiles.filter(p => p.status === 'warming').length;
  const sandboxProfiles = profiles.filter(p => p.status === 'sandbox').length;
  const workingProfiles = profiles.filter(p => p.status === 'working').length;
  const newProfiles = profiles.filter(p => p.status === 'new').length;
  const activeProxies = proxies.filter(p => p.status === 'active').length;
  const enabledTasks = tasks.filter(t => t.enabled).length;
  const totalRuns = tasks.reduce((sum, t) => sum + t.completedRuns, 0);
  const totalCookies = profiles.reduce((s, p) => s + p.cookies.length, 0);

  const formatUptime = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  const formatTime = (seconds: number) => {
    if (seconds < 60) return `${seconds}с`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}м ${seconds % 60}с`;
    return `${Math.floor(seconds / 3600)}ч ${Math.floor((seconds % 3600) / 60)}м`;
  };

  const recentLogs = logs.slice(0, 10);

  return (
    <div className="space-y-6">
      {/* Header with Start/Stop */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Панель управления</h1>
          <p className="text-gray-400 text-sm mt-1">TrafficBot Pro — накрутка поискового трафика</p>
        </div>
        <div className="flex items-center gap-4">
          {workerStatus.isRunning && (
            <div className="flex items-center gap-2 text-emerald-400">
              <div className="w-2.5 h-2.5 bg-emerald-400 rounded-full animate-pulse" />
              <span className="text-sm font-medium">Работает {formatUptime(uptime)}</span>
            </div>
          )}
          {!workerStatus.isRunning ? (
            <button
              onClick={startWorker}
              disabled={profiles.length === 0 || tasks.length === 0}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-700 disabled:text-gray-500 text-white px-6 py-2.5 rounded-lg font-medium transition-all shadow-lg shadow-emerald-600/20 disabled:shadow-none"
            >
              <Play className="w-5 h-5" />
              Запустить
            </button>
          ) : (
            <button
              onClick={stopWorker}
              className="flex items-center gap-2 bg-red-600 hover:bg-red-500 text-white px-6 py-2.5 rounded-lg font-medium transition-all shadow-lg shadow-red-600/20"
            >
              <Square className="w-5 h-5" />
              Остановить
            </button>
          )}
        </div>
      </div>

      {/* Desktop mode warning */}
      {!isElectronMode && workerStatus.isRunning && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
          <div>
            <p className="text-red-200 text-sm font-medium">⚠️ Веб-режим — сайты НЕ посещаются реально</p>
            <p className="text-red-200/70 text-xs">Для настоящих визитов, которые видны в аналитике, запустите <strong>START-ELECTRON.bat</strong> (Desktop версия с Puppeteer)</p>
          </div>
        </div>
      )}
      {isElectronMode && workerStatus.isRunning && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-4 flex items-center gap-3">
          <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
          <div>
            <p className="text-emerald-200 text-sm font-medium">✅ Desktop режим — реальный браузер Puppeteer</p>
            <p className="text-emerald-200/70 text-xs">Сайты посещаются по-настоящему, визиты видны в Яндекс.Метрике / Google Analytics</p>
          </div>
        </div>
      )}

      {/* Warnings */}
      {profiles.length === 0 && (
        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-yellow-400 shrink-0" />
          <div>
            <p className="text-yellow-200 text-sm font-medium">Нет профилей</p>
            <p className="text-yellow-200/70 text-xs">Перейдите в раздел "Профили" и создайте или импортируйте профили</p>
          </div>
        </div>
      )}
      {tasks.length === 0 && (
        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-yellow-400 shrink-0" />
          <div>
            <p className="text-yellow-200 text-sm font-medium">Нет задач</p>
            <p className="text-yellow-200/70 text-xs">Перейдите в раздел "Задачи" и создайте поисковую задачу</p>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<Users className="w-5 h-5" />}
          title="Профили"
          value={profiles.length.toString()}
          subtitle={`Готовы: ${readyProfiles} | Работают: ${workingProfiles}`}
          color="blue"
        />
        <StatCard
          icon={<Server className="w-5 h-5" />}
          title="Прокси"
          value={behaviorSettings.useProxies ? proxies.length.toString() : 'Выкл'}
          subtitle={behaviorSettings.useProxies ? `Активных: ${activeProxies}` : 'Работа без прокси'}
          color="purple"
        />
        <StatCard
          icon={<ListChecks className="w-5 h-5" />}
          title="Задачи"
          value={tasks.length.toString()}
          subtitle={`Включено: ${enabledTasks} | Визитов: ${totalRuns}`}
          color="amber"
        />
        <StatCard
          icon={<Timer className="w-5 h-5" />}
          title="Песочница"
          value={sandboxProfiles.toString()}
          subtitle={`Нагул: ${warmingProfiles} | Новых: ${newProfiles}`}
          color="emerald"
        />
      </div>

      {/* Behavior Visualizer */}
      <BehaviorVisualizer />

      {/* Statistics & Profile Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Statistics */}
        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-white font-semibold flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              Статистика (сохраняется)
            </h3>
            <button
              onClick={resetStatistics}
              className="text-xs text-gray-500 hover:text-gray-400 flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              Сбросить
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <MiniStat
              label="Всего визитов"
              value={statistics.totalVisits.toString()}
              icon={<CheckCircle className="w-4 h-4 text-emerald-400" />}
            />
            <MiniStat
              label="Время на сайтах"
              value={formatTime(statistics.totalTimeSpent)}
              icon={<Clock className="w-4 h-4 text-blue-400" />}
            />
            <MiniStat
              label="Профилей нагуляно"
              value={statistics.profilesWarmedUp.toString()}
              icon={<Users className="w-4 h-4 text-purple-400" />}
            />
            <MiniStat
              label="Куки собрано"
              value={totalCookies.toString()}
              icon={<Activity className="w-4 h-4 text-amber-400" />}
            />
          </div>
          {statistics.lastRunDate && (
            <p className="text-xs text-gray-600 mt-4">
              Последний запуск: {new Date(statistics.lastRunDate).toLocaleString('ru-RU')}
            </p>
          )}
        </div>

        {/* Profile Status */}
        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-5">
          <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-400" />
            Статус профилей
          </h3>
          <div className="space-y-3">
            <StatusBar label="Новые" count={newProfiles} total={profiles.length} color="bg-gray-400" />
            <StatusBar label="Нагул" count={warmingProfiles} total={profiles.length} color="bg-yellow-400" />
            <StatusBar label="Песочница" count={sandboxProfiles} total={profiles.length} color="bg-orange-400" />
            <StatusBar label="Готовы" count={readyProfiles} total={profiles.length} color="bg-emerald-400" />
            <StatusBar label="Работают" count={workingProfiles} total={profiles.length} color="bg-blue-400" />
          </div>
        </div>
      </div>

      {/* Recent Logs */}
      <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-5">
        <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
          <Clock className="w-4 h-4 text-gray-400" />
          Последние события
        </h3>
        {recentLogs.length === 0 ? (
          <p className="text-gray-500 text-sm text-center py-8">
            Нет событий. Запустите воркер для начала работы.
          </p>
        ) : (
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {recentLogs.map((log) => (
              <div key={log.id} className="flex items-start gap-3 text-sm">
                <span className="text-gray-500 whitespace-nowrap font-mono text-xs mt-0.5">
                  {new Date(log.timestamp).toLocaleTimeString('ru-RU')}
                </span>
                <LogIcon level={log.level} />
                <span className={`${
                  log.level === 'error' ? 'text-red-400' :
                  log.level === 'warn' ? 'text-yellow-400' :
                  log.level === 'success' ? 'text-emerald-400' :
                  'text-gray-300'
                }`}>
                  {log.message}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const LogIcon: React.FC<{ level: string }> = ({ level }) => {
  switch (level) {
    case 'error': return <AlertTriangle className="w-3.5 h-3.5 text-red-400 mt-0.5 shrink-0" />;
    case 'warn': return <AlertTriangle className="w-3.5 h-3.5 text-yellow-400 mt-0.5 shrink-0" />;
    case 'success': return <CheckCircle className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />;
    default: return <Activity className="w-3.5 h-3.5 text-blue-400 mt-0.5 shrink-0" />;
  }
};

const StatCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  value: string;
  subtitle: string;
  color: string;
}> = ({ icon, title, value, subtitle, color }) => {
  const colorClasses: Record<string, string> = {
    blue: 'from-blue-500/20 to-blue-600/5 border-blue-500/20',
    purple: 'from-purple-500/20 to-purple-600/5 border-purple-500/20',
    amber: 'from-amber-500/20 to-amber-600/5 border-amber-500/20',
    emerald: 'from-emerald-500/20 to-emerald-600/5 border-emerald-500/20',
  };
  const iconColors: Record<string, string> = {
    blue: 'text-blue-400',
    purple: 'text-purple-400',
    amber: 'text-amber-400',
    emerald: 'text-emerald-400',
  };

  return (
    <div className={`bg-gradient-to-br ${colorClasses[color]} border rounded-xl p-5`}>
      <div className="flex items-center gap-2 mb-3">
        <span className={iconColors[color]}>{icon}</span>
        <span className="text-gray-400 text-sm">{title}</span>
      </div>
      <div className="text-3xl font-bold text-white mb-1">{value}</div>
      <div className="text-xs text-gray-500">{subtitle}</div>
    </div>
  );
};

const StatusBar: React.FC<{
  label: string;
  count: number;
  total: number;
  color: string;
}> = ({ label, count, total, color }) => {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className="text-gray-400">{label}</span>
        <span className="text-gray-300">{count}</span>
      </div>
      <div className="w-full bg-gray-700/50 rounded-full h-2">
        <div className={`${color} h-2 rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};

const MiniStat: React.FC<{
  label: string;
  value: string;
  icon: React.ReactNode;
}> = ({ label, value, icon }) => (
  <div className="bg-gray-700/30 rounded-lg p-3">
    <div className="flex items-center gap-2 mb-1">
      {icon}
      <span className="text-gray-400 text-xs">{label}</span>
    </div>
    <div className="text-xl font-bold text-white">{value}</div>
  </div>
);
