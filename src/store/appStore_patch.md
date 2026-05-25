# Патч для src/store/appStore.ts

Очень маленькое изменение — только добавление поля `validation` в интерфейс `UserAgentProfile`. Уже существующий action `updateProfile()` будет использоваться для сохранения результата проверки (новый action не нужен).

## Изменение №1 — обновить интерфейс UserAgentProfile

Найдите:

```ts
export interface UserAgentProfile {
  id: string;
  userAgent: string;
  proxyId: string | null;
  cookies: string[];
  status: 'new' | 'warming' | 'sandbox' | 'ready' | 'working';
  sandboxUntil: number | null;
  warmupCount: number;
  createdAt: number;
  lastUsed: number | null;
  resolution: string;
  language: string;
  platform: string;
}
```

Замените на:

```ts
export interface ProfileValidation {
  status: 'valid' | 'outdated' | 'abusive' | 'invalid';
  reason: string;
  details: {
    browser: string;
    browserVersion: string;
    browserFull: string;
    os: string;
    osVersion: string;
    osFull: string;
    engine: string;
    engineVersion: string;
    hardwareType: string;
    isAbusive: boolean;
  } | null;
  checkedAt: number;
}

export interface UserAgentProfile {
  id: string;
  userAgent: string;
  proxyId: string | null;
  cookies: string[];
  status: 'new' | 'warming' | 'sandbox' | 'ready' | 'working';
  sandboxUntil: number | null;
  warmupCount: number;
  createdAt: number;
  lastUsed: number | null;
  resolution: string;
  language: string;
  platform: string;
  validation?: ProfileValidation;  // ✨ NEW
}
```

## Всё.

Существующий `updateProfile(id, data)` уже умеет обновлять любые поля, поэтому новый action не нужен. Из компонента будет вызываться так:

```ts
updateProfile(profile.id, { validation: result });
```

Поле автоматически попадёт в localStorage через `persist`, потому что `profiles` уже включены в `partialize`.

## ⚠️ После правки

Просто `Ctrl+R` в окне Electron — main-процесс перезапускать не нужно (правка только в TypeScript).
