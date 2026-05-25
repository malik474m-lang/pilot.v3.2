/**
 * FingerprintDetector — модуль для определения текущего fingerprint браузера
 * Используется для проверки работы FingerprintSwitcher и диагностики утечек
 */

export interface DetectedFingerprint {
  timestamp: number;
  userAgent: string;
  platform: string;
  languages: string[];
  hardwareConcurrency: number;
  deviceMemory: number | null;
  screen: {
    width: number;
    height: number;
    availWidth: number;
    availHeight: number;
    colorDepth: number;
    pixelDepth: number;
  };
  timezone: string;
  timezoneOffset: number;
  webgl: {
    vendor: string | null;
    renderer: string | null;
    unmaskedVendor: string | null;
    unmaskedRenderer: string | null;
    supportedExtensions: number;
  };
  canvas: {
    hash: string;
    imageDataHash: string;
    supported: boolean;
  };
  audio: {
    hash: string;
    sampleRate: number;
    channelCount: number;
    supported: boolean;
  };
  webrtc: {
    supported: boolean;
    leakedIPs: string[];
  };
  fonts: {
    detected: string[];
    count: number;
  };
  plugins: Array<{
    name: string;
    description: string;
    filename: string;
    mimeTypes: number;
  }>;
  battery: {
    supported: boolean;
    charging: boolean | null;
    level: number | null;
  };
  touch: {
    maxTouchPoints: number;
    supported: boolean;
  };
  automation: {
    webdriver: boolean;
    navigator_webdriver: boolean;
    chrome_runtime: boolean;
    automation_detected: boolean;
  };
}

export interface ComparisonResult {
  matches: Record<string, boolean>;
  leaks: string[];
  score: number; // 0-100, 100 = полное совпадение
  details: Array<{
    field: string;
    expected: string;
    actual: string;
    match: boolean;
  }>;
}

export class FingerprintDetector {
  /**
   * Запускает полное сканирование fingerprint
   */
  async detect(): Promise<DetectedFingerprint> {
    const [canvas, audio, webrtc, fonts] = await Promise.all([
      this.detectCanvas(),
      this.detectAudio(),
      this.detectWebRTC(),
      this.detectFonts(),
    ]);

    return {
      timestamp: Date.now(),
      userAgent: navigator.userAgent,
      platform: navigator.platform,
      languages: Array.from(navigator.languages || []),
      hardwareConcurrency: navigator.hardwareConcurrency || 0,
      deviceMemory: (navigator as any).deviceMemory || null,
      screen: {
        width: screen.width,
        height: screen.height,
        availWidth: screen.availWidth,
        availHeight: screen.availHeight,
        colorDepth: screen.colorDepth,
        pixelDepth: screen.pixelDepth,
      },
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      timezoneOffset: new Date().getTimezoneOffset(),
      webgl: this.detectWebGL(),
      canvas,
      audio,
      webrtc,
      fonts,
      plugins: this.detectPlugins(),
      battery: await this.detectBattery(),
      touch: this.detectTouch(),
      automation: this.detectAutomation(),
    };
  }

  /**
   * Определяет Canvas fingerprint
   */
  private async detectCanvas(): Promise<DetectedFingerprint['canvas']> {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 250;
      canvas.height = 50;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return { hash: 'unsupported', imageDataHash: 'unsupported', supported: false };
      }

      // Рисуем тестовое изображение
      ctx.textBaseline = 'top';
      ctx.font = "14px 'Arial'";
      ctx.fillStyle = '#f60';
      ctx.fillRect(125, 1, 62, 20);
      ctx.fillStyle = '#069';
      ctx.fillText('Fingerprint 🔐', 2, 15);
      ctx.fillStyle = 'rgba(102, 204, 0, 0.7)';
      ctx.fillText('Fingerprint 🔐', 4, 17);

      // Hash через toDataURL
      const dataUrl = canvas.toDataURL();
      const hash = await this.hashString(dataUrl);

      // Hash через ImageData
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const imageDataHash = await this.hashArray(imageData.data);

