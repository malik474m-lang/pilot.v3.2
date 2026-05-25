import React from 'react';
import { useAppStore } from './store/appStore';
import { Dashboard } from './components/Dashboard';
import { ProxyManager } from './components/ProxyManager';
import { ProfileManager } from './components/ProfileManager';
import { TaskManager } from './components/TaskManager';
import { BehaviorSettingsPanel } from './components/BehaviorSettings';
import { ApiSettingsPanel } from './components/ApiSettings';
import { LogViewer } from './components/LogViewer';
import { InstallGuide } from './components/InstallGuide';
import { FingerprintPanel } from './components/FingerprintPanel';
import { FingerprintDetectorPanel } from './components/FingerprintDetectorPanel';
import { TopvisorPanel } from './components/TopvisorPanel';
import {
  LayoutDashboard, Server, Users, ListChecks, Settings, Key,
  ScrollText, Bot, ChevronLeft, ChevronRight, BookOpen,
  Shield, Radar, BarChart3  // ✅ Shield, а не ShieldCheck
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Дашборд', icon: LayoutDashboard, color: 'text-cyan-400' },
  { id: 'proxies', label: 'Прокси', icon: Server, color: 'text-purple-400' },
  { id: 'profiles', label: 'Профили', icon: Users, color: 'text-blue-400' },
  { id: 'tasks', label: 'Задачи', icon: ListChecks, color: 'text-amber-400' },
  { id: 'behavior', label: 'Поведение', icon: Settings, color: 'text-emerald-400' },
  { id: 'api', label: 'API', icon: Key, color: 'text-cyan-400' },
  { id: 'topvisor', label: 'Позиции', icon: BarChart3, color: 'text-cyan-400' },
  { id: 'fingerprint', label: 'Fingerprint', icon: Shield, color: 'text-emerald-400' },  // ✅ Shield
  { id: 'detector', label: 'Детектор', icon: Radar, color: 'text-cyan-400' },
  { id: 'logs', label: 'Логи', icon: ScrollText, color: 'text-gray-400' },
  { id: 'guide', label: 'Установка', icon: BookOpen, color: 'text-indigo-400' },
];

const App: React.FC = () => {
  const { activeTab, setActiveTab, workerStatus } = useAppStore();
  const [collapsed, setCollapsed] = React.useState(false);

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard />;
      case 'proxies': return <ProxyManager />;
      case 'profiles': return <ProfileManager />;
	  case 'topvisor': return <TopvisorPanel />;
      case 'tasks': return <TaskManager />;
      case 'behavior': return <BehaviorSettingsPanel />;
      case 'api': return <ApiSettingsPanel />;
      case 'fingerprint': return <FingerprintPanel />;      // ✅ пробел после return
      case 'detector': return <FingerprintDetectorPanel />; // ✅ пробел после return
      case 'logs': return <LogViewer />;
      case 'guide': return <InstallGuide />;
      default: return <Dashboard />;
	  
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 flex">
      {/* Sidebar */}
      <aside className={`${collapsed ? 'w-16' : 'w-60'} bg-gray-900 border-r border-gray-800 flex flex-col transition-all duration-300 shrink-0`}>
        {/* Logo */}
        <div className="p-4 border-b border-gray-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-lg flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5 text-white" />
            </div>
            {!collapsed && (
              <div>
                <h1 className="text-sm font-bold text-white leading-tight">Traffic Bot</h1>
                <p className="text-xs text-gray-500 leading-tight">Pro v2.0</p>
              </div>
            )}
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-2 space-y-0.5">
          {NAV_ITEMS.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg transition-all text-sm ${
                activeTab === item.id
                  ? 'bg-gray-800 text-white'
                  : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800/50'
              }`}
              title={collapsed ? item.label : undefined}
            >
              <item.icon className={`w-4.5 h-4.5 shrink-0 ${activeTab === item.id ? item.color : ''}`} />
              {!collapsed && <span>{item.label}</span>}
            </button>
          ))}
        </nav>

        {/* Status & Collapse */}
        <div className="p-3 border-t border-gray-800 space-y-2">
          {!collapsed && workerStatus.isRunning && (
            <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-2.5">
              <div className="flex items-center gap-2 mb-1">
                <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                <span className="text-xs text-emerald-400 font-medium">Работает</span>
              </div>
              <p className="text-xs text-gray-500">
                Задач: {workerStatus.completedTasks} выполнено
              </p>
            </div>
          )}
          {!collapsed && !workerStatus.isRunning && (
            <div className="bg-gray-800/50 border border-gray-700/30 rounded-lg p-2.5">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-gray-500 rounded-full" />
                <span className="text-xs text-gray-500">Остановлен</span>
              </div>
            </div>
          )}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="w-full flex items-center justify-center gap-2 text-gray-600 hover:text-gray-400 transition-colors py-1"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            {!collapsed && <span className="text-xs">Свернуть</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <div className="max-w-6xl mx-auto p-6">
          {renderContent()}
        </div>
      </main>
    </div>
  );
};

export default App;
