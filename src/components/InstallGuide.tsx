import React, { useState } from 'react';
import {
  BookOpen, Download, Terminal, Settings, Play, CheckCircle,
  Copy, ExternalLink, ChevronDown, ChevronUp, AlertTriangle, Folder
} from 'lucide-react';

export const InstallGuide: React.FC = () => {
  const [expandedSection, setExpandedSection] = useState<string | null>('requirements');

  const toggleSection = (id: string) => {
    setExpandedSection(expandedSection === id ? null : id);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <BookOpen className="w-6 h-6 text-indigo-400" />
          Инструкция по установке
        </h1>
        <p className="text-gray-400 text-sm mt-1">
          Подробное руководство по установке TrafficBot Pro на Windows
        </p>
      </div>

      {/* Quick Start */}
      <div className="bg-gradient-to-r from-indigo-500/10 to-purple-500/10 border border-indigo-500/20 rounded-xl p-6">
        <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
          <Play className="w-4 h-4 text-indigo-400" />
          Быстрый старт
        </h3>
        <div className="space-y-3">
          <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-3">
            <p className="text-emerald-400 text-sm font-medium mb-1">🚀 Самый простой способ:</p>
            <ol className="text-gray-300 text-sm space-y-1 list-decimal list-inside">
              <li>Установите Node.js с <a href="https://nodejs.org" target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:underline">nodejs.org</a></li>
              <li>Распакуйте архив с программой</li>
              <li>Дважды кликните на <code className="bg-gray-700 px-1.5 py-0.5 rounded text-xs text-emerald-400">START.bat</code></li>
              <li>Откройте в браузере <code className="bg-gray-700 px-1.5 py-0.5 rounded text-xs">http://localhost:5173</code></li>
            </ol>
          </div>
          
          <div className="bg-gray-900/50 rounded-lg p-4">
            <p className="text-gray-400 text-xs mb-2">Или через командную строку:</p>
            <div className="font-mono text-sm text-gray-300 space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-gray-500">1.</span>
                <span>cd C:\путь\к\TrafficBot</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-gray-500">2.</span>
                <span>npm install</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-gray-500">3.</span>
                <span>npm run dev</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* BAT Files */}
      <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-6">
        <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
          <Terminal className="w-4 h-4 text-emerald-400" />
          Файлы для запуска
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Play className="w-4 h-4 text-emerald-400" />
              <span className="text-white font-medium text-sm">START.bat</span>
            </div>
            <p className="text-xs text-gray-400">
              Запуск в браузере. Автоматически установит зависимости при первом запуске.
            </p>
          </div>
          <div className="bg-blue-500/5 border border-blue-500/20 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Terminal className="w-4 h-4 text-blue-400" />
              <span className="text-white font-medium text-sm">START-ELECTRON.bat</span>
            </div>
            <p className="text-xs text-gray-400">
              Запуск как desktop приложение в отдельном окне (без браузера).
            </p>
          </div>
          <div className="bg-purple-500/5 border border-purple-500/20 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Download className="w-4 h-4 text-purple-400" />
              <span className="text-white font-medium text-sm">BUILD-EXE.bat</span>
            </div>
            <p className="text-xs text-gray-400">
              Создаёт установщик .exe и портативную версию в папке release/
            </p>
          </div>
        </div>
      </div>

      {/* Detailed Instructions */}
      <div className="space-y-3">
        
        {/* Requirements */}
        <Section
          id="requirements"
          title="1. Системные требования"
          icon={<Settings className="w-4 h-4" />}
          isExpanded={expandedSection === 'requirements'}
          onToggle={() => toggleSection('requirements')}
        >
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <RequirementCard
                title="Операционная система"
                value="Windows 10/11 (64-bit)"
                status="required"
              />
              <RequirementCard
                title="Оперативная память"
                value="8 ГБ минимум, 16 ГБ рекомендуется"
                status="required"
              />
              <RequirementCard
                title="Процессор"
                value="4+ ядра, 2.0 GHz+"
                status="required"
              />
              <RequirementCard
                title="Место на диске"
                value="5 ГБ свободного места"
                status="required"
              />
              <RequirementCard
                title="Node.js"
                value="Версия 18.0 или выше"
                status="required"
              />
              <RequirementCard
                title="Git"
                value="Для клонирования репозитория"
                status="optional"
              />
            </div>
          </div>
        </Section>

        {/* Node.js Installation */}
        <Section
          id="nodejs"
          title="2. Установка Node.js"
          icon={<Download className="w-4 h-4" />}
          isExpanded={expandedSection === 'nodejs'}
          onToggle={() => toggleSection('nodejs')}
        >
          <div className="space-y-4">
            <Step number={1} title="Скачайте установщик Node.js">
              <p className="text-gray-400 text-sm mb-3">
                Перейдите на официальный сайт и скачайте LTS версию для Windows:
              </p>
              <a
                href="https://nodejs.org/en/download/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 px-4 py-2 rounded-lg text-sm transition-all border border-emerald-600/30"
              >
                <Download className="w-4 h-4" />
                Скачать Node.js LTS
                <ExternalLink className="w-3 h-3" />
              </a>
            </Step>

            <Step number={2} title="Запустите установщик">
              <ul className="text-gray-400 text-sm space-y-1.5 list-disc list-inside">
                <li>Запустите скачанный файл <code className="bg-gray-700 px-1.5 py-0.5 rounded text-xs">node-v20.x.x-x64.msi</code></li>
                <li>Нажмите «Next» на всех экранах</li>
                <li>Отметьте галочку «Automatically install necessary tools»</li>
                <li>Нажмите «Install» и дождитесь завершения</li>
              </ul>
            </Step>

            <Step number={3} title="Проверьте установку">
              <p className="text-gray-400 text-sm mb-2">
                Откройте командную строку (Win+R → cmd) и выполните:
              </p>
              <CodeBlock code="node --version" />
              <CodeBlock code="npm --version" />
              <p className="text-gray-500 text-xs mt-2">
                Должны отобразиться версии Node.js (v18+) и npm (v9+)
              </p>
            </Step>
          </div>
        </Section>

        {/* Project Setup */}
        <Section
          id="setup"
          title="3. Установка TrafficBot Pro"
          icon={<Folder className="w-4 h-4" />}
          isExpanded={expandedSection === 'setup'}
          onToggle={() => toggleSection('setup')}
        >
          <div className="space-y-4">
            <Step number={1} title="Создайте папку для проекта">
              <p className="text-gray-400 text-sm mb-2">
                Откройте командную строку от имени администратора и выполните:
              </p>
              <CodeBlock code="cd C:\Users\%USERNAME%\Documents" />
              <CodeBlock code="mkdir TrafficBot" />
              <CodeBlock code="cd TrafficBot" />
            </Step>

            <Step number={2} title="Скачайте или клонируйте проект">
              <div className="space-y-3">
                <p className="text-gray-400 text-sm">
                  <strong>Вариант А:</strong> Через Git (если установлен):
                </p>
                <CodeBlock code="git clone https://github.com/your-repo/trafficbot-pro.git ." />
                
                <p className="text-gray-400 text-sm mt-3">
                  <strong>Вариант Б:</strong> Скачайте ZIP архив с GitHub и распакуйте в папку
                </p>
              </div>
            </Step>

            <Step number={3} title="Установите зависимости">
              <p className="text-gray-400 text-sm mb-2">
                В папке проекта выполните команду:
              </p>
              <CodeBlock code="npm install" />
              <p className="text-gray-500 text-xs mt-2">
                Дождитесь загрузки всех пакетов (может занять 2-5 минут)
              </p>
            </Step>

            <Step number={4} title="Запустите приложение">
              <p className="text-gray-400 text-sm mb-2">
                Для запуска в режиме разработки:
              </p>
              <CodeBlock code="npm run dev" />
              <p className="text-gray-400 text-sm mt-3 mb-2">
                Для сборки production версии:
              </p>
              <CodeBlock code="npm run build" />
              <p className="text-gray-500 text-xs mt-2">
                После запуска откройте в браузере: <code className="bg-gray-700 px-1.5 py-0.5 rounded">http://localhost:5173</code>
              </p>
            </Step>
          </div>
        </Section>

        {/* Electron Desktop App */}
        <Section
          id="electron"
          title="4. Создание EXE файла (опционально)"
          icon={<Terminal className="w-4 h-4" />}
          isExpanded={expandedSection === 'electron'}
          onToggle={() => toggleSection('electron')}
        >
          <div className="space-y-4">
            <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-3 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-yellow-400 shrink-0 mt-0.5" />
              <p className="text-xs text-yellow-200/80">
                Для создания standalone .exe приложения потребуется дополнительная настройка Electron или Tauri.
                Это позволит запускать программу без браузера.
              </p>
            </div>

            <Step number={1} title="Установите Electron">
              <CodeBlock code="npm install electron electron-builder --save-dev" />
            </Step>

            <Step number={2} title="Создайте файл electron/main.js">
              <div className="bg-gray-900/50 rounded-lg p-3 font-mono text-xs text-gray-300 overflow-x-auto">
                <pre>{`const { app, BrowserWindow } = require('electron')
const path = require('path')

function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      nodeIntegration: true
    }
  })
  
  // Загрузка собранного приложения
  win.loadFile(path.join(__dirname, '../dist/index.html'))
}

app.whenReady().then(createWindow)`}</pre>
              </div>
            </Step>

            <Step number={3} title="Соберите EXE файл">
              <CodeBlock code="npm run build" />
              <CodeBlock code="npx electron-builder --win" />
              <p className="text-gray-500 text-xs mt-2">
                Готовый .exe файл появится в папке <code className="bg-gray-700 px-1.5 py-0.5 rounded">dist-electron/</code>
              </p>
            </Step>
          </div>
        </Section>

        {/* Configuration */}
        <Section
          id="config"
          title="5. Первоначальная настройка"
          icon={<Settings className="w-4 h-4" />}
          isExpanded={expandedSection === 'config'}
          onToggle={() => toggleSection('config')}
        >
          <div className="space-y-4">
            <Step number={1} title="Загрузите прокси (опционально)">
              <ul className="text-gray-400 text-sm space-y-1.5 list-disc list-inside">
                <li>Перейдите в раздел «Прокси»</li>
                <li>Нажмите «Импорт» и вставьте список прокси</li>
                <li>Формат: <code className="bg-gray-700 px-1.5 py-0.5 rounded text-xs">IP:PORT:LOGIN:PASSWORD</code></li>
                <li>Или работайте без прокси (настраивается в разделе «Поведение»)</li>
              </ul>
            </Step>

            <Step number={2} title="Создайте профили">
              <ul className="text-gray-400 text-sm space-y-1.5 list-disc list-inside">
                <li>Перейдите в раздел «Профили»</li>
                <li>Нажмите «Сгенерировать» и укажите количество</li>
                <li>Или импортируйте свои User-Agent строки</li>
              </ul>
            </Step>

            <Step number={3} title="Добавьте задачи">
              <ul className="text-gray-400 text-sm space-y-1.5 list-disc list-inside">
                <li>Перейдите в раздел «Задачи»</li>
                <li>Нажмите «Новая задача»</li>
                <li>Укажите целевой сайт и поисковые фразы</li>
                <li>Настройте время пребывания и поисковую систему</li>
              </ul>
            </Step>

            <Step number={4} title="Настройте API (опционально)">
              <ul className="text-gray-400 text-sm space-y-1.5 list-disc list-inside">
                <li>Перейдите в раздел «API»</li>
                <li>Введите API ключ RuCaptcha для решения капчей</li>
                <li>Введите API ключ WhatIsMyBrowser для актуальных UA</li>
              </ul>
            </Step>

            <Step number={5} title="Запустите накрутку">
              <ul className="text-gray-400 text-sm space-y-1.5 list-disc list-inside">
                <li>Вернитесь на Дашборд</li>
                <li>Нажмите зелёную кнопку «Запустить»</li>
                <li>Следите за процессом в журнале событий</li>
              </ul>
            </Step>
          </div>
        </Section>

        {/* Troubleshooting */}
        <Section
          id="troubleshoot"
          title="6. Решение проблем"
          icon={<AlertTriangle className="w-4 h-4" />}
          isExpanded={expandedSection === 'troubleshoot'}
          onToggle={() => toggleSection('troubleshoot')}
        >
          <div className="space-y-4">
            <TroubleshootItem
              problem="Ошибка 'node' не является внутренней командой"
              solution="Node.js не установлен или не добавлен в PATH. Переустановите Node.js, отметив галочку 'Add to PATH'"
            />
            <TroubleshootItem
              problem="Ошибка npm ERR! при установке"
              solution="Попробуйте: npm cache clean --force, затем повторите npm install"
            />
            <TroubleshootItem
              problem="Порт 5173 уже занят"
              solution="Закройте другие приложения или измените порт в vite.config.ts"
            />
            <TroubleshootItem
              problem="Не открывается в браузере"
              solution="Убедитесь, что антивирус/фаервол не блокирует localhost"
            />
            <TroubleshootItem
              problem="Медленная работа"
              solution="Уменьшите количество параллельных профилей в настройках поведения"
            />
          </div>
        </Section>

      </div>

      {/* File Structure */}
      <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-6">
        <h3 className="text-white font-semibold mb-4">Структура файлов проекта</h3>
        <div className="bg-gray-900/50 rounded-lg p-4 font-mono text-xs text-gray-400 overflow-x-auto">
          <pre>{`TrafficBot/
├── dist/                   # Собранное приложение
│   └── index.html
├── src/
│   ├── components/         # React компоненты
│   │   ├── Dashboard.tsx
│   │   ├── ProxyManager.tsx
│   │   ├── ProfileManager.tsx
│   │   └── ...
│   ├── store/
│   │   └── appStore.ts     # Zustand store (состояние)
│   ├── App.tsx             # Главный компонент
│   └── main.tsx            # Точка входа
├── data/                   # Данные (создаётся автоматически)
│   ├── proxies.txt         # Список прокси
│   ├── useragents.txt      # User-Agent строки
│   └── profiles.json       # Сохранённые профили
├── package.json
└── README.md`}</pre>
        </div>
      </div>
    </div>
  );
};

