/** Уровни логирования */
export type УровеньЛога = 'отладка' | 'инфо' | 'предупреждение' | 'ошибка';

const ПОРЯДОК: Record<УровеньЛога, number> = {
  отладка: 0,
  инфо: 1,
  предупреждение: 2,
  ошибка: 3,
};

/**
 * Осмысленный логгер без console.log в продакшене.
 * Сообщения пишутся только через этот модуль.
 */
class Логгер {
  private минимальныйУровень: УровеньЛога = 'инфо';
  private буфер: string[] = [];
  private readonly максБуфер = 200;

  установитьУровень(уровень: УровеньЛога): void {
    this.минимальныйУровень = уровень;
  }

  отладка(сообщение: string, данные?: unknown): void {
    this.записать('отладка', сообщение, данные);
  }

  инфо(сообщение: string, данные?: unknown): void {
    this.записать('инфо', сообщение, данные);
  }

  предупреждение(сообщение: string, данные?: unknown): void {
    this.записать('предупреждение', сообщение, данные);
  }

  ошибка(сообщение: string, данные?: unknown): void {
    this.записать('ошибка', сообщение, данные);
  }

  получитьБуфер(): readonly string[] {
    return this.буфер;
  }

  очиститьБуфер(): void {
    this.буфер = [];
  }

  private записать(уровень: УровеньЛога, сообщение: string, данные?: unknown): void {
    if (ПОРЯДОК[уровень] < ПОРЯДОК[this.минимальныйУровень]) {
      return;
    }

    const время = new Date().toISOString();
    const строка =
      данные === undefined
        ? `[${время}] [${уровень}] ${сообщение}`
        : `[${время}] [${уровень}] ${сообщение} | ${this.сериализовать(данные)}`;

    this.буфер.push(строка);
    if (this.буфер.length > this.максБуфер) {
      this.буфер.shift();
    }

    const консоль = this.получитьКонсоль(уровень);
    if (данные === undefined) {
      консоль(строка);
    } else {
      консоль(строка, данные);
    }
  }

  private получитьКонсоль(уровень: УровеньЛога): (...args: unknown[]) => void {
    switch (уровень) {
      case 'ошибка':
        return console.error.bind(console);
      case 'предупреждение':
        return console.warn.bind(console);
      case 'инфо':
        return console.info.bind(console);
      default:
        return console.debug.bind(console);
    }
  }

  private сериализовать(данные: unknown): string {
    try {
      return JSON.stringify(данные);
    } catch {
      return String(данные);
    }
  }
}

export const логгер = new Логгер();

if (import.meta.env?.DEV) {
  логгер.установитьУровень('отладка');
}
