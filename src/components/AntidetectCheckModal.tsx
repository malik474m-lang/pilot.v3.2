/**
 * Модалка проверки антидетекта профиля
 * Показывает результаты bot.sannysoft, pixelscan, creepjs + общую оценку
 */

import React, { useEffect, useState } from 'react';
import {
  X, Shield, CheckCircle, XCircle, AlertTriangle, Loader2,
  TrendingUp, TrendingDown, Activity, ExternalLink, RefreshCw
} from 'lucide-react';

interface CheckResult {
  success: boolean;
  error?: string;
  profileId?: string;
  checkedAt?: number;
  sannysoft?: any;
  pixelscan?: any;
  creepjs?: any;
  overall?: {
    score: number;
    rating: 'excellent' | 'good' | 'warning' | 'bad';
    label: string;
    details: Array<{ name: string; score: number; weight: number }>;
  };
}

interface Props {
  profile: any;
  onClose: () => void;
}

export const AntidetectCheckModal: React.FC<Props> = ({ profile, onClose }) => {
  const [running, setRunning] = useState(true);
  const [stage, setStage] = useState<string>('starting');
  const [stageMessage, setStageMessage] = useState<string>('Подготовка...');
  const [result, setResult] = useState<CheckResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    const api = (window as any).electronAPI;

    if (!api || !api.isElectron) {
      setResult({ success: false, error: 'Доступно только в Desktop-версии' });
      setRunning(false);
      return;
    }

    // Подписка на прогресс
    api.onAntidetectProgress((data: any) => {
      if (cancelled) return;
      if (data.profileId !== profile.id) return;
      setStage(data.stage);
      setStageMessage(data.message);
    });

    // Запуск проверки
    (async () => {
      try {
        const res = await api.checkProfileAntidetect(profile);
        if (!cancelled) {
          setResult(res);
          setRunning(false);
        }
      } catch (err: any) {
        if (!cancelled) {
          setResult({ success: false, error: err?.message || String(err) });
          setRunning(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      try { api.removeAntidetectListeners(); } catch (e) {}
    };
  }, [profile.id]);

  const getRatingColor = (rating: string) => {
    switch (rating) {
      case 'excellent': return { bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', text: 'text-emerald-400' };
      case 'good':      return { bg: 'bg-blue-500/10',    border: 'border-blue-500/30',    text: 'text-blue-400' };
      case 'warning':   return { bg: 'bg-yellow-500/10',  border: 'border-yellow-500/30',  text: 'text-yellow-400' };
      default:          return { bg: 'bg-red-500/10',     border: 'border-red-500/30',     text: 'text-red-400' };
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 85) return 'text-emerald-400';
    if (score >= 70) return 'text-blue-400';
    if (score >= 50) return 'text-yellow-400';
    return 'text-red-400';
  };

  const isStageComplete = (s: string) => {
    const stages = ['sannysoft', 'pixelscan', 'creepjs', 'done'];
    const currentIdx = stages.indexOf(stage);
    const checkIdx = stages.indexOf(s);
    return currentIdx > checkIdx || stage === 'done';
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-gray-800 border border-gray-700 rounded-xl p-6 w-full max-w-3xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <Shield className="w-5 h-5 text-purple-400" />
            Антидетект-проверка профиля
          </h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-300">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Информация о профиле */}
        <div className="mb-4 p-3 bg-gray-900/50 border border-gray-700 rounded-lg">
          <div className="text-xs text-gray-500 mb-1">User-Agent профиля:</div>
          <div className="text-xs font-mono text-gray-300 break-all">{profile.userAgent}</div>
        </div>

        {/* Прогресс или результат */}
        {running && (
          <div className="space-y-4">
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
              <div className="flex items-center gap-3 mb-3">
                <Loader2 className="w-5 h-5 text-blue-400 animate-spin" />
                <div>
                  <div className="text-white font-medium">{stageMessage}</div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    Проверка занимает 30-60 секунд. Не закрывайте окно браузера.
                  </div>
                </div>
              </div>

              {/* Чек-лист стадий */}
              <div className="space-y-2 mt-4">
                <StageRow name="bot.sannysoft.com" active={stage === 'sannysoft'} done={isStageComplete('sannysoft')} />
                <StageRow name="pixelscan.net" active={stage === 'pixelscan'} done={isStageComplete('pixelscan')} />
                <StageRow name="creepjs" active={stage === 'creepjs'} done={isStageComplete('creepjs')} />
              </div>
            </div>
          </div>
        )}

        {!running && result && !result.success && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 flex items-start gap-3">
            <XCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div>
              <div className="text-red-200 font-medium">Не удалось выполнить проверку</div>
              <div className="text-xs text-red-200/70 mt-1">{result.error}</div>
              {result.error?.includes('не запущен') && (
                <div className="text-xs text-yellow-300 mt-2">
                  💡 Сначала запустите воркер или ручной нагул — для проверки нужен открытый Puppeteer.
                </div>
              )}
            </div>
          </div>
        )}

        {!running && result && result.success && result.overall && (
          <div className="space-y-4">
            {/* Общая оценка */}
            <div className={`rounded-lg p-5 border ${getRatingColor(result.overall.rating).bg} ${getRatingColor(result.overall.rating).border}`}>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-gray-400 uppercase tracking-wider mb-1">Антидетект-устойчивость</div>
                  <div className={`text-2xl font-bold ${getRatingColor(result.overall.rating).text}`}>
                    {result.overall.label}
                  </div>
                </div>
                <div className="text-right">
                  <div className={`text-5xl font-bold ${getRatingColor(result.overall.rating).text}`}>
                    {result.overall.score}
                  </div>
                  <div className="text-xs text-gray-400 mt-1">из 100</div>
                </div>
              </div>

              {/* Детализация */}
              {result.overall.details.length > 0 && (
                <div className="mt-4 pt-4 border-t border-gray-700/50 grid grid-cols-3 gap-3">
                  {result.overall.details.map((d) => (
                    <div key={d.name} className="text-center">
                      <div className="text-xs text-gray-400">{d.name}</div>
                      <div className={`text-lg font-bold mt-1 ${getScoreColor(d.score)}`}>
                        {d.score}%
                      </div>
                      <div className="text-[10px] text-gray-500">вес {d.weight}%</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Sannysoft */}
            {result.sannysoft && (
              <DetectorBlock
                title="bot.sannysoft.com"
                description="Классические детекты: webdriver, plugins, Chrome runtime, WebGL vendor"
                url="https://bot.sannysoft.com/"
                data={result.sannysoft}
                renderContent={(d) => (
                  <>
                    <div className="flex items-center gap-4 text-sm mb-3">
                      <span className="text-emerald-400">
                        <CheckCircle className="w-4 h-4 inline mr-1" />
                        {d.passed} прошло
                      </span>
                      <span className="text-red-400">
                        <XCircle className="w-4 h-4 inline mr-1" />
                        {d.failed} провалено
                      </span>
                      <span className="text-gray-400">
                        Всего: {d.total}
                      </span>
                    </div>
                    {d.tests && d.tests.length > 0 && (
                      <div className="max-h-48 overflow-y-auto bg-gray-900/50 rounded border border-gray-700">
                        <table className="w-full text-xs">
                          <tbody>
                            {d.tests.map((t: any, i: number) => (
                              <tr key={i} className="border-b border-gray-700/30">
                                <td className="px-3 py-1.5 text-gray-300">{t.name}</td>
                                <td className="px-3 py-1.5">
                                  {t.status === 'passed' && <CheckCircle className="w-3.5 h-3.5 text-emerald-400 inline" />}
                                  {t.status === 'failed' && <XCircle className="w-3.5 h-3.5 text-red-400 inline" />}
                                  {t.status === 'unknown' && <AlertTriangle className="w-3.5 h-3.5 text-gray-500 inline" />}
                                </td>
                                <td className="px-3 py-1.5 text-gray-400 font-mono text-[10px]">{t.value}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </>
                )}
              />
            )}

            {/* Pixelscan */}
            {result.pixelscan && (
              <DetectorBlock
                title="pixelscan.net"
                description="Согласованность fingerprint, проверка несоответствий UA/Platform/Timezone"
                url="https://pixelscan.net/"
                data={result.pixelscan}
                renderContent={(d) => (
                  <>
                    <div className="flex items-center gap-3 mb-3 text-sm">
                      {d.consistent ? (
                        <span className="text-emerald-400 flex items-center gap-1">
                          <CheckCircle className="w-4 h-4" /> Fingerprint согласован
                        </span>
                      ) : d.isBotDetected ? (
                        <span className="text-red-400 flex items-center gap-1">
                          <XCircle className="w-4 h-4" /> Обнаружены признаки бота
                        </span>
                      ) : (
                        <span className="text-yellow-400 flex items-center gap-1">
                          <AlertTriangle className="w-4 h-4" /> Результат неопределён
                        </span>
                      )}
                    </div>
                    {d.metrics && d.metrics.length > 0 && (
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        {d.metrics.map((m: any, i: number) => (
                          <div key={i} className="bg-gray-900/50 rounded p-2 border border-gray-700">
                            <div className="text-gray-500 text-[10px]">{m.label}</div>
                            <div className="text-gray-300 mt-0.5 truncate" title={m.value}>{m.value}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              />
            )}

            {/* CreepJS */}
            {result.creepjs && (
              <DetectorBlock
                title="creepjs"
                description="Trust Score, обнаружение lies (несоответствий), уникальность fingerprint"
                url="https://abrahamjuliot.github.io/creepjs/"
                data={result.creepjs}
                renderContent={(d) => (
                  <>
                    <div className="grid grid-cols-3 gap-3 mb-3">
                      <MetricCard
                        label="Trust Score"
                        value={d.trustScore !== null ? `${d.trustScore}%` : '—'}
                        color={d.trustScore !== null ? getScoreColor(d.trustScore) : 'text-gray-400'}
                      />
                      <MetricCard
                        label="Lies (ложь)"
                        value={d.liesCount !== null ? String(d.liesCount) : '—'}
                        color={d.liesCount === 0 ? 'text-emerald-400' : d.liesCount && d.liesCount > 5 ? 'text-red-400' : 'text-yellow-400'}
                      />
                      <MetricCard
                        label="Bot detected"
                        value={d.isBot ? 'Да ⚠️' : 'Нет ✓'}
                        color={d.isBot ? 'text-red-400' : 'text-emerald-400'}
                      />
                    </div>
                    {d.fpHash && (
                      <div className="text-xs text-gray-500 mb-2">
                        Fingerprint hash: <span className="font-mono text-gray-400">{d.fpHash}</span>
                      </div>
                    )}
                    {d.checks && d.checks.length > 0 && (
                      <div className="max-h-40 overflow-y-auto bg-gray-900/50 rounded border border-gray-700 p-2 space-y-1">
                        {d.checks.map((c: any, i: number) => (
                          <div key={i} className="text-xs flex justify-between gap-2">
                            <span className="text-gray-400">{c.label}:</span>
                            <span className="text-gray-300 font-mono text-right">{c.value}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              />
            )}

            {/* Подсказки */}
            {result.overall && result.overall.rating !== 'excellent' && (
              <div className="bg-yellow-500/5 border border-yellow-500/20 rounded-lg p-3 text-xs text-yellow-200">
                <div className="font-medium mb-2 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  Рекомендации по улучшению:
                </div>
                <ul className="space-y-1 ml-5 list-disc text-yellow-200/80">
                  {result.creepjs?.liesCount && result.creepjs.liesCount > 3 && (
                    <li>Обнаружено много lies — проверьте согласованность Canvas/WebGL/Audio спуфинга</li>
                  )}
                  {result.creepjs?.isBot && (
                    <li>CreepJS определил профиль как бота — нужно усилить fingerprint-подмену</li>
                  )}
                  {result.pixelscan?.isBotDetected && (
                    <li>Pixelscan нашёл несоответствия — проверьте UA vs Platform vs Timezone</li>
                  )}
                  {result.sannysoft && result.sannysoft.failed > 5 && (
                    <li>Много провалов на Sannysoft — webdriver/plugins/runtime требуют доработки</li>
                  )}
                  <li>Попробуйте перегенерировать профиль — FingerprintSwitcher выдаст новые параметры</li>
                </ul>
              </div>
            )}

            {/* Действия */}
            <div className="flex gap-2 pt-3 border-t border-gray-700">
              <button
                onClick={() => window.location.reload()}
                className="flex-1 bg-purple-600 hover:bg-purple-500 text-white py-2.5 rounded-lg font-medium text-sm flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                Закрыть
              </button>
              <button
                onClick={onClose}
                className="px-4 bg-gray-700 hover:bg-gray-600 text-gray-300 py-2.5 rounded-lg font-medium text-sm"
              >
                Готово
              </button>
            </div>

            <div className="text-xs text-gray-500 text-center">
              Проверено: {result.checkedAt ? new Date(result.checkedAt).toLocaleString('ru-RU') : '—'}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================
// Helpers
// ============================================================
const StageRow: React.FC<{ name: string; active: boolean; done: boolean }> = ({ name, active, done }) => (
  <div className="flex items-center gap-2 text-sm">
    {done ? (
      <CheckCircle className="w-4 h-4 text-emerald-400" />
    ) : active ? (
      <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />
    ) : (
      <div className="w-4 h-4 rounded-full border-2 border-gray-600" />
    )}
    <span className={done ? 'text-emerald-300' : active ? 'text-white' : 'text-gray-500'}>{name}</span>
  </div>
);

const MetricCard: React.FC<{ label: string; value: string; color: string }> = ({ label, value, color }) => (
  <div className="bg-gray-900/50 rounded p-2 border border-gray-700 text-center">
    <div className="text-[10px] text-gray-500 uppercase">{label}</div>
    <div className={`text-lg font-bold mt-0.5 ${color}`}>{value}</div>
  </div>
);

interface DetectorBlockProps {
  title: string;
  description: string;
  url: string;
  data: any;
  renderContent: (data: any) => React.ReactNode;
}

const DetectorBlock: React.FC<DetectorBlockProps> = ({ title, description, url, data, renderContent }) => (
  <div className="bg-gray-900/30 border border-gray-700 rounded-lg p-4">
    <div className="flex items-center justify-between mb-2">
      <div>
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-purple-400" />
          <span className="text-white font-medium">{title}</span>
          {typeof data.score === 'number' && (
            <span className={`text-xs font-bold px-2 py-0.5 rounded ${
              data.score >= 85 ? 'bg-emerald-500/20 text-emerald-400' :
              data.score >= 70 ? 'bg-blue-500/20 text-blue-400' :
              data.score >= 50 ? 'bg-yellow-500/20 text-yellow-400' :
              'bg-red-500/20 text-red-400'
            }`}>
              {data.score}%
            </span>
          )}
        </div>
        <div className="text-xs text-gray-500 mt-0.5">{description}</div>
      </div>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-xs text-gray-500 hover:text-gray-300 flex items-center gap-1"
      >
        <ExternalLink className="w-3 h-3" />
      </a>
    </div>

    {data.error ? (
      <div className="text-xs text-red-400 flex items-center gap-1 mt-2">
        <XCircle className="w-3.5 h-3.5" />
        {data.error}
      </div>
    ) : (
      <div className="mt-3">{renderContent(data)}</div>
    )}
  </div>
);