// Helper Components
const Section: React.FC<{
  id: string;
  title: string;
  icon: React.ReactNode;
  isExpanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}> = ({ title, icon, isExpanded, onToggle, children }) => (
  <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl overflow-hidden">
    <button
      onClick={onToggle}
      className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-700/20 transition-colors"
    >
      <div className="flex items-center gap-3">
        <span className="text-indigo-400">{icon}</span>
        <span className="text-white font-medium">{title}</span>
      </div>
      {isExpanded ? (
        <ChevronUp className="w-4 h-4 text-gray-500" />
      ) : (
        <ChevronDown className="w-4 h-4 text-gray-500" />
      )}
    </button>
    {isExpanded && (
      <div className="px-4 pb-4 border-t border-gray-700/50 pt-4">
        {children}
      </div>
    )}
  </div>
);

const Step: React.FC<{
  number: number;
  title: string;
  children: React.ReactNode;
}> = ({ number, title, children }) => (
  <div className="flex gap-3">
    <div className="w-6 h-6 bg-indigo-500/20 text-indigo-400 rounded-full flex items-center justify-center text-xs font-bold shrink-0">
      {number}
    </div>
    <div className="flex-1">
      <h4 className="text-white text-sm font-medium mb-2">{title}</h4>
      {children}
    </div>
  </div>
);

