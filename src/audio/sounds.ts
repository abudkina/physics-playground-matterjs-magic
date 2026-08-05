import { логгер } from '../utils/logger';

/**
 * Генерация звуков через Web Audio API (без внешних файлов).
 */
export class ЗвуковойДвижок {
  private контекст: AudioContext | null = null;
  private включён = true;

  установитьВключён(значение: boolean): void {
    this.включён = значение;
  }

  включёнЛи(): boolean {
    return this.включён;
  }

  async разблокировать(): Promise<void> {
    try {
      const ctx = this.получитьКонтекст();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
    } catch (ошибка) {
      логгер.предупреждение('Не удалось разблокировать аудио', ошибка);
    }
  }

  /** Смешной звук при перевороте «в потолок» */
  переворот(): void {
    if (!this.включён) return;
    try {
      const ctx = this.получитьКонтекст();
      const сейчас = ctx.currentTime;

      const осц = ctx.createOscillator();
      const усиление = ctx.createGain();
      осц.type = 'sawtooth';
      осц.frequency.setValueAtTime(220, сейчас);
      осц.frequency.exponentialRampToValueAtTime(880, сейчас + 0.12);
      осц.frequency.exponentialRampToValueAtTime(110, сейчас + 0.45);

      усиление.gain.setValueAtTime(0.0001, сейчас);
      усиление.gain.exponentialRampToValueAtTime(0.18, сейчас + 0.04);
      усиление.gain.exponentialRampToValueAtTime(0.0001, сейчас + 0.5);

      осц.connect(усиление);
      усиление.connect(ctx.destination);
      осц.start(сейчас);
      осц.stop(сейчас + 0.52);

      // Второй «бульк»
      const осц2 = ctx.createOscillator();
      const усиление2 = ctx.createGain();
      осц2.type = 'triangle';
      осц2.frequency.setValueAtTime(150, сейчас + 0.2);
      осц2.frequency.linearRampToValueAtTime(60, сейчас + 0.55);
      усиление2.gain.setValueAtTime(0.12, сейчас + 0.2);
      усиление2.gain.exponentialRampToValueAtTime(0.0001, сейчас + 0.6);
      осц2.connect(усиление2);
      усиление2.connect(ctx.destination);
      осц2.start(сейчас + 0.2);
      осц2.stop(сейчас + 0.62);
    } catch (ошибка) {
      логгер.предупреждение('Ошибка воспроизведения звука переворота', ошибка);
    }
  }

  взрыв(): void {
    if (!this.включён) return;
    try {
      const ctx = this.получитьКонтекст();
      const сейчас = ctx.currentTime;
      const буфер = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
      const данные = буфер.getChannelData(0);
      for (let i = 0; i < данные.length; i += 1) {
        данные[i] = (Math.random() * 2 - 1) * (1 - i / данные.length);
      }
      const источник = ctx.createBufferSource();
      источник.buffer = буфер;
      const фильтр = ctx.createBiquadFilter();
      фильтр.type = 'lowpass';
      фильтр.frequency.value = 800;
      const усиление = ctx.createGain();
      усиление.gain.setValueAtTime(0.25, сейчас);
      усиление.gain.exponentialRampToValueAtTime(0.0001, сейчас + 0.3);
      источник.connect(фильтр);
      фильтр.connect(усиление);
      усиление.connect(ctx.destination);
      источник.start(сейчас);
    } catch (ошибка) {
      логгер.предупреждение('Ошибка воспроизведения звука взрыва', ошибка);
    }
  }

  клик(): void {
    if (!this.включён) return;
    try {
      const ctx = this.получитьКонтекст();
      const сейчас = ctx.currentTime;
      const осц = ctx.createOscillator();
      const усиление = ctx.createGain();
      осц.frequency.value = 660;
      усиление.gain.setValueAtTime(0.06, сейчас);
      усиление.gain.exponentialRampToValueAtTime(0.0001, сейчас + 0.08);
      осц.connect(усиление);
      усиление.connect(ctx.destination);
      осц.start(сейчас);
      осц.stop(сейчас + 0.09);
    } catch (ошибка) {
      логгер.предупреждение('Ошибка воспроизведения клика', ошибка);
    }
  }

  private получитьКонтекст(): AudioContext {
    if (!this.контекст) {
      this.контекст = new AudioContext();
    }
    return this.контекст;
  }
}

export const звук = new ЗвуковойДвижок();
