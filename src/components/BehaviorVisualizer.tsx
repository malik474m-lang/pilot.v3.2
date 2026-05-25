import React, { useEffect, useRef, useState } from 'react';
import { useAppStore } from '../store/appStore';
import {
  Monitor, MousePointer2, Search, FileText, Keyboard, Eye,
  MousePointerClick, AlertTriangle, Wifi, ExternalLink, Loader2
} from 'lucide-react';
import type { ElectronAPI } from '../types/electron';

const getElectronAPI = (): ElectronAPI | undefined => {
  if (typeof window !== 'undefined' && window.electronAPI) {
    return window.electronAPI as ElectronAPI;
  }
  return undefined;
};

interface ClickEffect {
  id: number;
  x: number;
  y: number;
}

export const BehaviorVisualizer: React.FC = () => {
  const { workerStatus, currentAction } = useAppStore();

  const cursorRef = useRef<HTMLDivElement>(null);
  const animFrameRef = useRef<number>(0);
  const mousePosRef = useRef({ x: 50, y: 50 });
  const pathRef = useRef<Array<{ x: number; y: number }>>([]);
  const pathIdxRef = useRef(0);
  const wasRunningRef = useRef(false);

  const [typingText, setTypingText] = useState('');
  const [clicks, setClicks] = useState<ClickEffect[]>([]);
  const [screenshot, setScreenshot] = useState<string | null>(null);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [iframeError, setIframeError] = useState(false);
  const [currentUrl, setCurrentUrl] = useState<string | null>(null);
  const clickIdRef = useRef(0);

  const electronAPI = getElectronAPI();
  const isElectron = !!electronAPI?.isElectron;

  // Electron screenshots
  useEffect(() => {
    if (isElectron && electronAPI) {
      electronAPI.onAutomationScreenshot((data) => setScreenshot(data));
      return () => { electronAPI.removeAutomationListeners(); };
    }
  }, [isElectron, electronAPI]);

  // Обновление URL для iframe
  useEffect(() => {
    if (!workerStatus.isRunning || !currentAction.url) {
      setCurrentUrl(null);
      setIframeLoaded(false);
      setIframeError(false);
      return;
    }
    
    let url = currentAction.url;
    // Добавляем https:// если нет
    if (!url.startsWith('http')) {
      url = 'https://' + url;
    }
    
    // Меняем URL только если он действительно изменился
    if (url !== currentUrl) {
      setCurrentUrl(url);
      setIframeLoaded(false);
      setIframeError(false);
    }
  }, [currentAction.url, workerStatus.isRunning, currentUrl]);

  // Безье путь
  const generatePath = (sx: number, sy: number, ex: number, ey: number) => {
    const pts: Array<{ x: number; y: number }> = [];
    const cx1 = sx + (ex - sx) * 0.25 + (Math.random() - 0.5) * 40;
    const cy1 = sy + (ey - sy) * 0.1 + (Math.random() - 0.5) * 40;
    const cx2 = sx + (ex - sx) * 0.75 + (Math.random() - 0.5) * 40;
    const cy2 = sy + (ey - sy) * 0.9 + (Math.random() - 0.5) * 40;
    const steps = 25 + Math.floor(Math.random() * 15);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const mt = 1 - t;
      pts.push({
        x: mt ** 3 * sx + 3 * mt ** 2 * t * cx1 + 3 * mt * t ** 2 * cx2 + t ** 3 * ex,
        y: mt ** 3 * sy + 3 * mt ** 2 * t * cy1 + 3 * mt * t ** 2 * cy2 + t ** 3 * ey,
      });
    }
    return pts;
  };

  const newMouseTarget = () => {
    const cur = mousePosRef.current;
    const tx = 8 + Math.random() * 84;
    const ty = 8 + Math.random() * 84;
    pathRef.current = generatePath(cur.x, cur.y, tx, ty);
    pathIdxRef.current = 0;
  };

  // Главный цикл анимации курсора
  useEffect(() => {
    if (!workerStatus.isRunning) {
      if (wasRunningRef.current) {
        if (cursorRef.current) {
          cursorRef.current.style.left = '50%';
          cursorRef.current.style.top = '50%';
        }
        mousePosRef.current = { x: 50, y: 50 };
        setTypingText('');
        setScreenshot(null);
        setClicks([]);
        setCurrentUrl(null);
        wasRunningRef.current = false;
      }
      return;
    }

    wasRunningRef.current = true;
    let lastMoveTime = 0;
    let lastClickTime = 0;
    let nextMoveDelay = 1000 + Math.random() * 2000;
    let nextClickDelay = 3000 + Math.random() * 5000;

    newMouseTarget();

    const loop = (time: number) => {
      // Мышь двигается всегда
      if (pathRef.current.length > 0 && pathIdxRef.current < pathRef.current.length) {
        const pt = pathRef.current[pathIdxRef.current];
        mousePosRef.current = pt;
        if (cursorRef.current) {
          cursorRef.current.style.left = `${pt.x}%`;
          cursorRef.current.style.top = `${pt.y}%`;
        }
        pathIdxRef.current++;
      } else {
        if (!lastMoveTime) lastMoveTime = time;
        if (time - lastMoveTime > nextMoveDelay) {
          newMouseTarget();
          lastMoveTime = 0;
          nextMoveDelay = 800 + Math.random() * 2500;
        }
      }

      // Клики
      const actionType = currentAction.type;
      if (actionType === 'click') {
        if (!lastClickTime) lastClickTime = time;
        if (time - lastClickTime > nextClickDelay) {
          const id = clickIdRef.current++;
          const cx = mousePosRef.current.x;
          const cy = mousePosRef.current.y;
          setClicks(prev => [...prev, { id, x: cx, y: cy }]);
          setTimeout(() => setClicks(prev => prev.filter(c => c.id !== id)), 700);
          lastClickTime = time;
          nextClickDelay = 2000 + Math.random() * 4000;
        }
      } else {
        lastClickTime = 0;
      }

      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animFrameRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workerStatus.isRunning]);

  // Печать
  useEffect(() => {
    if (!workerStatus.isRunning) { setTypingText(''); return; }
    if (currentAction.type !== 'typing' && currentAction.type !== 'searching') {
      setTypingText('');
      return;
    }
    const text = currentAction.searchQuery || 'ввод запроса...';
    let i = 0;
    setTypingText('');
    const interval = setInterval(() => {
      i++;
      setTypingText(text.slice(0, i));
      if (i >= text.length) clearInterval(interval);
    }, 80 + Math.random() * 100);
    return () => clearInterval(interval);
  }, [workerStatus.isRunning, currentAction.type, currentAction.searchQuery]);

  // Обработка ошибки iframe (сайт блокирует встраивание)
  const handleIframeLoad = () => {
    setIframeLoaded(true);
    setIframeError(false);
  };

  const handleIframeError = () => {
    setIframeError(true);
    setIframeLoaded(false);
  };

  const getActionIcon = () => {
    switch (currentAction.type) {
      case 'searching': return <Search className="w-4 h-4" />;
      case 'navigating': return <FileText className="w-4 h-4" />;
      case 'mouse': return <MousePointer2 className="w-4 h-4" />;
      case 'scroll': return <Eye className="w-4 h-4" />;
      case 'click': return <MousePointerClick className="w-4 h-4" />;
      case 'typing': return <Keyboard className="w-4 h-4" />;
      case 'reading': return <Eye className="w-4 h-4" />;
      case 'warmup': return <Monitor className="w-4 h-4" />;
      default: return <Monitor className="w-4 h-4" />;
    }
  };

  const getActionColor = () => {
    switch (currentAction.type) {
      case 'searching': return 'text-blue-400 bg-blue-500/10';
      case 'navigating': return 'text-purple-400 bg-purple-500/10';
      case 'mouse': return 'text-cyan-400 bg-cyan-500/10';
      case 'scroll': return 'text-emerald-400 bg-emerald-500/10';
      case 'click': return 'text-amber-400 bg-amber-500/10';
      case 'typing': return 'text-pink-400 bg-pink-500/10';
      case 'reading': return 'text-indigo-400 bg-indigo-500/10';
      case 'warmup': return 'text-orange-400 bg-orange-500/10';
      default: return 'text-gray-400 bg-gray-500/10';
    }
  };

  const isActive = workerStatus.isRunning && currentAction.type !== 'idle';

  // Определяем что показывать в контентной области
  const showIframe = workerStatus.isRunning && currentUrl && !screenshot;
  const showScreenshot = workerStatus.isRunning && screenshot;
  const showPlaceholder = !workerStatus.isRunning;

  return (
    <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-white font-semibold flex items-center gap-2">
          <Monitor className="w-4 h-4 text-cyan-400" />
          Просмотр браузера
          {isElectron ? (
            <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full flex items-center gap-1">
              <Wifi className="w-3 h-3" /> Desktop
            </span>
          ) : (
            <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full flex items-center gap-1">
              <Monitor className="w-3 h-3" /> Live
            </span>
          )}
          {currentUrl && (
            <a 
              href={currentUrl} 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-xs text-gray-500 hover:text-gray-400 flex items-center gap-1 ml-2"
            >
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </h3>
        {isActive && (
          <span className={`text-xs px-2.5 py-1 rounded-full flex items-center gap-1.5 ${getActionColor()}`}>
            {getActionIcon()}
            <span className="max-w-[320px] truncate">{currentAction.description}</span>
          </span>
        )}
      </div>

      {/* Browser window */}
      <div className="relative bg-gray-900 rounded-lg overflow-hidden border border-gray-700/50">
        {/* Toolbar */}
        <div className="bg-gray-800 px-3 py-2 flex items-center gap-2 border-b border-gray-700/50">
          <div className="flex gap-1.5">
            <div className="w-2.5 h-2.5 bg-red-500 rounded-full" />
            <div className="w-2.5 h-2.5 bg-yellow-500 rounded-full" />
            <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full" />
          </div>
          <div className="flex-1 bg-gray-700 rounded px-3 py-1.5 text-xs font-mono ml-2 flex items-center overflow-hidden">
            {!workerStatus.isRunning ? (
              <span className="text-gray-500">Ожидание запуска...</span>
            ) : currentAction.type === 'typing' ? (
              <>
                <span className="text-gray-400 shrink-0">🔒 </span>
                <span className="text-gray-400 shrink-0">{(currentAction.url || 'https://yandex.ru').replace('https://', '')}</span>
                <span className="text-gray-600 shrink-0">/search?text=</span>
                <span className="text-white">{typingText}</span>
                <span className="animate-pulse text-cyan-400 ml-0.5">|</span>
              </>
            ) : currentAction.type === 'searching' && currentAction.searchQuery ? (
              <>
                <span className="text-gray-400 shrink-0">🔒 </span>
                <span className="text-blue-400 shrink-0">{(currentAction.url || 'https://yandex.ru').replace('https://', '')}</span>
                <span className="text-gray-600 shrink-0">/search?q=</span>
                <span className="text-white truncate">{currentAction.searchQuery}</span>
              </>
            ) : currentUrl ? (
              <>
                <span className="text-gray-400 shrink-0">🔒 </span>
                <span className="text-emerald-400 truncate">{currentUrl.replace('https://', '')}</span>
              </>
            ) : (
              <span className="text-gray-500">about:blank</span>
            )}
          </div>
        </div>

        {/* Page content area */}
        <div className="relative" style={{ height: '360px' }}>
          
          {/* Placeholder — бот не запущен */}
          {showPlaceholder && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
              <div className="text-center">
                <Monitor className="w-12 h-12 text-gray-700 mx-auto mb-3" />
                <p className="text-gray-500 text-sm">Нажмите «Запустить» для начала</p>
                <p className="text-gray-600 text-xs mt-2">Здесь будут отображаться посещаемые сайты</p>
              </div>
            </div>
          )}

          {/* Скриншот из Puppeteer (Desktop) */}
          {showScreenshot && (
            <img src={screenshot!} alt="Browser" className="w-full h-full object-cover object-top" />
          )}

          {/* РЕАЛЬНЫЙ САЙТ через iframe */}
          {showIframe && (
            <>
              {/* Загрузка */}
              {!iframeLoaded && !iframeError && (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-900 z-10">
                  <div className="text-center">
                    <Loader2 className="w-8 h-8 text-cyan-400 mx-auto mb-3 animate-spin" />
                    <p className="text-gray-400 text-sm">Загрузка {currentUrl?.replace('https://', '').split('/')[0]}...</p>
                  </div>
                </div>
              )}
              
              {/* iframe с сайтом */}
              <iframe
                key={currentUrl}
                src={currentUrl!}
                className="w-full h-full border-0"
                style={{ 
                  pointerEvents: 'none',
                  display: iframeError ? 'none' : 'block'
                }}
                sandbox="allow-scripts allow-same-origin allow-popups"
                loading="eager"
                onLoad={handleIframeLoad}
                onError={handleIframeError}
                title="Site preview"
              />

              {/* Если сайт заблокировал iframe */}
              {iframeError && (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
                  <div className="text-center">
                    <AlertTriangle className="w-8 h-8 text-yellow-500 mx-auto mb-3" />
                    <p className="text-gray-300 text-sm font-medium">{currentUrl?.replace('https://', '').split('/')[0]}</p>
                    <p className="text-gray-500 text-xs mt-1">Сайт блокирует предпросмотр</p>
                    <p className="text-gray-600 text-xs mt-1">В Desktop версии отображается реальный браузер</p>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Ожидание URL (бот работает, но нет текущего сайта) */}
          {workerStatus.isRunning && !currentUrl && !screenshot && (
            <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
              <div className="text-center">
                <Loader2 className="w-8 h-8 text-blue-400 mx-auto mb-3 animate-spin" />
                <p className="text-gray-400 text-sm">Подготовка к работе...</p>
              </div>
            </div>
          )}

          {/* Курсор поверх iframe */}
          {workerStatus.isRunning && (
            <div
              ref={cursorRef}
              className="absolute pointer-events-none z-40"
              style={{ left: '50%', top: '50%' }}
            >
              <div className="absolute w-4 h-4 bg-cyan-400/20 rounded-full -ml-2 -mt-2 animate-ping" />
              <svg width="22" height="22" viewBox="0 0 22 22" fill="none" className="-ml-0.5 -mt-0.5">
                <path d="M2 2L9 20L11.5 11.5L20 9L2 2Z" fill="white" stroke="#000" strokeWidth="1.5" strokeLinejoin="round" />
              </svg>
            </div>
          )}

          {/* Click effects поверх всего */}
          {clicks.map(click => (
            <div
              key={click.id}
              className="absolute pointer-events-none z-40"
              style={{ left: `${click.x}%`, top: `${click.y}%` }}
            >
              <div className="w-8 h-8 -ml-4 -mt-4 border-2 border-cyan-400 rounded-full animate-ping" />
              <div className="w-3 h-3 -ml-1.5 -mt-1.5 bg-cyan-400/80 rounded-full absolute top-0 left-0" />
            </div>
          ))}

          {/* Bottom progress */}
          {workerStatus.isRunning && (
            <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-gray-800 z-40">
              <div
                className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-500 ease-linear"
                style={{ width: `${currentAction.progress}%` }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Status footer */}
      {workerStatus.isRunning && (
        <div className="mt-3 space-y-2">
          <div className="flex items-center gap-3">
            <div className="flex-1 bg-gray-700/50 rounded-full h-2.5 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full transition-all duration-500 ease-linear"
                style={{ width: `${currentAction.progress}%` }}
              />
            </div>
            <span className="text-cyan-400 font-medium text-xs w-10 text-right">{currentAction.progress}%</span>
          </div>
          <div className="flex items-center justify-between text-xs text-gray-500">
            <div className="flex items-center gap-4">
              {currentAction.profileId && (
                <span>Профиль: <span className="text-gray-400">{currentAction.profileId.slice(0, 8)}…</span></span>
              )}
              {currentAction.searchQuery && (
                <span>Запрос: <span className="text-blue-400">«{currentAction.searchQuery}»</span></span>
              )}
            </div>
            {currentUrl && (
              <span>Сайт: <span className="text-emerald-400 font-medium">{currentUrl.replace('https://', '').split('/')[0]}</span></span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