const CodeBlock: React.FC<{ code: string }> = ({ code }) => (
  <div className="bg-gray-900/70 rounded-lg px-3 py-2 flex items-center justify-between group mb-2">
    <code className="text-emerald-400 text-sm font-mono">{code}</code>
    <button
      onClick={() => navigator.clipboard.writeText(code)}
      className="text-gray-600 hover:text-gray-400 transition-colors opacity-0 group-hover:opacity-100"
      title="Копировать"
    >
      <Copy className="w-3.5 h-3.5" />
    </button>
  </div>
);

const RequirementCard: React.FC<{
  title: string;
  value: string;
  status: 'required' | 'optional';
}> = ({ title, value, status }) => (
  <div className={`p-3 rounded-lg border ${
    status === 'required' 
      ? 'bg-blue-500/5 border-blue-500/20' 
      : 'bg-gray-700/20 border-gray-700/30'
  }`}>
    <div className="flex items-center justify-between mb-1">
      <span className="text-xs text-gray-500">{title}</span>
      <span className={`text-xs px-1.5 py-0.5 rounded ${
        status === 'required'
          ? 'bg-blue-500/20 text-blue-400'
          : 'bg-gray-600/30 text-gray-500'
      }`}>
        {status === 'required' ? 'Обязательно' : 'Опционально'}
      </span>
    </div>
    <span className="text-sm text-white">{value}</span>
  </div>
);

const TroubleshootItem: React.FC<{
  problem: string;
  solution: string;
}> = ({ problem, solution }) => (
  <div className="bg-gray-700/20 rounded-lg p-3">
    <div className="flex items-start gap-2 mb-2">
      <AlertTriangle className="w-3.5 h-3.5 text-red-400 mt-0.5 shrink-0" />
      <span className="text-sm text-red-300">{problem}</span>
    </div>
    <div className="flex items-start gap-2 ml-5">
      <CheckCircle className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
      <span className="text-sm text-emerald-300">{solution}</span>
    </div>
  </div>
);
