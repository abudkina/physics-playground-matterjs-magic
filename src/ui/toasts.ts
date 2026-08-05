import { текстОшибки } from '../utils/errors';
import { логгер } from '../utils/logger';

/**
 * Всплывающие уведомления на русском.
 */
export class Тосты {
  private корень: HTMLElement;
  private таймеры = new Map<HTMLElement, number>();

  constructor(родитель: HTMLElement) {
    this.корень = document.createElement('div');
    this.корень.className = 'тосты';
    this.корень.setAttribute('aria-live', 'polite');
    this.корень.setAttribute('aria-relevant', 'additions');
    родитель.appendChild(this.корень);
  }

  успех(текст: string): void {
    this.показать(текст, 'успех');
  }

  ошибка(ошибка: unknown): void {
    const текст = текстОшибки(ошибка);
    логгер.ошибка(текст, ошибка);
    this.показать(текст, 'ошибка');
  }

  инфо(текст: string): void {
    this.показать(текст, 'инфо');
  }

  private показать(текст: string, тип: 'успех' | 'ошибка' | 'инфо'): void {
    const элемент = document.createElement('div');
    элемент.className = `тост тост--${тип}`;
    элемент.setAttribute('role', тип === 'ошибка' ? 'alert' : 'status');
    элемент.textContent = текст;
    this.корень.appendChild(элемент);

    const таймер = window.setTimeout(() => {
      элемент.classList.add('тост--уход');
      window.setTimeout(() => элемент.remove(), 280);
      this.таймеры.delete(элемент);
    }, тип === 'ошибка' ? 4500 : 2800);

    this.таймеры.set(элемент, таймер);
  }

  уничтожить(): void {
    for (const таймер of this.таймеры.values()) {
      window.clearTimeout(таймер);
    }
    this.таймеры.clear();
    this.корень.remove();
  }
}
