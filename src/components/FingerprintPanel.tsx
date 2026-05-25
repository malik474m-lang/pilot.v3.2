/**
 * FingerprintPanel — БЕЗ prompt()
 * Работает и в браузере, и в packaged Electron
 */
import React, { useState } from 'react';
import { Shield, Plus, Trash2, RefreshCw, Download, Save, Check, Copy, X } from 'lucide-react';
import { useFingerprintStore } from '../store/fingerprintStore';
export const FingerprintPanel: React.FC = () => {
  const { profiles, activeProfileId, addProfile, removeProfile, setActiveProfile, regenerateProfile, exportProfiles, importProfiles } = useFingerprintStore();
  const activeProfile = profiles.find(p => p.id === activeProfileId);
  const [copied, setCopied] = useState<string | null>(null);
  const [newProfileName, setNewProfileName] = useState('');
  const [showImportError, setShowImportError] = useState(false);
  // ✅ Вместо prompt() — используем input
  const handleAddProfile = () => {
    // Если имя пустое — генерируем автоматически
    const name = newProfileName.trim() || `Profile ${profiles.length + 1}`;
    addProfile(name);
    setNewProfileName(''); // Очищаем поле
  };
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleAddProfile();
    }
  };
  const handleExport = () => {
    const data = exportProfiles();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fingerprint-profiles.json';
    a.click();
    URL.revokeObjectURL(url);
  };
  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (ev) => {
          try {
            importProfiles(ev.target?.result as string);
          } catch {
            setShowImportError(true);
            setTimeout(() => setShowImportError(false), 3000);
          }
        };
        reader.readAsText(file);
      }
    };
    input.click();
  };
  const copyToClipboard = (text: string, key: string) => {
    try {
      navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(null), 1500);
    } catch (e) {
      console.error('Clipboard error:', e);
    }
  };
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Shield className="w-6 h-6 text-emerald-400" />
            FingerprintSwitcher
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Управление уникальными отпечатками браузера
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={handleImport} className="px-3 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-gray-300 text-sm flex items-center gap-2">
            <Download className="w-4 h-4" /> Импорт
          </button>
          <button onClick={handleExport} className="px-3 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-gray-300 text-sm flex items-center gap-2">
            <Save className="w-4 h-4" /> Экспорт
          </button>
        </div>
      </div>
      {showImportError && (
        <div className="bg-rose-500/10 border border-rose-500/30 rounded-lg p-3 text-sm text-rose-300 flex items-center gap-2">
          <X className="w-4 h-4" /> Ошибка импорта файла
        </div>
      )}
      {/* ✅ НОВАЯ ФОРМА: Input вместо prompt() */}
      <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-4">
        <label className="block text-xs text-gray-400 mb-2 uppercase tracking-wider">
          Новый профиль
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={newProfileName}
            onChange={(e) => setNewProfileName(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder={`Profile ${profiles.length + 1} (или введите имя)`}
            className="flex-1 bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500"
          />
          <button
            onClick={handleAddProfile}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-white text-sm font-semibold flex items-center gap-2 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" /> Создать
          </button>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          💡 Оставьте поле пустым для автоимени
        </p>
      </div>
      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard label="Всего профилей" value={profiles.length} color="cyan" />
        <StatCard label="Активный" value={activeProfile?.name || '—'} color="emerald" />
        <StatCard label="Платформ" value={new Set(profiles.map(p => p.platform)).size} color="purple" />
        <StatCard label="Разрешений" value={new Set(profiles.map(p => `${p.screen.width}x${p.screen.height}`)).size} color="amber" />
      </div>
      <div className="grid grid-cols-[320px_1fr] gap-6">
        {/* Список профилей */}
        <div>
          <h2 className="text-sm font-semibold text-gray-300 uppercase tracking-wider mb-3">
            Профили ({profiles.length})
          </h2>
          {profiles.length === 0 ? (
            <div className="bg-gray-800/50 border border-dashed border-gray-700 rounded-lg p-8 text-center">
              <Shield className="w-12 h-12 text-gray-600 mx-auto mb-3" />
              <p className="text-sm text-gray-400 mb-1">Профилей пока нет</p>
              <p className="text-xs text-gray-600">Введите имя выше и нажмите "Создать"</p>
            </div>
          ) : (
            <div className="space-y-1.5 max-h-[600px] overflow-y-auto">
              {profiles.map(profile => (
                <div
                  key={profile.id}
                  onClick={() => setActiveProfile(profile.id)}
                  className={`group relative p-3 rounded-lg cursor-pointer transition-all ${
                    profile.id === activeProfileId
                      ? 'bg-emerald-500/10 border border-emerald-500/30'
                      : 'bg-gray-800/50 border border-gray-700/50 hover:border-gray-600'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="min-w-0 flex-1">
                      <p className={`font-medium text-sm truncate ${profile.id === activeProfileId ? 'text-emerald-300' : 'text-white'}`}>
                        {profile.name}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5 truncate">
                        {profile.platform} · {profile.screen.width}×{profile.screen.height}
                      </p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeProfile(profile.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 text-gray-500 hover:text-rose-400 transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        {/* Детали */}
        <div>
          {!activeProfile ? (
            <div className="bg-gray-800/30 border border-dashed border-gray-700 rounded-lg p-12 text-center">
              <Shield className="w-16 h-16 text-gray-700 mx-auto mb-3" />
              <p className="text-gray-500">
                {profiles.length === 0 ? 'Создайте первый профиль' : 'Выберите профиль слева'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-white">{activeProfile.name}</h2>
                  <p className="text-xs text-gray-500 font-mono">{activeProfile.id}</p>
                </div>
                <button
                  onClick={() => regenerateProfile(activeProfile.id)}
                  className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-white text-sm flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" /> Перегенерировать
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <FieldRow label="🌐 User-Agent" value={activeProfile.userAgent} mono copied={copied === 'ua'} onCopy={() => copyToClipboard(activeProfile.userAgent, 'ua')} />
                <FieldRow label="💻 Platform" value={activeProfile.platform} copied={copied === 'p'} onCopy={() => copyToClipboard(activeProfile.platform, 'p')} />
                <FieldRow label="🌍 Languages" value={activeProfile.languages.join(', ')} copied={copied === 'l'} onCopy={() => copyToClipboard(activeProfile.languages.join(','), 'l')} />
                <FieldRow label="🕐 Timezone" value={activeProfile.timezone} copied={copied === 't'} onCopy={() => copyToClipboard(activeProfile.timezone, 't')} />
                <FieldRow label="🖥️ Screen" value={`${activeProfile.screen.width}×${activeProfile.screen.height}`} copied={copied === 's'} onCopy={() => copyToClipboard(`${activeProfile.screen.width}x${activeProfile.screen.height}`, 's')} />
                <FieldRow label="⚙️ CPU Cores" value={String(activeProfile.hardware.cpuCores)} copied={copied === 'cpu'} onCopy={() => copyToClipboard(String(activeProfile.hardware.cpuCores), 'cpu')} />
                <FieldRow label="🧠 Memory" value={`${activeProfile.hardware.deviceMemory} GB`} copied={copied === 'mem'} onCopy={() => copyToClipboard(String(activeProfile.hardware.deviceMemory), 'mem')} />
                <FieldRow label="🎨 Canvas" value={activeProfile.canvas.hash} mono copied={copied === 'c'} onCopy={() => copyToClipboard(activeProfile.canvas.hash, 'c')} />
              </div>
              <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
                <p className="text-xs font-bold text-purple-400 mb-2">🎨 WebGL</p>
                <p className="text-xs text-gray-500">Vendor:</p>
                <p className="text-xs text-gray-300 font-mono mb-2">{activeProfile.webgl.vendor}</p>
                <p className="text-xs text-gray-500">Renderer:</p>
                <p className="text-xs text-gray-300 font-mono">{activeProfile.webgl.renderer}</p>
              </div>
              <button
                onClick={() => copyToClipboard(JSON.stringify(activeProfile, null, 2), 'all')}
                className="w-full px-4 py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 rounded-lg text-white text-sm flex items-center justify-center gap-2"
              >
                {copied === 'all' ? <><Check className="w-4 h-4" /> Скопировано!</> : <><Copy className="w-4 h-4" /> Скопировать профиль JSON</>}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
const StatCard = ({ label, value, color }: { label: string; value: any; color: string }) => {
  const colors: Record<string, string> = { cyan: 'text-cyan-400', emerald: 'text-emerald-400', purple: 'text-purple-400', amber: 'text-amber-400' };
  return (
    <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-4">
      <p className="text-xs text-gray-500 uppercase tracking-wider">{label}</p>
      <p className={`text-xl font-bold mt-1 truncate ${colors[color]}`}>{value}</p>
    </div>
  );
};
const FieldRow = ({ label, value, mono, copied, onCopy }: { label: string; value: string; mono?: boolean; copied: boolean; onCopy: () => void }) => (
  <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-3">
    <div className="flex items-center justify-between mb-1">
      <p className="text-xs text-gray-500 uppercase tracking-wider">{label}</p>
      <button onClick={onCopy} className="p-1 text-gray-500 hover:text-emerald-400">
        {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
      </button>
    </div>
    <p className={`text-xs text-gray-200 break-all ${mono ? 'font-mono' : ''}`}>{value}</p>
  </div>
);
