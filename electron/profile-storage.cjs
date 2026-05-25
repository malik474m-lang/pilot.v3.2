/**
 * TrafficBot Pro - Profile Persistent Storage
 *
 * Сохранение и загрузка состояния браузера для каждого профиля:
 *   - cookies (включая HttpOnly)
 *   - localStorage / sessionStorage по доменам
 *   - просмотренные домены (для статистики)
 *
 * Структура на диске:
 *   userData/
 *     profile-storage/
 *       {profileId}/
 *         cookies.json
 *         storage.json       — localStorage / sessionStorage по доменам
 *         meta.json          — метаданные (последний визит, кол-во визитов)
 */

const fs = require('fs').promises;
const path = require('path');
const { app } = require('electron');

class ProfileStorage {
  constructor() {
    this.baseDir = path.join(app.getPath('userData'), 'profile-storage');
  }

  _getProfileDir(profileId) {
    // Защита от path traversal
    const safeId = String(profileId).replace(/[^a-zA-Z0-9_-]/g, '');
    return path.join(this.baseDir, safeId);
  }

  async _ensureDir(dir) {
    try {
      await fs.mkdir(dir, { recursive: true });
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
    }
  }

  // ============================================================
  // Cookies
  // ============================================================

  /**
   * Сохранить cookies профиля на диск
   */
  async saveCookies(profileId, cookies) {
    if (!cookies || cookies.length === 0) return { saved: 0 };
    const dir = this._getProfileDir(profileId);
    await this._ensureDir(dir);
    const filePath = path.join(dir, 'cookies.json');

    try {
      // Если файл уже есть — мерджим (новые перезаписывают по name+domain+path)
      let existing = [];
      try {
        const raw = await fs.readFile(filePath, 'utf-8');
        existing = JSON.parse(raw);
        if (!Array.isArray(existing)) existing = [];
      } catch (e) {}

      const merged = mergeCookies(existing, cookies);
      await fs.writeFile(filePath, JSON.stringify(merged, null, 2), 'utf-8');
      return { saved: merged.length, new: cookies.length };
    } catch (err) {
      console.error('[ProfileStorage] Ошибка saveCookies:', err.message);
      return { saved: 0, error: err.message };
    }
  }

  /**
   * Загрузить cookies профиля с диска
   */
  async loadCookies(profileId) {
    const filePath = path.join(this._getProfileDir(profileId), 'cookies.json');
    try {
      const raw = await fs.readFile(filePath, 'utf-8');
      const cookies = JSON.parse(raw);
      if (!Array.isArray(cookies)) return [];

      // Отфильтруем просроченные cookies
      const now = Math.floor(Date.now() / 1000);
      return cookies.filter(c => !c.expires || c.expires === -1 || c.expires > now);
    } catch (e) {
      return []; // файла нет — это ОК для нового профиля
    }
  }

  /**
   * Получить количество сохранённых cookies без полной загрузки
   */
  async getCookiesCount(profileId) {
    const cookies = await this.loadCookies(profileId);
    return cookies.length;
  }

  // ============================================================
  // localStorage / sessionStorage
  // ============================================================

  /**
   * Сохранить storage с конкретного домена
   * storage = { localStorage: {key:value}, sessionStorage: {key:value} }
   */
  async saveStorage(profileId, domain, storage) {
    if (!domain || !storage) return;
    const dir = this._getProfileDir(profileId);
    await this._ensureDir(dir);
    const filePath = path.join(dir, 'storage.json');

    try {
      let allStorage = {};
      try {
        const raw = await fs.readFile(filePath, 'utf-8');
        allStorage = JSON.parse(raw) || {};
      } catch (e) {}

      allStorage[domain] = {
        localStorage: storage.localStorage || {},
        sessionStorage: storage.sessionStorage || {},
        updatedAt: Date.now(),
      };

      await fs.writeFile(filePath, JSON.stringify(allStorage, null, 2), 'utf-8');
    } catch (err) {
      console.error('[ProfileStorage] Ошибка saveStorage:', err.message);
    }
  }

  /**
   * Загрузить весь storage профиля (объект по доменам)
   */
  async loadAllStorage(profileId) {
    const filePath = path.join(this._getProfileDir(profileId), 'storage.json');
    try {
      const raw = await fs.readFile(filePath, 'utf-8');
      return JSON.parse(raw) || {};
    } catch (e) {
      return {};
    }
  }

  // ============================================================
  // Meta info (статистика)
  // ============================================================

  async saveMeta(profileId, meta) {
    const dir = this._getProfileDir(profileId);
    await this._ensureDir(dir);
    const filePath = path.join(dir, 'meta.json');
    try {
      let existing = {};
      try {
        const raw = await fs.readFile(filePath, 'utf-8');
        existing = JSON.parse(raw) || {};
      } catch (e) {}
      const merged = { ...existing, ...meta, updatedAt: Date.now() };
      await fs.writeFile(filePath, JSON.stringify(merged, null, 2), 'utf-8');
    } catch (err) {
      console.error('[ProfileStorage] Ошибка saveMeta:', err.message);
    }
  }

  async loadMeta(profileId) {
    const filePath = path.join(this._getProfileDir(profileId), 'meta.json');
    try {
      const raw = await fs.readFile(filePath, 'utf-8');
      return JSON.parse(raw) || {};
    } catch (e) {
      return null;
    }
  }

  // ============================================================
  // Очистка
  // ============================================================

  /**
   * Удалить ВСЁ хранилище профиля
   */
  async clearProfile(profileId) {
    const dir = this._getProfileDir(profileId);
    try {
      await fs.rm(dir, { recursive: true, force: true });
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  /**
   * Удалить только cookies
   */
  async clearCookies(profileId) {
    const filePath = path.join(this._getProfileDir(profileId), 'cookies.json');
    try {
      await fs.unlink(filePath);
      return { success: true };
    } catch (err) {
      if (err.code === 'ENOENT') return { success: true }; // уже нет
      return { success: false, error: err.message };
    }
  }

  /**
   * Получить полную сводку по профилю (для UI)
   */
  async getProfileSummary(profileId) {
    const cookies = await this.loadCookies(profileId);
    const storage = await this.loadAllStorage(profileId);
    const meta = await this.loadMeta(profileId);

    // Считаем уникальные домены из cookies
    const domains = new Set();
    cookies.forEach(c => {
      if (c.domain) domains.add(c.domain.replace(/^\./, ''));
    });

    return {
      cookiesCount: cookies.length,
      domainsCount: domains.size,
      storageDomainsCount: Object.keys(storage).length,
      visitCount: meta?.visitCount || 0,
      lastVisitAt: meta?.lastVisitAt || null,
      totalTimeSpentSec: meta?.totalTimeSpentSec || 0,
    };
  }

  /**
   * Сводка для всех профилей — для пакетной загрузки в UI
   */
  async getAllSummaries(profileIds) {
    const result = {};
    for (const id of profileIds) {
      try {
        result[id] = await this.getProfileSummary(id);
      } catch (e) {
        result[id] = null;
      }
    }
    return result;
  }
}

// ============================================================
// Helper: merge cookies (новые перезаписывают по name+domain+path)
// ============================================================
function mergeCookies(existing, incoming) {
  const map = new Map();
  for (const c of existing) {
    const key = `${c.name}|${c.domain || ''}|${c.path || '/'}`;
    map.set(key, c);
  }
  for (const c of incoming) {
    const key = `${c.name}|${c.domain || ''}|${c.path || '/'}`;
    map.set(key, c);
  }
  return Array.from(map.values());
}

module.exports = { ProfileStorage };
