import React, { useState } from 'react';
import { useAppStore } from '../store/appStore';
import type { Proxy } from '../store/appStore';
import { getCountryList, GEO_LOCALE_MAP } from '../utils/geoLocale';
import {
  Server, Plus, Trash2, Upload, RefreshCw, CheckCircle,
  XCircle, Loader2, Info, ShieldCheck, MapPin
} from 'lucide-react';

const COUNTRIES = getCountryList();

export const ProxyManager: React.FC = () => {
  const { proxies, addProxy, removeProxy, importProxies, clearProxies, checkProxy, checkAllProxies } = useAppStore();
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importType, setImportType] = useState<Proxy['type']>('http');
  const [importText, setImportText] = useState('');
  const [newProxy, setNewProxy] = useState({ address: '', port: '', login: '', password: '', type: 'http' as Proxy['type'], country: '' });

  const activeCount = proxies.filter(p => p.status === 'active').length;
  const inactiveCount = proxies.filter(p => p.status === 'inactive').length;
  const httpCount = proxies.filter(p => p.type === 'http' || p.type === 'https').length;
  const socksCount = proxies.filter(p => p.type === 'socks4' || p.type === 'socks5').length;

  const handleAdd = () => {
    if (!newProxy.address || !newProxy.port) return;
    addProxy({ ...newProxy, country: newProxy.country || undefined });
    setNewProxy({ address: '', port: '', login: '', password: '', type: 'http', country: '' });
    setShowAddModal(false);
  };

  const handleImport = () => {
    if (!importText.trim()) return;
    importProxies(importText, importType);
    setImportText('');
    setShowImportModal(false);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <CheckCircle className="w-4 h-4 text-emerald-400" />;
      case 'inactive': return <XCircle className="w-4 h-4 text-red-400" />;
      case 'checking': return <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />;
      default: return null;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Server className="w-6 h-6 text-purple-400" />
            Управление прокси
          </h1>
          <p className="text-gray-400 text-sm mt-1">Импорт, проверка и настройка прокси-серверов</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowAddModal(true)} className="flex items-center gap-1.5 bg-purple-600 hover:bg-purple-500 text-white px-4 py-2 rounded-lg text-sm">
            <Plus className="w-4 h-4" /> Добавить
          </button>
          <button onClick={() => setShowImportModal(true)} className="flex items-center gap-1.5 bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg text-sm">
            <Upload className="w-4 h-4" /> Импорт
          </button>
          <button onClick={checkAllProxies} disabled={proxies.length === 0} className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:text-gray-500 text-white px-4 py-2 rounded-lg text-sm">
            <ShieldCheck className="w-4 h-4" /> Проверить все
          </button>
          {proxies.length > 0 && (
            <button onClick={clearProxies} className="flex items-center gap-1.5 bg-red-600/20 hover:bg-red-600/30 text-red-400 px-4 py-2 rounded-lg text-sm">
              <Trash2 className="w-4 h-4" /> Очистить
            </button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-5 gap-3">
        <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-3 text-center">
          <p className="text-xs text-gray-500">Всего</p>
          <p className="text-lg font-bold text-white">{proxies.length}</p>
        </div>
        <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-3 text-center">
          <p className="text-xs text-gray-500">Активных</p>
          <p className="text-lg font-bold text-emerald-400">{activeCount}</p>
        </div>
        <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-3 text-center">
          <p className="text-xs text-gray-500">Неактивных</p>
          <p className="text-lg font-bold text-red-400">{inactiveCount}</p>
        </div>
        <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-3 text-center">
          <p className="text-xs text-gray-500">HTTP(S)</p>
          <p className="text-lg font-bold text-blue-400">{httpCount}</p>
        </div>
        <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-3 text-center">
          <p className="text-xs text-gray-500">SOCKS</p>
          <p className="text-lg font-bold text-purple-400">{socksCount}</p>
        </div>
      </div>

      {/* Table */}
      {proxies.length === 0 ? (
        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-12 text-center">
          <Server className="w-12 h-12 text-gray-700 mx-auto mb-3" />
          <p className="text-gray-400 font-medium">Нет прокси-серверов</p>
          <p className="text-gray-600 text-sm mt-1">Добавьте прокси вручную или импортируйте из файла</p>
        </div>
      ) : (
        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-700/50">
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Адрес</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Порт</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Тип</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Логин</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Статус</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Страна</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium">IP / Latency</th>
                <th className="text-left px-4 py-3 text-gray-400 font-medium">Действия</th>
              </tr>
            </thead>
            <tbody>
              {proxies.map(proxy => (
                <tr key={proxy.id} className="border-b border-gray-700/30 hover:bg-gray-700/20">
                  <td className="px-4 py-3 text-white font-mono text-xs">{proxy.address}</td>
                  <td className="px-4 py-3 text-white font-mono text-xs">{proxy.port}</td>
                  <td className="px-4 py-3">
                    <span className="text-xs bg-gray-700 text-gray-300 px-2 py-0.5 rounded">{proxy.type.toUpperCase()}</span>
                  </td>
                  <td className="px-4 py-3 text-gray-400 text-xs">{proxy.login || '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      {getStatusIcon(proxy.status)}
                      <span className="text-xs text-gray-300">
                        {proxy.status === 'active' ? 'Активен' : proxy.status === 'checking' ? 'Проверка...' : 'Неактивен'}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {proxy.country ? (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-400 font-medium">{proxy.country}</span>
                        <span className="text-gray-600">{GEO_LOCALE_MAP[proxy.country]?.countryName || ''}</span>
                      </span>
                    ) : (
                      <span className="text-gray-600">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {proxy.ip && <span className="text-cyan-400 mr-2">{proxy.ip}</span>}
                    {proxy.latency && <span className="text-gray-500">{proxy.latency}ms</span>}
                    {!proxy.ip && !proxy.latency && <span className="text-gray-600">—</span>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <button onClick={() => checkProxy(proxy.id)} className="p-1.5 hover:bg-gray-700 rounded text-gray-400 hover:text-blue-400"><RefreshCw className="w-3.5 h-3.5" /></button>
                      <button onClick={() => removeProxy(proxy.id)} className="p-1.5 hover:bg-gray-700 rounded text-gray-400 hover:text-red-400"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Info */}
      {proxies.length > 0 && (
        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4 flex gap-3">
          <Info className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-white text-sm font-medium">Как работают прокси</h4>
            <p className="text-gray-400 text-xs mt-1">
              В Desktop режиме каждый профиль использует свой прокси через Puppeteer.
              Браузер запускается с аргументом --proxy-server.
              Для прокси с аутентификацией используется page.authenticate().
            </p>
          </div>
        </div>
      )}

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={() => setShowAddModal(false)}>
          <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 w-full max-w-md space-y-4" onClick={e => e.stopPropagation()}>
            <h3 className="text-white font-semibold text-lg">Добавить прокси</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm text-gray-400 block mb-1">IP адрес</label>
                <input value={newProxy.address} onChange={e => setNewProxy({ ...newProxy, address: e.target.value })} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-purple-500 focus:outline-none font-mono" placeholder="1.2.3.4" />
              </div>
              <div>
                <label className="text-sm text-gray-400 block mb-1">Порт</label>
                <input value={newProxy.port} onChange={e => setNewProxy({ ...newProxy, port: e.target.value })} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-purple-500 focus:outline-none font-mono" placeholder="8080" />
              </div>
            </div>
            <div>
              <label className="text-sm text-gray-400 block mb-1">Тип прокси</label>
              <select value={newProxy.type} onChange={e => setNewProxy({ ...newProxy, type: e.target.value as Proxy['type'] })} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-purple-500 focus:outline-none">
                <option value="http">HTTP</option>
                <option value="https">HTTPS</option>
                <option value="socks4">SOCKS4</option>
                <option value="socks5">SOCKS5</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm text-gray-400 block mb-1">Логин (опционально)</label>
                <input value={newProxy.login} onChange={e => setNewProxy({ ...newProxy, login: e.target.value })} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-purple-500 focus:outline-none" placeholder="username" />
              </div>
              <div>
                <label className="text-sm text-gray-400 block mb-1">Пароль (опционально)</label>
                <input value={newProxy.password} onChange={e => setNewProxy({ ...newProxy, password: e.target.value })} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-purple-500 focus:outline-none" placeholder="password" />
              </div>
            </div>
            <div>
              <label className="text-sm text-gray-400 block mb-1">Страна (для привязки локали к гео)</label>
              <select value={newProxy.country} onChange={e => setNewProxy({ ...newProxy, country: e.target.value })} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-purple-500 focus:outline-none">
                <option value="">Автоопределение при проверке</option>
                {COUNTRIES.map(c => <option key={c.code} value={c.code}>{c.name} ({c.code})</option>)}
              </select>
              <p className="text-xs text-gray-600 mt-1">Если указана — профиль получит язык и таймзону этой страны</p>
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowAddModal(false)} className="px-4 py-2 text-gray-400 hover:text-white text-sm">Отмена</button>
              <button onClick={handleAdd} className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-sm">Добавить</button>
            </div>
          </div>
        </div>
      )}

      {/* Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={() => setShowImportModal(false)}>
          <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 w-full max-w-md space-y-4" onClick={e => e.stopPropagation()}>
            <h3 className="text-white font-semibold text-lg">Импорт прокси</h3>
            <div>
              <label className="text-sm text-gray-400 block mb-1">Тип прокси</label>
              <select value={importType} onChange={e => setImportType(e.target.value as Proxy['type'])} className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-purple-500 focus:outline-none">
                <option value="http">HTTP</option>
                <option value="https">HTTPS</option>
                <option value="socks4">SOCKS4</option>
                <option value="socks5">SOCKS5</option>
              </select>
            </div>
            <div>
              <label className="text-sm text-gray-400 block mb-1">Список прокси</label>
              <textarea value={importText} onChange={e => setImportText(e.target.value)} rows={8}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-purple-500 focus:outline-none font-mono resize-none"
                placeholder={"IP:PORT\nIP:PORT:LOGIN:PASS\n1.2.3.4:8080\n5.6.7.8:1080:user:pass"} />
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowImportModal(false)} className="px-4 py-2 text-gray-400 hover:text-white text-sm">Отмена</button>
              <button onClick={handleImport} className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-sm">Импортировать</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
