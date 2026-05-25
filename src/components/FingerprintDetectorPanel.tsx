import React, { useEffect, useState } from 'react';
import {
  Shield, Radar, RefreshCw, AlertTriangle, CheckCircle2, XCircle,
  Monitor, Cpu, Globe, Eye, Music, Wifi, Type, Plug, Battery,
  Smartphone, Bot, Scan, History, Trash2, Target,
} from 'lucide-react';
import { useDetectorStore } from '../store/fingerprintDetectorStore';
import { useFingerprintStore } from '../store/fingerprintStore';

/**
 * Панель FingerprintDetector
 * Показывает реальный fingerprint браузера и сравнивает с ожидаемым профилем
 */
export const FingerprintDetectorPanel: React.FC = () => {
  const { currentFingerprint, history, isScanning, lastError, scan, compareWithProfile, clearHistory } = useDetectorStore();
  const { profiles, activeProfileId } = useFingerprintStore();
  const [comparison, setComparison] = useState<any>(null);
  const [selectedProfileId, setSelectedProfileId] = useState<string>(activeProfileId || '');

  useEffect(() => {
    if (!currentFingerprint) scan();
  }, []);

  const handleCompare = async () => {
    const profile = profiles.find(p => p.id === selectedProfileId);
    if (!profile) return;
    const result = await compareWithProfile(profile);
    setComparison(result);
  };

  const ScoreBadge = ({ score }: { score: number }) => {
    const color = score >= 80 ? 'emerald' : score >= 50 ? 'amber' : 'rose';
    const colors = {
      emerald: 'from-emerald-500 to-green-600',
      amber: 'from-amber-500 to-orange-600',
      rose: 'from-rose-500 to-red-600',
    };
    return (
      <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r ${colors[color as keyof typeof colors]} text-white font-bold shadow-lg`}>
        <Target className="w-5 h-5" />
        <span className="text-2xl">{score}%</span>
        <span className="text-xs opacity-90">совпадение</span>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Radar className="w-6 h-6 text-cyan-400" />
            FingerprintDetector
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Определение реального fingerprint браузера и проверка утечек
          </p>
        </div>
        <button
          onClick={() => scan()}
          disabled={isScanning}
          className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 rounded-lg text-white text-sm flex items-center gap-2"
        >
          <Scan className={`w-4 h-4 ${isScanning ? 'animate-spin' : ''}`} />
          {isScanning ? 'Сканирование...' : 'Сканировать'}
        </button>
      </div>

      {lastError && (
        <div className="bg-rose-500/10 border border-rose-500/30 rounded-lg p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-rose-300">Ошибка сканирования</p>
            <p className="text-xs text-rose-400/80 mt-1">{lastError}</p>
          </div>
        </div>
      )}

      {currentFingerprint && (
        <>
          {/* Сравнение с профилем */}
          <div className="bg-gradient-to-br from-indigo-900/40 to-purple-900/40 border border-indigo-500/30 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Shield className="w-5 h-5 text-indigo-400" />
              <h2 className="text-base font-bold text-white">Сравнение с профилем</h2>
            </div>
            
            <div className="flex items-center gap-3 mb-4">
              <select
                value={selectedProfileId}
                onChange={(e) => setSelectedProfileId(e.target.value)}
                className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white"
              >
                <option value="">— Выберите профиль —</option>
                {profiles.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              <button
                onClick={handleCompare}
                disabled={!selectedProfileId}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 rounded-lg text-white text-sm"
              >
                Сравнить
              </button>
            </div>

            {comparison && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <ScoreBadge score={comparison.score} />
                  <div className="text-right">
                    <p className="text-xs text-gray-400">Утечек обнаружено</p>
                    <p className={`text-lg font-bold ${comparison.leaks.length === 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {comparison.leaks.length}
                    </p>
                  </div>
                </div>

                {comparison.leaks.length > 0 && (
                  <div className="bg-rose-500/10 border border-rose-500/20 rounded-lg p-3">
                    <p className="text-xs font-semibold text-rose-300 mb-2 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Обнаружены утечки:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {comparison.leaks.map((leak: string) => (
                        <span key={leak} className="px-2 py-0.5 bg-rose-500/20 border border-rose-500/30 rounded text-xs text-rose-300">
                          {leak}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {comparison.leaks.length === 0 && comparison.score === 100 && (
                  <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-3 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <p className="text-sm text-emerald-300">Идеальное совпадение! Fingerprint полностью подменён.</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Результаты сканирования */}
          <div className="grid grid-cols-2 gap-3">
            <SectionCard icon={<Monitor className="w-4 h-4" />} title="Браузер" color="cyan">
              <InfoRow label="User-Agent" value={currentFingerprint.userAgent} mono />
              <InfoRow label="Platform" value={currentFingerprint.platform} />
              <InfoRow label="Languages" value={currentFingerprint.languages.join(', ')} />
              <InfoRow label="Timezone" value={`${currentFingerprint.timezone} (UTC${currentFingerprint.timezoneOffset > 0 ? '-' : '+'}${Math.abs(currentFingerprint.timezoneOffset / 60)})`} />
            </SectionCard>

            <SectionCard icon={<Cpu className="w-4 h-4" />} title="Hardware" color="purple">
              <InfoRow label="CPU Cores" value={String(currentFingerprint.hardwareConcurrency)} />
              <InfoRow label="Device Memory" value={currentFingerprint.deviceMemory ? `${currentFingerprint.deviceMemory} GB` : 'N/A'} />
              <InfoRow label="Screen" value={`${currentFingerprint.screen.width}×${currentFingerprint.screen.height}`} />
              <InfoRow label="Available" value={`${currentFingerprint.screen.availWidth}×${currentFingerprint.screen.availHeight}`} />
              <InfoRow label="Color Depth" value={`${currentFingerprint.screen.colorDepth} bit`} />
            </SectionCard>

            <SectionCard icon={<Globe className="w-4 h-4" />} title="WebGL" color="violet">
              <InfoRow label="Vendor" value={currentFingerprint.webgl.vendor || 'N/A'} />
              <InfoRow label="Renderer" value={currentFingerprint.webgl.renderer || 'N/A'} />
              <InfoRow label="Unmasked Vendor" value={currentFingerprint.webgl.unmaskedVendor || 'N/A'} mono />
              <InfoRow label="Unmasked Renderer" value={currentFingerprint.webgl.unmaskedRenderer || 'N/A'} mono />
              <InfoRow label="Extensions" value={String(currentFingerprint.webgl.supportExtensions)} />
            </SectionCard>

            <SectionCard icon={<Eye className="w-4 h-4" />} title="Canvas" color="amber">
              <InfoRow label="Supported" value={currentFingerprint.canvas.supported ? '✅ Да' : '❌ Нет'} />
              <InfoRow label="Hash (toDataURL)" value={currentFingerprint.canvas.hash} mono />
              <InfoRow label="Hash (ImageData)" value={currentFingerprint.canvas.imageDataHash} mono />
            </SectionCard>

            <SectionCard icon={<Music className="w-4 h-4" />} title="Audio" color="pink">
              <InfoRow label="Supported" value={currentFingerprint.audio.supported ? '✅ Да' : '❌ Нет'} />
              <InfoRow label="Hash" value={currentFingerprint.audio.hash} mono />
              <InfoRow label="Sample Rate" value={currentFingerprint.audio.sampleRate ? `${currentFingerprint.audio.sampleRate} Hz` : 'N/A'} />
              <InfoRow label="Channels" value={String(currentFingerprint.audio.channelCount)} />
            </SectionCard>

            <SectionCard icon={<Wifi className="w-4 h-4" />} title="WebRTC" color={currentFingerprint.webrtc.leakedIPs.length > 0 ? 'rose' : 'emerald'}>
              <InfoRow label="Supported" value={currentFingerprint.webrtc.supported ? 'Да' : 'Нет (заблокирован)'} />
              {currentFingerprint.webrtc.leakedIPs.length > 0 ? (
                <>
                  <div className="flex items-center gap-2 text-xs text-rose-400 mb-1">
                    <AlertTriangle className="w-3 h-3" />
                    <span className="font-semibold">УТЕЧКА IP!</span>
                  </div>
                  {currentFingerprint.webrtc.leakedIPs.map((ip, i) => (
                    <InfoRow key={i} label={`IP #${i + 1}`} value={ip} mono highlight="rose" />
                  ))}
                </>
              ) : (
                <div className="flex items-center gap-2 text-xs text-emerald-400">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>IP не утекает</span>
                </div>
              )}
            </SectionCard>

            <SectionCard icon={<Type className="w-4 h-4" />} title="Fonts" color="blue">
              <InfoRow label="Обнаружено" value={`${currentFingerprint.fonts.count} шрифтов`} />
              <div className="mt-2 flex flex-wrap gap-1 max-h-20 overflow-y-auto">
                {currentFingerprint.fonts.detected.slice(0, 15).map((font, i) => (
                  <span key={i} className="px-1.5 py-0.5 bg-gray-800 border border-gray-700 rounded text-[10px] text-gray-400">
                    {font}
                  </span>
                ))}
                {currentFingerprint.fonts.count > 15 && (
                  <span className="px-1.5 py-0.5 text-[10px] text-gray-500">+{currentFingerprint.fonts.count - 15}</span>
                )}
              </div>
            </SectionCard>

            <SectionCard icon={<Plug className="w-4 h-4" />} title="Plugins" color="orange">
              <InfoRow label="Количество" value={String(currentFingerprint.plugins.length)} />
              <div className="mt-2 space-y-1">
                {currentFingerprint.plugins.slice(0, 5).map((plugin, i) => (
                  <InfoRow key={i} label={plugin.name} value={plugin.filename} mono />
                ))}
              </div>
            </SectionCard>

            <SectionCard icon={<Battery className="w-4 h-4" />} title="Battery & Touch" color="green">
              <InfoRow label="Battery API" value={currentFingerprint.battery.supported ? 'Доступен' : 'Недоступен'} />
              {currentFingerprint.battery.supported && (
                <>
                  <InfoRow label="Charging" value={currentFingerprint.battery.charging ? '⚡ Да' : '🔋 Нет'} />
                  <InfoRow label="Level" value={currentFingerprint.battery.level !== null ? `${Math.round(currentFingerprint.battery.level * 100)}%` : 'N/A'} />
                </>
              )}
              <InfoRow label="Max Touch Points" value={String(currentFingerprint.touch.maxTouchPoints)} />
              <InfoRow label="Touch Support" value={currentFingerprint.touch.supported ? 'Да' : 'Нет'} />
            </SectionCard>

            <SectionCard icon={<Bot className="w-4 h-4" />} title="Automation Detection" color={currentFingerprint.automation.webdriver ? 'rose' : 'emerald'}>
              {currentFingerprint.automation.webdriver ? (
                <div className="flex items-center gap-2 text-xs text-rose-400 mb-2">
                  <XCircle className="w-3.5 h-3.5" />
                  <span className="font-semibold">Обнаружена автоматизация!</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-xs text-emerald-400 mb-2">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Автоматизация не обнаружена</span>
                </div>
              )}
              <InfoRow label="navigator.webdriver" value={currentFingerprint.automation.navigator_webdriver ? 'true' : 'false'} highlight={currentFingerprint.automation.navigator_webdriver ? 'rose' : 'emerald'} />
              <InfoRow label="Chrome Runtime" value={currentFingerprint.automation.chrome_runtime ? 'Присутствует' : 'Отсутствует'} />
            </SectionCard>
          </div>

          {/* История */}
          {history.length > 0 && (
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <History className="w-4 h-4" /> История сканирований
                </h3>
                <button onClick={clearHistory} className="text-xs text-gray-500 hover:text-rose-400 flex items-center gap-1">
                  <Trash2 className="w-3 h-3" /> Очистить
                </button>
              </div>
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {history.map((item, i) => (
                  <div key={i} className="flex items-center justify-between p-2 bg-gray-900/50 rounded text-xs">
                    <span className="text-gray-400">{new Date(item.timestamp).toLocaleString('ru-RU')}</span>
                    {item.comparison && (
                      <span className={`font-bold ${item.comparison.score >= 80 ? 'text-emerald-400' : item.comparison.score >= 50 ? 'text-amber-400' : 'text-rose-400'}`}>
                        {item.comparison.score}%
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

const SectionCard = ({ icon, title, color, children }: { icon: React.ReactNode; title: string; color: string; children: React.ReactNode }) => {
  const colors: Record<string, string> = {
    cyan: 'text-cyan-400 border-cyan-500/20',
    purple: 'text-purple-400 border-purple-500/20',
    violet: 'text-violet-400 border-violet-500/20',
    amber: 'text-amber-400 border-amber-500/20',
    pink: 'text-pink-400 border-pink-500/20',
    rose: 'text-rose-400 border-rose-500/20',
    emerald: 'text-emerald-400 border-emerald-500/20',
    blue: 'text-blue-400 border-blue-500/20',
    orange: 'text-orange-400 border-orange-500/20',
    green: 'text-green-400 border-green-500/20',
  };
  return (
    <div className={`bg-gray-800/50 border rounded-xl p-4 ${colors[color]}`}>
      <div className="flex items-center gap-2 mb-3">
        <div className={colors[color].split(' ')[0]}>{icon}</div>
        <h3 className="text-xs font-bold text-white uppercase tracking-wider">{title}</h3>
      </div>
      <div className="space-y-1.5">{children}</div>
    </div>
  );
};

const InfoRow = ({ label, value, mono, highlight }: { label: string; value: string; mono?: boolean; highlight?: string }) => {
  const colors: Record<string, string> = {
    rose: 'text-rose-300',
    emerald: 'text-emerald-300',
  };
  return (
    <div className="flex items-start justify-between gap-2">
      <span className="text-[10px] text-gray-500 flex-shrink-0">{label}</span>
      <span className={`text-[11px] text-right break-all ${mono ? 'font-mono' : ''} ${highlight ? colors[highlight] : 'text-gray-300'}`}>
        {value}
      </span>
    </div>
  );
};
