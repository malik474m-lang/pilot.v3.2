/**
 * Zustand store для FingerprintDetector
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { fingerprintDetector, DetectedFingerprint, ComparisonResult } from '../utils/FingerprintDetector';

interface DetectorState {
  currentFingerprint: DetectedFingerprint | null;
  history: Array<{ timestamp: number; fingerprint: DetectedFingerprint; comparison?: ComparisonResult }>;
  isScanning: boolean;
  lastError: string | null;
  
  scan: () => Promise<void>;
  compareWithProfile: (profile: any) => Promise<ComparisonResult | null>;
  clearHistory: () => void;
}

export const useDetectorStore = create<DetectorState>()(
  persist(
    (set, get) => ({
      currentFingerprint: null,
      history: [],
      isScanning: false,
      lastError: null,

      scan: async () => {
        set({ isScanning: true, lastError: null });
        try {
          const fingerprint = await fingerprintDetector.detect();
          set(state => ({
            currentFingerprint: fingerprint,
            history: [{ timestamp: fingerprint.timestamp, fingerprint }, ...state.history].slice(0, 20),
            isScanning: false,
          }));
        } catch (error) {
          set({
            isScanning: false,
            lastError: error instanceof Error ? error.message : 'Ошибка сканирования',
          });
        }
      },

      compareWithProfile: async (profile) => {
        const { currentFingerprint } = get();
        if (!currentFingerprint) {
          await get().scan();
        }
        const current = get().currentFingerprint;
        if (!current) return null;

        const comparison = fingerprintDetector.compare(profile, current);
        
        set(state => ({
          history: state.history.map((item, i) => 
            i === 0 ? { ...item, comparison } : item
          ),
        }));

        return comparison;
      },

      clearHistory: () => set({ history: [] }),
    }),
    {
      name: 'trafficbot-fingerprint-detector',
      partialize: (state) => ({ history: state.history }),
    }
  )
);
