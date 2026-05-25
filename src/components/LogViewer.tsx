import React, { useState } from 'react';
import { useAppStore } from '../store/appStore';
import {
  ScrollText, Trash2, AlertTriangle, CheckCircle, Info, Activity,
  Download
} from 'lucide-react';

export const LogViewer: React.FC = () => {
  const { logs, clearLogs, addLog } = useAppStore();
  const [filter, setFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  const filteredLogs = logs.filter(log => {
    if (filter !== 'all' && log.level !== filter) return false;
    if (search && !log.message.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const exportLogs = () => {
    const text = logs.map(l =>
      `[${new Date(l.timestamp).toLocaleString('ru-RU')}] [${l.level.toUpperCase()}] ${l.message}`
    ).join('\n');
    navigator.clipboard.writeText(text);
    addLog({ level: 'info', message: 'Логи скопированы в буфер обмена' });
  };

  const getLogIcon = (level: string) => {
    switch (level) {
      case 'error': return <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />;
      case 'warn': return <AlertTriangle className="w-3.5 h-3.5 text-yellow-400 shrink-0" />;
      case 'success': return <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
      default: return <Info className="w-3.5 h-3.5 text-blue-400 shrink-0" />;
    }
  };

  const getLogColor = (level: string) => {
    switch (level) {
      case 'error': return 'text-red-400';
      case 'warn': return 'text-yellow-400';
      case 'success': return 'text-emerald-400';
      default: return 'text-gray-300';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <ScrollText className="w-6 h-6 text-gray-400" />
            Журнал событий
          </h1>
          <p className="text-gray-400 text-sm mt-1">Логи работы системы в реальном времени</p>
        </div>
        <div className="flex gap-2">
          <button onClick={exportLogs} className="flex items-center gap-1.5 bg-gray-700 hover:bg-gray-600 text-gray-300 px-4 py-2 rounded-lg text-sm transition-all">
            <Download className="w-4 h-4" /> Экспорт
          </button>
          <button onClick={clearLogs} className="flex items-center gap-1.5 bg-red-600/20 hover:bg-red-600/30 text-red-400 px-4 py-2 rounded-lg text-sm transition-all border border-red-600/30">
            <Trash2 className="w-4 h-4" /> Очистить
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5 bg-gray-800/50 border border-gray-700/50 rounded-lg p-1">
          {[
            { value: 'all', label: 'Все', count: logs.length },
            { value: 'info', label: 'Инфо', count: logs.filter(l => l.level === 'info').length },
            { value: 'success', label: 'Успех', count: logs.filter(l => l.level === 'success').length },
            { value: 'warn', label: 'Предуп.', count: logs.filter(l => l.level === 'warn').length },
            { value: 'error', label: 'Ошибки', count: logs.filter(l => l.level === 'error').length },
          ].map(f => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={`px-3 py-1.5 rounded-md text-xs transition-all ${
                filter === f.value
                  ? 'bg-gray-700 text-white'
                  : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              {f.label} ({f.count})
            </button>
          ))}
        </div>
        <div className="flex-1">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-gray-800/50 border border-gray-700/50 rounded-lg px-3 py-2 text-white text-sm focus:border-gray-600 focus:outline-none"
            placeholder="Поиск по логам..."
          />
        </div>
      </div>

      {/* Log List */}
      <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl overflow-hidden">
        {filteredLogs.length === 0 ? (
          <div className="text-center py-16">
            <Activity className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400 mb-2">Нет событий</p>
            <p className="text-gray-500 text-sm">Запустите воркер для генерации логов</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-700/30 max-h-[600px] overflow-y-auto font-mono text-sm">
            {filteredLogs.map((log) => (
              <div key={log.id} className="flex items-start gap-3 px-4 py-2.5 hover:bg-gray-700/20 transition-colors">
                <span className="text-gray-600 whitespace-nowrap text-xs mt-0.5">
                  {new Date(log.timestamp).toLocaleTimeString('ru-RU', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                </span>
                <span className="mt-0.5">{getLogIcon(log.level)}</span>
                <span className={`${getLogColor(log.level)} break-all`}>
                  {log.message}
                </span>
              </div>
            ))}
          </div>
        )}
        {filteredLogs.length > 0 && (
          <div className="px-4 py-2 border-t border-gray-700/50 flex justify-between items-center">
            <span className="text-xs text-gray-500">
              Показано: {filteredLogs.length} из {logs.length}
            </span>
            <span className="text-xs text-gray-600">Максимум: 500 записей</span>
          </div>
        )}
      </div>
    </div>
  );
};
