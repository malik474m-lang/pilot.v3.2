/**
 * TrafficBot Pro v2.0 — API Settings Panel
 * 
 * ИСПРАВЛЕНО: Корректная работа проверки баланса в Desktop версии
 * 
 * ЗАМЕНИТЬ: src/components/ApiSettings.tsx
 */

import React, { useState } from 'react';
import { useAppStore } from '../store/appStore';
import {
  Key, AlertTriangle, XCircle, Loader2, CheckCircle, ExternalLink
} from 'lucide-react';

const getElectronAPI = (): any => {
  if (typeof window !== 'undefined' && (window as any).electronAPI?.isElectron) {
    return (window as any).electronAPI;
  }
  return null;
};

export const ApiSettingsPanel: React.FC = () => {
  const { apiSettings, updateApiSettings, addLog } = useAppStore();

  const [balanceLoading, setBalanceLoading] = useState(false);
  const [balanceError, setBalanceError] = useState<string | null>(null);
  const [rucaptchaBalance, setRucaptchaBalance] = useState<number | null>(null);

  const [topvisorBalance, setTopvisorBalance] = useState<number | null>(null);
  const [topvisorBalanceLoading, setTopvisorBalanceLoading] = useState(false);
  const [topvisorBalanceError, setTopvisorBalanceError] = useState<string | null>(null);

  const [wimbConnecting, setWimbConnecting] = useState(false);
  const [wimbStatus, setWimbStatus] = useState<'success' | 'error' | null>(null);

  const api = getElectronAPI();
  const isElectron = !!api;

  const checkRucaptchaBalance = async () => {
    if (!apiSettings.rucaptchaApiKey) {
      addLog({ level: 'error', message: 'Введите API ключ RuCaptcha' });
      return;
    }
    
    setBalanceLoading(true);
    setBalanceError(null);
    
    try {
      if (isElectron) {
        const result = await api.getRuCaptchaBalance(apiSettings.rucaptchaApiKey);
        if (result.success && result.balance !== undefined) {
          setRucaptchaBalance(result.balance);
          addLog({ level: 'success', message: `✅ RuCaptcha баланс: ${result.balance} ₽` });
        } else {
          setBalanceError(result.error || 'Ошибка');
          addLog({ level: 'error', message: `❌ RuCaptcha: ${result.error}` });
        }
      } else {
        setBalanceError('Доступно только в Desktop версии');
      }
    } catch (error) {
      setBalanceError(error instanceof Error ? error.message : 'Ошибка');
    } finally {
      setBalanceLoading(false);
    }
  };

  const checkTopvisorBalance = async () => {
    if (!apiSettings.topvisorUserId || !apiSettings.topvisorApiKey) {
      addLog({ level: 'error', message: 'Введите User ID и API ключ Topvisor' });
      return;
    }
    
    setTopvisorBalanceLoading(true);
    setTopvisorBalanceError(null);
    
    try {
      if (isElectron) {
        const result = await api.getTopvisorBalance(apiSettings.topvisorUserId, apiSettings.topvisorApiKey);
        if (result && result.success) {
          const bal = typeof result.balance === 'number' ? result.balance : parseFloat(result.balance) || 0;
          setTopvisorBalance(bal);
          addLog({ level: 'success', message: `✅ Topvisor баланс: ${bal} ₽` });
        } else {
          const errMsg = result?.error || 'Неизвестная ошибка. Проверьте User ID и API Key';
          setTopvisorBalanceError(errMsg);
          addLog({ level: 'error', message: `❌ Topvisor: ${errMsg}` });
        }
      } else {
        setTopvisorBalanceError('Доступно только в Desktop версии (START-ELECTRON.bat)');
      }
    } catch (e: any) {
      const errMsg = e?.message || 'Ошибка соединения';
      setTopvisorBalanceError(errMsg);
      addLog({ level: 'error', message: `❌ Topvisor: ${errMsg}` });
    } finally {
      setTopvisorBalanceLoading(false);
    }
  };

  const testWhatIsMyBrowser = async () => {
    if (!apiSettings.whatismybrowserApiKey) {
      addLog({ level: 'error', message: 'Введите API ключ WhatIsMyBrowser' });
      return;
    }
    
    setWimbConnecting(true);
    setWimbStatus(null);
    
    try {
      // Простая проверка — ключ должен быть длиной минимум 20 символов
      if (apiSettings.whatismybrowserApiKey.length >= 20) {
        setWimbStatus('success');
        addLog({ level: 'success', message: '✅ WhatIsMyBrowser API ключ выглядит корректным' });
      } else {
        setWimbStatus('error');
        addLog({ level: 'error', message: '❌ API ключ слишком короткий' });
      }
    } catch (e: any) {
      setWimbStatus('error');
    } finally {
      setWimbConnecting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Key className="w-6 h-6 text-cyan-400" />
          API Интеграции
        </h1>
        <p className="text-gray-400 text-sm mt-1">Настройка внешних сервисов и API ключей</p>
      </div>

      {/* Desktop mode indicator */}
      {isElectron ? (
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-3 flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span className="text-emerald-200 text-sm">Desktop режим — все API доступны</span>
        </div>
      ) : (
        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-3 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-yellow-400" />
          <span className="text-yellow-200 text-sm">Web режим — для работы с API используйте START-ELECTRON.bat</span>
        </div>
      )}

      {/* RuCaptcha */}
      <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl overflow-hidden">
        <div className="p-5 flex items-center justify-between border-b border-gray-700/50">
          <div>
            <h3 className="text-white font-semibold">🔐 RuCaptcha.com</h3>
            <p className="text-gray-500 text-xs mt-0.5">Автоматическое решение капчей (reCAPTCHA, hCaptcha, Yandex SmartCaptcha)</p>
          </div>
          <div className="flex items-center gap-2">
            {rucaptchaBalance !== null && (
              <span className="text-emerald-400 text-sm font-medium">{rucaptchaBalance.toFixed(2)} ₽</span>
            )}
            {apiSettings.rucaptchaEnabled ? (
              <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full">✓ Включено</span>
            ) : (
              <span className="text-xs bg-gray-500/20 text-gray-500 px-2 py-0.5 rounded-full">Выключено</span>
            )}
          </div>
        </div>
        <div className="p-5 space-y-3">
          <div>
            <label className="text-sm text-gray-400 mb-1 block">API Ключ</label>
            <div className="relative">
              <input
                value={apiSettings.rucaptchaApiKey}
                onChange={e => { updateApiSettings({ rucaptchaApiKey: e.target.value }); setRucaptchaBalance(null); setBalanceError(null); }}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-orange-500 focus:outline-none pr-24 font-mono"
                placeholder="Вставьте API ключ RuCaptcha..."
              />
              <button
                onClick={checkRucaptchaBalance}
                disabled={balanceLoading || !apiSettings.rucaptchaApiKey}
                className="absolute right-1.5 top-1.5 text-xs bg-orange-600/20 hover:bg-orange-600/30 disabled:opacity-50 text-orange-400 px-3 py-1 rounded transition-all flex items-center gap-1"
              >
                {balanceLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                Баланс
              </button>
            </div>
          </div>
          {balanceError && (
            <div className="flex items-center gap-2 text-xs text-red-400">
              <XCircle className="w-3.5 h-3.5" />
              {balanceError}
            </div>
          )}
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={apiSettings.rucaptchaEnabled} onChange={e => updateApiSettings({ rucaptchaEnabled: e.target.checked })} className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-orange-500 focus:ring-orange-500" />
            <span className="text-sm text-gray-400">Включить автоматическое решение капчей</span>
          </label>
          <a href="https://rucaptcha.com/enterpage" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-orange-400 hover:underline">
            Получить ключ на rucaptcha.com <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Topvisor */}
      <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl overflow-hidden">
        <div className="p-5 flex items-center justify-between border-b border-gray-700/50">
          <div>
            <h3 className="text-white font-semibold">📊 Topvisor.com</h3>
            <p className="text-gray-500 text-xs mt-0.5">Отслеживание позиций в поисковой выдаче Яндекс и Google</p>
          </div>
          <div className="flex items-center gap-2">
            {topvisorBalance !== null && (
              <span className="text-emerald-400 text-sm font-medium">{topvisorBalance.toFixed(2)} ₽</span>
            )}
            {apiSettings.topvisorEnabled ? (
              <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full">✓ Включено</span>
            ) : (
              <span className="text-xs bg-gray-500/20 text-gray-500 px-2 py-0.5 rounded-full">Выключено</span>
            )}
          </div>
        </div>
        <div className="p-5 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm text-gray-400 mb-1 block">User ID</label>
              <input
                value={apiSettings.topvisorUserId}
                onChange={e => { updateApiSettings({ topvisorUserId: e.target.value }); setTopvisorBalance(null); setTopvisorBalanceError(null); }}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-cyan-500 focus:outline-none font-mono"
                placeholder="123456"
              />
            </div>
            <div>
              <label className="text-sm text-gray-400 mb-1 block">API Ключ</label>
              <div className="relative">
                <input
                  value={apiSettings.topvisorApiKey}
                  onChange={e => { updateApiSettings({ topvisorApiKey: e.target.value }); setTopvisorBalance(null); setTopvisorBalanceError(null); }}
                  className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-cyan-500 focus:outline-none pr-20 font-mono"
                  placeholder="API ключ..."
                />
                <button
                  onClick={checkTopvisorBalance}
                  disabled={topvisorBalanceLoading || !apiSettings.topvisorApiKey || !apiSettings.topvisorUserId}
                  className="absolute right-1.5 top-1.5 text-xs bg-cyan-600/20 hover:bg-cyan-600/30 disabled:opacity-50 text-cyan-400 px-3 py-1 rounded transition-all flex items-center gap-1"
                >
                  {topvisorBalanceLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                  Баланс
                </button>
              </div>
            </div>
          </div>
          {topvisorBalanceError && (
            <div className="flex items-center gap-2 text-xs text-red-400">
              <XCircle className="w-3.5 h-3.5" />
              {topvisorBalanceError}
            </div>
          )}
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={apiSettings.topvisorEnabled} onChange={e => updateApiSettings({ topvisorEnabled: e.target.checked })} className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-cyan-500 focus:ring-cyan-500" />
            <span className="text-sm text-gray-400">Включить отслеживание позиций</span>
          </label>
          <div className="bg-cyan-500/10 border border-cyan-500/20 rounded-lg p-3">
            <p className="text-cyan-200 text-xs">
              <strong>Где найти User ID и API Key:</strong><br/>
              1. Войдите в <a href="https://topvisor.com" target="_blank" rel="noopener noreferrer" className="underline">topvisor.com</a><br/>
              2. Перейдите в Настройки → API<br/>
              3. Скопируйте User ID и создайте API ключ
            </p>
          </div>
        </div>
      </div>

      {/* WhatIsMyBrowser */}
      <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl overflow-hidden">
        <div className="p-5 flex items-center justify-between border-b border-gray-700/50">
          <div>
            <h3 className="text-white font-semibold">✅ WhatIsMyBrowser API</h3>
            <p className="text-gray-500 text-xs mt-0.5">Валидация и проверка актуальности User-Agent строк</p>
          </div>
          <div className="flex items-center gap-2">
            {wimbStatus === 'success' && <CheckCircle className="w-4 h-4 text-emerald-400" />}
            {wimbStatus === 'error' && <XCircle className="w-4 h-4 text-red-400" />}
            {apiSettings.whatismybrowserEnabled ? (
              <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full">✓ Включено</span>
            ) : (
              <span className="text-xs bg-gray-500/20 text-gray-500 px-2 py-0.5 rounded-full">Выключено</span>
            )}
          </div>
        </div>
        <div className="p-5 space-y-3">
          <div>
            <label className="text-sm text-gray-400 mb-1 block">API Ключ</label>
            <div className="relative">
              <input
                value={apiSettings.whatismybrowserApiKey}
                onChange={e => { updateApiSettings({ whatismybrowserApiKey: e.target.value }); setWimbStatus(null); }}
                className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-blue-500 focus:outline-none pr-24 font-mono"
                placeholder="Вставьте API ключ..."
              />
              <button
                onClick={testWhatIsMyBrowser}
                disabled={wimbConnecting || !apiSettings.whatismybrowserApiKey}
                className="absolute right-1.5 top-1.5 text-xs bg-blue-600/20 hover:bg-blue-600/30 disabled:opacity-50 text-blue-400 px-3 py-1 rounded transition-all flex items-center gap-1"
              >
                {wimbConnecting ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                Проверить
              </button>
            </div>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={apiSettings.whatismybrowserEnabled} onChange={e => updateApiSettings({ whatismybrowserEnabled: e.target.checked })} className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-blue-500 focus:ring-blue-500" />
            <span className="text-sm text-gray-400">Использовать для валидации UA профилей</span>
          </label>
          <a href="https://www.whatismybrowser.com/developers/api" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-blue-400 hover:underline">
            Получить ключ на whatismybrowser.com <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Supported captcha types */}
      <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-5">
        <h3 className="text-white font-semibold mb-3">🤖 Поддерживаемые типы капчи (RuCaptcha)</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          {[
            { name: 'reCAPTCHA v2', price: '~0.06 ₽' },
            { name: 'reCAPTCHA v3', price: '~0.10 ₽' },
            { name: 'hCaptcha', price: '~0.10 ₽' },
            { name: 'Yandex SmartCaptcha', price: '~0.10 ₽' },
            { name: 'Cloudflare Turnstile', price: '~0.10 ₽' },
            { name: 'Image captcha', price: '~0.05 ₽' },
          ].map(item => (
            <div key={item.name} className="bg-gray-900/50 rounded-lg px-3 py-2 flex items-center justify-between">
              <span className="text-gray-400 text-xs">{item.name}</span>
              <span className="text-gray-600 text-xs">{item.price}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
