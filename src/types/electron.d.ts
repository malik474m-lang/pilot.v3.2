export interface ElectronAPI {
  isElectron: boolean;
  platform: string;
  
  // RuCaptcha
  getRuCaptchaBalance: (apiKey: string) => Promise<{
    success: boolean;
    balance?: number;
    error?: string;
  }>;
  
  // Автоматизация
  startAutomation: (config: unknown) => Promise<{ success: boolean; error?: string }>;
  stopAutomation: () => Promise<{ success: boolean; error?: string }>;
  runSearchTask: (data: unknown) => Promise<{
    success: boolean;
    found?: boolean;
    duration?: number;
    cookies?: number;
    searchEngine?: string;
    phrase?: string;
    error?: string;
  }>;
  warmupProfile: (data: unknown) => Promise<{
    success: boolean;
    sitesVisited?: number;
    cookies?: number;
    error?: string;
  }>;
  
  // События
  onAutomationLog: (callback: (data: { level: string; message: string; timestamp: number }) => void) => void;
  onAutomationScreenshot: (callback: (data: string) => void) => void;
  onAutomationAction: (callback: (data: { type: string; description: string; progress: number }) => void) => void;
  removeAutomationListeners: () => void;
  
  // Файлы
  saveFile: (filename: string, content: string) => Promise<{ success: boolean; path?: string; error?: string }>;
  loadFile: (filename: string) => Promise<{ success: boolean; content?: string; error?: string }>;
  openFileDialog: (options?: unknown) => Promise<{ success: boolean; content?: string; path?: string }>;
  saveFileDialog: (content: string, defaultName: string) => Promise<{ success: boolean; path?: string }>;
  getAppPath: () => Promise<{ dataDir: string; userDataPath: string }>;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

export {};
