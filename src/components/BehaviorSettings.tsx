import React from 'react';
import { useAppStore } from '../store/appStore';
import {
  MousePointer2, Scroll, MousePointerClick, Keyboard, Eye, Settings,
  Timer, Gauge, Wifi, WifiOff, AlertTriangle
} from 'lucide-react';

export const BehaviorSettingsPanel: React.FC = () => {
  const { behaviorSettings, updateBehaviorSettings, proxies } = useAppStore();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Settings className="w-6 h-6 text-emerald-400" />
          Поведенческие настройки
        </h1>
        <p className="text-gray-400 text-sm mt-1">Имитация поведения реального пользователя</p>
      </div>

      {/* Proxy Mode Settings */}
      <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-6">
        <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
          <Wifi className="w-4 h-4 text-purple-400" />
          Режим работы с прокси
        </h3>
        
        <div className="space-y-4">
          <div className="flex items-start gap-4">
            <div
              className={`flex-1 p-4 rounded-lg border cursor-pointer transition-all ${
                behaviorSettings.useProxies
                  ? 'bg-purple-500/10 border-purple-500/30'
                  : 'bg-gray-700/20 border-gray-700/30 hover:border-gray-600/50'
              }`}
              onClick={() => updateBehaviorSettings({ useProxies: true })}
            >
              <div className="flex items-center gap-2 mb-2">
                <Wifi className="w-4 h-4 text-purple-400" />
                <span className="text-white text-sm font-medium">Через прокси</span>
                {behaviorSettings.useProxies && (
                  <span className="ml-auto text-xs bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded-full">Активно</span>
                )}
              </div>
              <p className="text-xs text-gray-500">
                Каждый профиль использует отдельный прокси для смены IP. Рекомендуется для безопасной накрутки.
              </p>
              {behaviorSettings.useProxies && proxies.length === 0 && (
                <div className="mt-2 flex items-center gap-1.5 text-xs text-yellow-400">
                  <AlertTriangle className="w-3 h-3" />
                  Загрузите прокси в разделе «Прокси»
                </div>
              )}
              {behaviorSettings.useProxies && proxies.length > 0 && (
                <div className="mt-2 text-xs text-emerald-400">
                  ✓ Загружено {proxies.length} прокси
                </div>
              )}
            </div>
            
            <div
              className={`flex-1 p-4 rounded-lg border cursor-pointer transition-all ${
                !behaviorSettings.useProxies
                  ? 'bg-orange-500/10 border-orange-500/30'
                  : 'bg-gray-700/20 border-gray-700/30 hover:border-gray-600/50'
              }`}
              onClick={() => updateBehaviorSettings({ useProxies: false })}
            >
              <div className="flex items-center gap-2 mb-2">
                <WifiOff className="w-4 h-4 text-orange-400" />
                <span className="text-white text-sm font-medium">Без прокси</span>
                {!behaviorSettings.useProxies && (
                  <span className="ml-auto text-xs bg-orange-500/20 text-orange-400 px-2 py-0.5 rounded-full">Активно</span>
                )}
              </div>
              <p className="text-xs text-gray-500">
                Использовать локальный IP адрес. Подходит для тестирования или работы с VPN.
              </p>
              {!behaviorSettings.useProxies && (
                <div className="mt-2 flex items-center gap-1.5 text-xs text-orange-400">
                  <AlertTriangle className="w-3 h-3" />
                  Все запросы идут с вашего IP
                </div>
              )}
            </div>
          </div>
          
          <div>
            <label className="text-sm text-gray-400 mb-2 block">
              Параллельных профилей (потоков)
            </label>
            <input
              type="number"
              value={behaviorSettings.parallelProfiles}
              onChange={(e) => updateBehaviorSettings({ parallelProfiles: Math.max(1, parseInt(e.target.value) || 1) })}
              min={1}
              max={50}
              className="w-32 bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-purple-500 focus:outline-none"
            />
            <p className="text-xs text-gray-500 mt-2">
              Сколько профилей могут работать одновременно. Увеличивайте осторожно — это увеличивает нагрузку.
            </p>
          </div>
        </div>
      </div>

      {/* Behavior toggles */}
      <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-6">
        <h3 className="text-white font-semibold mb-4">Имитация действий</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <ToggleCard
            icon={<MousePointer2 className="w-5 h-5" />}
            title="Движение мыши"
            description="Беспорядочное движение курсора по странице"
            enabled={behaviorSettings.enableMouseMovement}
            onChange={(v) => updateBehaviorSettings({ enableMouseMovement: v })}
            color="blue"
          />
          <ToggleCard
            icon={<Scroll className="w-5 h-5" />}
            title="Скроллинг"
            description="Прокрутка страницы с разной скоростью"
            enabled={behaviorSettings.enableScrolling}
            onChange={(v) => updateBehaviorSettings({ enableScrolling: v })}
            color="purple"
          />
          <ToggleCard
            icon={<MousePointerClick className="w-5 h-5" />}
            title="Клики"
            description="Клики по кнопкам и ссылкам на сайте"
            enabled={behaviorSettings.enableClicking}
            onChange={(v) => updateBehaviorSettings({ enableClicking: v })}
            color="amber"
          />
          <ToggleCard
            icon={<Keyboard className="w-5 h-5" />}
            title="Ввод текста"
            description="Печать в полях форм и поисковых строках"
            enabled={behaviorSettings.enableTyping}
            onChange={(v) => updateBehaviorSettings({ enableTyping: v })}
            color="emerald"
          />
          <ToggleCard
            icon={<Eye className="w-5 h-5" />}
            title="Чтение страницы"
            description="Имитация чтения контента с паузами"
            enabled={behaviorSettings.enablePageReading}
            onChange={(v) => updateBehaviorSettings({ enablePageReading: v })}
            color="red"
          />
        </div>
      </div>

      {/* Parameters */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Mouse & Scroll */}
        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-6">
          <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
            <MousePointer2 className="w-4 h-4 text-blue-400" />
            Мышь и скроллинг
          </h3>
          <div className="space-y-5">
            <SliderControl
              label="Интенсивность движений мыши"
              value={behaviorSettings.mouseMovementIntensity}
              min={1}
              max={10}
              onChange={(v) => updateBehaviorSettings({ mouseMovementIntensity: v })}
              suffix="/10"
            />
            <SliderControl
              label="Скорость скролла (мин)"
              value={behaviorSettings.scrollSpeedMin}
              min={10}
              max={500}
              step={10}
              onChange={(v) => updateBehaviorSettings({ scrollSpeedMin: v })}
              suffix=" px/s"
            />
            <SliderControl
              label="Скорость скролла (макс)"
              value={behaviorSettings.scrollSpeedMax}
              min={10}
              max={500}
              step={10}
              onChange={(v) => updateBehaviorSettings({ scrollSpeedMax: v })}
              suffix=" px/s"
            />
            <SliderControl
              label="Вероятность клика"
              value={behaviorSettings.clickProbability}
              min={0}
              max={100}
              onChange={(v) => updateBehaviorSettings({ clickProbability: v })}
              suffix="%"
            />
          </div>
        </div>

        {/* Typing & Reading */}
        <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-6">
          <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-emerald-400" />
            Ввод и чтение
          </h3>
          <div className="space-y-5">
            <SliderControl
              label="Скорость печати (мин)"
              value={behaviorSettings.typingSpeedMin}
              min={30}
              max={600}
              step={10}
              onChange={(v) => updateBehaviorSettings({ typingSpeedMin: v })}
              suffix=" зн/мин"
            />
            <SliderControl
              label="Скорость печати (макс)"
              value={behaviorSettings.typingSpeedMax}
              min={30}
              max={600}
              step={10}
              onChange={(v) => updateBehaviorSettings({ typingSpeedMax: v })}
              suffix=" зн/мин"
            />
            <SliderControl
              label="Пауза чтения (мин)"
              value={behaviorSettings.readingPauseMin}
              min={1}
              max={60}
              onChange={(v) => updateBehaviorSettings({ readingPauseMin: v })}
              suffix=" сек"
            />
            <SliderControl
              label="Пауза чтения (макс)"
              value={behaviorSettings.readingPauseMax}
              min={1}
              max={120}
              onChange={(v) => updateBehaviorSettings({ readingPauseMax: v })}
              suffix=" сек"
            />
          </div>
        </div>
      </div>

      {/* Warmup & Sandbox */}
      <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-6">
        <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
          <Timer className="w-4 h-4 text-orange-400" />
          Нагул профилей и песочница
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="text-sm text-gray-400 mb-2 block">
              Количество сайтов для нагула
            </label>
            <input
              type="number"
              value={behaviorSettings.warmupSitesCount}
              onChange={(e) => updateBehaviorSettings({ warmupSitesCount: parseInt(e.target.value) || 5 })}
              min={1}
              max={50}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-orange-500 focus:outline-none"
            />
            <p className="text-xs text-gray-500 mt-2">
              Профиль посетит указанное кол-во популярных сайтов (YouTube, VK, Mail.ru и др.) для накопления истории и куков
            </p>
          </div>
          <div>
            <label className="text-sm text-gray-400 mb-2 block">
              Длительность песочницы (часов)
            </label>
            <input
              type="number"
              value={behaviorSettings.sandboxDuration}
              onChange={(e) => updateBehaviorSettings({ sandboxDuration: parseInt(e.target.value) || 5 })}
              min={1}
              max={48}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:border-orange-500 focus:outline-none"
            />
            <p className="text-xs text-gray-500 mt-2">
              После нагула профиль уходит в «песочницу» — период неактивности для имитации естественного поведения
            </p>
          </div>
        </div>
      </div>

      {/* Workflow description */}
      <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-6">
        <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
          <Gauge className="w-4 h-4 text-cyan-400" />
          Алгоритм работы
        </h3>
        <div className="space-y-3">
          {[
            { step: '1', text: 'Создание профиля с уникальным User-Agent, прокси, разрешением экрана и fingerprint' },
            { step: '2', text: `Нагул профиля — посещение ${behaviorSettings.warmupSitesCount} популярных сайтов для сбора куков и истории` },
            { step: '3', text: `Песочница — профиль "отдыхает" ${behaviorSettings.sandboxDuration} часов для естественности` },
            { step: '4', text: 'Поиск по ключевой фразе в Яндекс/Google через прокси' },
            { step: '5', text: 'Поиск целевого сайта в результатах выдачи (до N страниц)' },
            { step: '6', text: 'Переход на сайт, имитация действий реального пользователя' },
            { step: '7', text: 'Смена User-Agent и прокси для следующей сессии' },
          ].map(item => (
            <div key={item.step} className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 bg-cyan-500/20 text-cyan-400 rounded-full flex items-center justify-center text-xs font-bold">
                {item.step}
              </span>
              <span className="text-sm text-gray-300">{item.text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const ToggleCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  enabled: boolean;
  onChange: (v: boolean) => void;
  color: string;
}> = ({ icon, title, description, enabled, onChange, color }) => {
  const iconColors: Record<string, string> = {
    blue: 'text-blue-400',
    purple: 'text-purple-400',
    amber: 'text-amber-400',
    emerald: 'text-emerald-400',
    red: 'text-red-400',
  };

  return (
    <div
      className={`p-4 rounded-lg border cursor-pointer transition-all ${
        enabled
          ? 'bg-gray-700/30 border-gray-600/50'
          : 'bg-gray-800/30 border-gray-700/30 opacity-60'
      }`}
      onClick={() => onChange(!enabled)}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className={iconColors[color]}>{icon}</span>
          <span className="text-white text-sm font-medium">{title}</span>
        </div>
        <div className={`w-8 h-5 rounded-full transition-colors flex items-center ${
          enabled ? 'bg-emerald-500 justify-end' : 'bg-gray-600 justify-start'
        }`}>
          <div className="w-3.5 h-3.5 bg-white rounded-full mx-0.5" />
        </div>
      </div>
      <p className="text-xs text-gray-500">{description}</p>
    </div>
  );
};

const SliderControl: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  suffix: string;
}> = ({ label, value, min, max, step = 1, onChange, suffix }) => (
  <div>
    <div className="flex justify-between text-sm mb-1.5">
      <span className="text-gray-400">{label}</span>
      <span className="text-white font-medium">{value}{suffix}</span>
    </div>
    <input
      type="range"
      value={value}
      min={min}
      max={max}
      step={step}
      onChange={(e) => onChange(parseInt(e.target.value))}
      className="w-full h-1.5 bg-gray-700 rounded-full appearance-none cursor-pointer accent-emerald-500"
    />
  </div>
);