      return { hash, imageDataHash, supported: true };
    } catch (e) {
      return { hash: 'error', imageDataHash: 'error', supported: false };
    }
  }

  /**
   * Определяет Audio fingerprint
   */
  private async detectAudio(): Promise<DetectedFingerprint['audio']> {
    try {
      const AudioContextClass = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) {
        return { hash: 'unsupported', sampleRate: 0, channelCount: 0, supported: false };
      }

      const context = new AudioContextClass();
      const oscillator = context.createOscillator();
      const analyser = context.createAnalyser();
      const gain = context.createGain();
      const scriptProcessor = context.createScriptProcessor(4096, 1, 1);

      gain.gain.setValueAtTime(0, context.currentTime);
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(10000, context.currentTime);

      oscillator.connect(analyser);
      analyser.connect(scriptProcessor);
      scriptProcessor.connect(gain);
      gain.connect(context.destination);

      return new Promise((resolve) => {
        scriptProcessor.onaudioprocess = (event) => {
          const data = event.inputBuffer.getChannelData(0);
          const dataSlice = data.slice(4500, 5000);
          
          this.hashArray(new Float32Array(dataSlice)).then((hash) => {
            oscillator.disconnect();
            scriptProcessor.disconnect();
            context.close();
            
            resolve({
              hash,
              sampleRate: context.sampleRate,
              channelCount: context.destination.channelCount,
              supported: true,
            });
          });
        };

        oscillator.start(0);
        
        // Таймаут на случай если событие не сработает
        setTimeout(() => {
          try {
            oscillator.disconnect();
            context.close();
          } catch (e) {}
          resolve({ hash: 'timeout', sampleRate: 0, channelCount: 0, supported: false });
        }, 3000);
      });
    } catch (e) {
      return { hash: 'error', sampleRate: 0, channelCount: 0, supported: false };
    }
  }

  /**
   * Определяет WebGL fingerprint
   */
  private detectWebGL(): DetectedFingerprint['webgl'] {
    try {
      const canvas = document.createElement('canvas');
      const gl = (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null;
      
      if (!gl) {
        return {
          vendor: null,
          renderer: null,
          unmaskedVendor: null,
          unmaskedRenderer: null,
          supportedExtensions: 0,
        };
      }

      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
      
      return {
        vendor: gl.getParameter(gl.VENDOR),
        renderer: gl.getParameter(gl.RENDERER),
        unmaskedVendor: debugInfo ? gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL) : null,
        unmaskedRenderer: debugInfo ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) : null,
        supportedExtensions: gl.getSupportedExtensions()?.length || 0,
      };
    } catch (e) {
      return {
        vendor: null,
        renderer: null,
        unmaskedVendor: null,
        unmaskedRenderer: null,
        supportedExtensions: 0,
      };
    }
  }

  /**
   * Определяет утечки WebRTC IP
   */
  private async detectWebRTC(): Promise<DetectedFingerprint['webrtc']> {
    const RTCPeerConnection = (window as any).RTCPeerConnection || (window as any).webkitRTCPeerConnection;
    
    if (!RTCPeerConnection) {
      return { supported: false, leakedIPs: [] };
    }

    return new Promise((resolve) => {
      const ips = new Set<string>();
      const pc = new RTCPeerConnection({ iceServers: [] });
      
      pc.createDataChannel('');
      pc.createOffer().then((offer: any) => pc.setLocalDescription(offer));
      
      pc.onicecandidate = (event: any) => {
        if (!event || !event.candidate) {
          pc.close();
          resolve({
            supported: true,
            leakedIPs: Array.from(ips),
          });
          return;
        }
        
        const candidate = event.candidate.candidate;
        const ipMatch = /([0-9]{1,3}(\.[0-9]{1,3}){3})/.exec(candidate);
        if (ipMatch) {
          ips.add(ipMatch[1]);
        }
      };

      // Таймаут 2 секунды
      setTimeout(() => {
        try { pc.close(); } catch (e) {}
        resolve({
          supported: true,
          leakedIPs: Array.from(ips),
        });
      }, 2000);
    });
  }

  /**
   * Определяет доступные шрифты
   */
  private async detectFonts(): Promise<DetectedFingerprint['fonts']> {
    const baseFonts = ['monospace', 'sans-serif', 'serif'];
    const testFonts = [
      'Arial', 'Arial Black', 'Calibri', 'Cambria', 'Comic Sans MS',
      'Consolas', 'Courier New', 'Georgia', 'Helvetica', 'Impact',
      'Lucida Console', 'Tahoma', 'Times New Roman', 'Trebuchet MS', 'Verdana',
      'Segoe UI', 'Roboto', 'Ubuntu', 'Open Sans', 'Monaco'
    ];

    const testString = 'mmmmmmmmmmlli';
    const testSize = '72px';
    
    const span = document.createElement('span');
    span.style.position = 'absolute';
    span.style.left = '-9999px';
    span.style.fontSize = testSize;
    span.style.lineHeight = 'normal';
    span.innerText = testString;
    document.body.appendChild(span);

    // Получаем базовые размеры
    const defaultWidths: Record<string, number> = {};
    const defaultHeights: Record<string, number> = {};
    for (const base of baseFonts) {
      span.style.fontFamily = base;
      defaultWidths[base] = span.offsetWidth;
      defaultHeights[base] = span.offsetHeight;
    }

    const detected: string[] = [];
    for (const font of testFonts) {
      let isDetected = false;
      for (const base of baseFonts) {
        span.style.fontFamily = `'${font}', ${base}`;
        if (span.offsetWidth !== defaultWidths[base] || span.offsetHeight !== defaultHeights[base]) {
          isDetected = true;
          break;
        }
      }
      if (isDetected) {
        detected.push(font);
      }
    }

    document.body.removeChild(span);
    return { detected, count: detected.length };
  }

  /**
   * Определяет плагины
   */
  private detectPlugins(): DetectedFingerprint['plugins'] {
    return Array.from(navigator.plugins).map((p: any) => ({
      name: p.name,
      description: p.description,
      filename: p.filename,
      mimeTypes: p.length,
    }));
  }

  /**
   * Определяет батарею
   */
  private async detectBattery(): Promise<DetectedFingerprint['battery']> {
    try {
      const battery = await (navigator as any).getBattery?.();
      if (!battery) {
        return { supported: false, charging: null, level: null };
      }
      return {
        supported: true,
        charging: battery.charging,
        level: battery.level,
      };
    } catch (e) {
      return { supported: false, charging: null, level: null };
    }
  }

  /**
   * Определяет touch
   */
  private detectTouch(): DetectedFingerprint['touch'] {
    return {
      maxTouchPoints: navigator.maxTouchPoints || 0,
      supported: 'ontouchstart' in window || navigator.maxTouchPoints > 0,
    };
  }

  /**
   * Определяет признаки автоматизации
   */
  private detectAutomation(): DetectedFingerprint['automation'] {
    return {
      webdriver: (navigator as any).webdriver || false,
      navigator_webdriver: 'webdriver' in navigator,
      chrome_runtime: !!(window as any).chrome?.runtime,
      automation_detected: (navigator as any).webdriver === true,
    };
  }

  /**
   * Hash строки через SHA-256
   */
  private async hashString(str: string): Promise<string> {
    const buffer = new TextEncoder().encode(str);
    const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(hashBuffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 16);
  }

  /**
   * Hash массива чисел
   */
  private async hashArray(arr: ArrayLike<number>): Promise<string> {
    const buffer = new Float32Array(arr).buffer;
    const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(hashBuffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 16);
  }

  /**
   * Сравнивает ожидаемый профиль с реальным fingerprint
   */
  compare(expected: any, actual: DetectedFingerprint): ComparisonResult {
    const details: ComparisonResult['details'] = [];
    const leaks: string[] = [];

    const check = (field: string, expectedValue: string, actualValue: string) => {
      const match = expectedValue.toLowerCase() === actualValue.toLowerCase();
      details.push({ field, expected: expectedValue, actual: actualValue, match });
      if (!match) leaks.push(field);
    };

    check('User-Agent', expected.userAgent, actual.userAgent);
    check('Platform', expected.platform, actual.platform);
    check('Languages', expected.languages.join(','), actual.languages.join(','));
    check('Timezone', expected.timezone, actual.timezone);
    check('Screen', `${expected.screen.width}x${expected.screen.height}`, `${actual.screen.width}x${actual.screen.height}`);
    check('CPU Cores', String(expected.hardware.cpuCores), String(actual.hardwareConcurrency));
    check('Device Memory', String(expected.hardware.deviceMemory), String(actual.deviceMemory));
    check('WebGL Vendor', expected.webgl.vendor, actual.webgl.vendor || '');
    check('WebGL Renderer', expected.webgl.renderer, actual.webgl.renderer || '');
    check('Canvas Hash', expected.canvas.hash, actual.canvas.hash);
    check('Audio Hash', expected.audio.hash, actual.audio.hash);

    const matchCount = details.filter(d => d.match).length;
    const score = Math.round((matchCount / details.length) * 100);

    const matches: Record<string, boolean> = {};
    details.forEach(d => { matches[d.field] = d.match; });

    return { matches, leaks, score, details };
  }
}

export const fingerprintDetector = new FingerprintDetector();
