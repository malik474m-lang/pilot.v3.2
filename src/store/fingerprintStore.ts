/**
 * Zustand store для управления fingerprint профилями
 * Интеграция с FingerprintSwitcher
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface FingerprintScreen {
  width: number;
  height: number;
  colorDepth: number;
  pixelDepth: number;
  availWidth: number;
  availHeight: number;
}

export interface FingerprintHardware {
  cpuCores: number;
  deviceMemory: number;
}

export interface FingerprintWebGL {
  vendor: string;
  renderer: string;
  unmaskedVendor: string;
  unmaskedRenderer: string;
}

export interface FingerprintCanvas {
  hash: string;
  noise: number;
}

export interface FingerprintAudio {
  hash: string;
  noise: number;
}

export interface FingerprintPlugin {
  name: string;
  description: string;
  filename: string;
  mimeTypes: string[];
}

export interface FingerprintProfile {
  id: string;
  name: string;
  seed: string;
  userAgent: string;
  platform: string;
  languages: string[];
  timezone: string;
  screen: FingerprintScreen;
  hardware: FingerprintHardware;
  webgl: FingerprintWebGL;
  canvas: FingerprintCanvas;
  audio: FingerprintAudio;
  webrtc: { localIP: string; publicIP: string };
  plugins: FingerprintPlugin[];
  fonts: string[];
  createdAt: number;
}

interface FingerprintState {
  profiles: FingerprintProfile[];
  activeProfileId: string | null;
  addProfile: (name: string) => void;
  removeProfile: (id: string) => void;
  setActiveProfile: (id: string) => void;
  regenerateProfile: (id: string) => void;
  updateProfile: (id: string, updates: Partial<FingerprintProfile>) => void;
  getProfileById: (id: string) => FingerprintProfile | undefined;
  exportProfiles: () => string;
  importProfiles: (json: string) => void;
  clearAll: () => void;
}

// Генератор уникального seed
const makeSeed = () => `seed-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

// Seeded random
function seededRandom(seed: string) {
  let s = seed.split('').reduce((a, b) => ((a << 5) - a + b.charCodeAt(0)) | 0, 0);
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

// Генерация профиля (должна совпадать с FingerprintSwitcher.generateProfile)
function generateProfile(seed: string): Omit<FingerprintProfile, 'id' | 'name' | 'createdAt' | 'seed'> {
  const random = seededRandom(seed);

  const platforms = [
    { platform: 'Win32', ua: 'Windows NT 10.0; Win64; x64' },
    { platform: 'MacIntel', ua: 'Macintosh; Intel Mac OS X 10_15_7' },
    { platform: 'Linux x86_64', ua: 'X11; Linux x86_64' },
  ];
  const p = platforms[Math.floor(random() * platforms.length)];

  const resolutions = [
    { width: 1920, height: 1080 },
    { width: 1366, height: 768 },
    { width: 1536, height: 864 },
    { width: 1440, height: 900 },
    { width: 2560, height: 1440 },
  ];
  const r = resolutions[Math.floor(random() * resolutions.length)];

  const timezones = ['Europe/Moscow', 'America/New_York', 'Europe/London', 'Asia/Tokyo', 'Europe/Berlin'];
  const tz = timezones[Math.floor(random() * timezones.length)];

  const webglVendors = [
    { vendor: 'Google Inc. (NVIDIA)', renderer: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0)' },
    { vendor: 'Google Inc. (Intel)', renderer: 'ANGLE (Intel, Intel(R) UHD Graphics 630 Direct3D11 vs_5_0 ps_5_0)' },
    { vendor: 'Google Inc. (AMD)', renderer: 'ANGLE (AMD, AMD Radeon RX 580 Direct3D11 vs_5_0 ps_5_0)' },
  ];
  const w = webglVendors[Math.floor(random() * webglVendors.length)];

  const languages = [['en-US', 'en'], ['ru-RU', 'ru'], ['de-DE', 'de'], ['fr-FR', 'fr']][
    Math.floor(random() * 4)
  ];

  return {
    userAgent: `Mozilla/5.0 (${p.ua}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${Math.floor(random() * 20) + 100}.0.0.0 Safari/537.36`,
    platform: p.platform,
    languages,
    timezone: tz,
    screen: {
      width: r.width,
      height: r.height,
      colorDepth: 24,
      pixelDepth: 24,
      availWidth: r.width,
      availHeight: r.height - 40,
    },
    hardware: {
      cpuCores: [4, 8, 12, 16][Math.floor(random() * 4)],
      deviceMemory: [4, 8, 16][Math.floor(random() * 3)],
    },
    webgl: {
      vendor: w.vendor,
      renderer: w.renderer,
      unmaskedVendor: 'NVIDIA Corporation',
      unmaskedRenderer: w.renderer.replace('ANGLE (', '').replace(')', ''),
    },
    canvas: {
      hash: seed.split('').reduce((a, b) => ((a << 5) - a + b.charCodeAt(0)) | 0, 0).toString(16),
      noise: random() * 2 + 1,
    },
    audio: {
      hash: (seed.split('').reduce((a, b) => ((a << 5) - a + b.charCodeAt(0)) | 0, 0) ^ 0xdeadbeef).toString(16),
      noise: random() * 2 + 1,
    },
    webrtc: { localIP: '0.0.0.0', publicIP: '0.0.0.0' },
    plugins: [
      { name: 'Chrome PDF Plugin', description: 'Portable Document Format', filename: 'internal-pdf-viewer', mimeTypes: ['application/pdf'] },
      { name: 'Chrome PDF Viewer', description: '', filename: 'mhjfbmdgcfjbbpaeojofohoefgiehjai', mimeTypes: ['application/pdf'] },
      { name: 'Native Client', description: '', filename: 'internal-nacl-plugin', mimeTypes: ['application/x-nacl', 'application/x-pnacl'] },
    ],
    fonts: ['Arial', 'Arial Black', 'Calibri', 'Cambria', 'Comic Sans MS', 'Consolas', 'Courier New', 'Georgia', 'Helvetica', 'Impact', 'Lucida Console', 'Tahoma', 'Times New Roman', 'Trebuchet MS', 'Verdana'],
  };
}

export const useFingerprintStore = create<FingerprintState>()(
  persist(
    (set, get) => ({
      profiles: [],
      activeProfileId: null,

      addProfile: (name) => {
        const seed = makeSeed();
        const generated = generateProfile(seed);
        const id = `fp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const newProfile: FingerprintProfile = {
          id,
          name,
          seed,
          createdAt: Date.now(),
          ...generated,
        };
        set(state => ({
          profiles: [...state.profiles, newProfile],
          activeProfileId: state.activeProfileId || id,
        }));
      },

      removeProfile: (id) => {
        set(state => {
          const filtered = state.profiles.filter(p => p.id !== id);
          return {
            profiles: filtered,
            activeProfileId:
              state.activeProfileId === id
                ? filtered[0]?.id || null
                : state.activeProfileId,
          };
        });
      },

      setActiveProfile: (id) => set({ activeProfileId: id }),

      regenerateProfile: (id) => {
        set(state => ({
          profiles: state.profiles.map(p => {
            if (p.id !== id) return p;
            const newSeed = makeSeed();
            return {
              ...p,
              seed: newSeed,
              ...generateProfile(newSeed),
            };
          }),
        }));
      },

      updateProfile: (id, updates) => {
        set(state => ({
          profiles: state.profiles.map(p => (p.id === id ? { ...p, ...updates } : p)),
        }));
      },

      getProfileById: (id) => get().profiles.find(p => p.id === id),

      exportProfiles: () => {
        const { profiles, activeProfileId } = get();
        return JSON.stringify({ profiles, activeProfileId, version: '2.0', exportedAt: Date.now() }, null, 2);
      },

      importProfiles: (json) => {
        const data = JSON.parse(json);
        if (!data.profiles || !Array.isArray(data.profiles)) {
          throw new Error('Неверный формат файла');
        }
        set(state => ({
          profiles: [...state.profiles, ...data.profiles],
        }));
      },

      clearAll: () => set({ profiles: [], activeProfileId: null }),
    }),
    {
      name: 'trafficbot-fingerprint-profiles',
    }
  )
);
