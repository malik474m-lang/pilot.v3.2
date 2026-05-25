# Быстрый фикс для AudioContext error

## Что делает

Оборачивает audio-spoof в `try/catch` и проверяет состояние AudioContext перед операциями. Это устраняет "Cannot close a closed AudioContext" если ошибка идёт из нашего кода.

## Как применить

В файле `electron/fingerprint-switcher.cjs` найдите метод `async setAudio(profile)` и замените его на этот:

```js
async setAudio(profile) {
  await this.page.evaluateOnNewDocument((audio) => {
    try {
      const orig = AudioBuffer.prototype.getChannelData;
      AudioBuffer.prototype.getChannelData = function (channel) {
        try {
          const data = orig.call(this, channel);
          // Проверка: data должен быть массивом
          if (!data || typeof data.length !== 'number') return data;

          let seed = audio.hash.split('').reduce((a, b) => ((a << 5) - a + b.charCodeAt(0)) | 0, 0) || 1;
          for (let i = 0; i < data.length; i++) {
            seed = (seed * 9301 + 49297) % 233280;
            data[i] = data[i] + (seed / 233280 - 0.5) * audio.noise * 0.0001;
          }
          return data;
        } catch (e) {
          // Если что-то пошло не так — возвращаем оригинальные данные без шума
          try { return orig.call(this, channel); } catch (e2) { return new Float32Array(0); }
        }
      };

      // ✨ Защита от двойного close() в AudioContext
      if (typeof AudioContext !== 'undefined') {
        const originalClose = AudioContext.prototype.close;
        AudioContext.prototype.close = function () {
          try {
            if (this.state === 'closed') {
              return Promise.resolve();
            }
            return originalClose.call(this);
          } catch (e) {
            return Promise.resolve();
          }
        };
      }
      if (typeof OfflineAudioContext !== 'undefined') {
        const originalOfflineClose = OfflineAudioContext.prototype.close;
        if (originalOfflineClose) {
          OfflineAudioContext.prototype.close = function () {
            try {
              if (this.state === 'closed') return Promise.resolve();
              return originalOfflineClose.call(this);
            } catch (e) {
              return Promise.resolve();
            }
          };
        }
      }
    } catch (e) {}
  }, profile.audio);
}
```

## Что изменилось

1. **Внешний try/catch** — если что-то ломается в подмене getChannelData, всегда возвращаем оригинал
2. **Проверка `this.state === 'closed'`** перед вызовом `close()` — главное исправление
3. **`AudioContext.prototype.close`** теперь оборачивается в безопасную обёртку — двойной close() просто возвращает уже завершённый Promise
4. **OfflineAudioContext** тоже защищён (его использует CreepJS для fingerprint)

## После замены

Перезапустите Electron полностью (Ctrl+C → `npm run electron:dev`).
```
```
