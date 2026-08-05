import { логгер } from '../utils/logger';
import type { ОтветВоркера, СообщениеВоркера } from './physics.worker';
import type { ТелоДляВзрыва, Точка } from '../utils/physics-math';

type Ожидание = {
  resolve: (ответ: ОтветВоркера) => void;
  reject: (ошибка: Error) => void;
};

export type ЗапросВоркера =
  | {
      тип: 'взрыв';
      эпицентр: Точка;
      тела: ТелоДляВзрыва[];
      сила: number;
      радиус: number;
    }
  | {
      тип: 'частицы';
      центр: Точка;
      количество: number;
      разброс: number;
    };

/**
 * Обёртка над Web Worker для расчётов физики.
 */
export class ФизическийВоркер {
  private воркер: Worker | null = null;
  private ожидания = new Map<string, Ожидание>();
  private счётчик = 0;

  запустить(): void {
    if (this.воркер) {
      return;
    }

    try {
      this.воркер = new Worker(new URL('./physics.worker.ts', import.meta.url), {
        type: 'module',
      });
      this.воркер.onmessage = (событие: MessageEvent<ОтветВоркера>) => {
        const ответ = событие.data;
        const ожидание = this.ожидания.get(ответ.id);
        if (!ожидание) {
          return;
        }
        this.ожидания.delete(ответ.id);
        if (ответ.тип === 'ошибка') {
          ожидание.reject(new Error(ответ.сообщение));
        } else {
          ожидание.resolve(ответ);
        }
      };
      this.воркер.onerror = (событие) => {
        логгер.ошибка('Сбой Web Worker', событие.message);
      };
      логгер.инфо('Физический воркер запущен');
    } catch (ошибка) {
      логгер.предупреждение('Web Worker недоступен, расчёты пойдут в основном потоке', ошибка);
      this.воркер = null;
    }
  }

  async отправить(сообщение: ЗапросВоркера): Promise<ОтветВоркера> {
    this.запустить();
    const id = `з-${++this.счётчик}`;

    if (!this.воркер) {
      const { рассчитатьИмпульсыВзрыва, рассчитатьПозицииЧастиц } = await import(
        '../utils/physics-math'
      );
      if (сообщение.тип === 'взрыв') {
        return {
          тип: 'взрыв',
          id,
          импульсы: рассчитатьИмпульсыВзрыва(
            сообщение.эпицентр,
            сообщение.тела,
            сообщение.сила,
            сообщение.радиус,
          ),
        };
      }
      return {
        тип: 'частицы',
        id,
        точки: рассчитатьПозицииЧастиц(сообщение.центр, сообщение.количество, сообщение.разброс),
      };
    }

    const полный = { ...сообщение, id } as СообщениеВоркера;

    return new Promise<ОтветВоркера>((resolve, reject) => {
      this.ожидания.set(id, { resolve, reject });
      this.воркер?.postMessage(полный);
      window.setTimeout(() => {
        if (this.ожидания.has(id)) {
          this.ожидания.delete(id);
          reject(new Error('Превышено время ожидания расчёта физики.'));
        }
      }, 5000);
    });
  }

  остановить(): void {
    this.воркер?.terminate();
    this.воркер = null;
    for (const [, ожидание] of this.ожидания) {
      ожидание.reject(new Error('Воркер остановлен.'));
    }
    this.ожидания.clear();
  }
}
