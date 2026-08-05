import { логгер } from './logger';

/**
 * Рисует вспышку взрыва через OffscreenCanvas (если доступен) и возвращает ImageBitmap.
 */
export async function нарисоватьВспышкуВзрыва(
  размер = 128,
): Promise<ImageBitmap | HTMLCanvasElement> {
  const использоватьOffscreen = typeof OffscreenCanvas !== 'undefined';

  if (использоватьOffscreen) {
    const холст = new OffscreenCanvas(размер, размер);
    const контекст = холст.getContext('2d');
    if (!контекст) {
      throw new Error('Не удалось получить графический контекст для вспышки.');
    }
    нарисоватьГрадиент(контекст, размер);
    try {
      return холст.transferToImageBitmap();
    } catch (ошибка) {
      логгер.предупреждение('Не удалось создать ImageBitmap вспышки', ошибка);
    }
  }

  const запасной = document.createElement('canvas');
  запасной.width = размер;
  запасной.height = размер;
  const контекст = запасной.getContext('2d');
  if (!контекст) {
    throw new Error('Не удалось получить графический контекст для вспышки.');
  }
  нарисоватьГрадиент(контекст, размер);
  return запасной;
}

function нарисоватьГрадиент(
  контекст: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D,
  размер: number,
): void {
  const центр = размер / 2;
  const градиент = контекст.createRadialGradient(центр, центр, 4, центр, центр, центр);
  градиент.addColorStop(0, 'rgba(255, 244, 214, 0.95)');
  градиент.addColorStop(0.35, 'rgba(244, 162, 97, 0.65)');
  градиент.addColorStop(1, 'rgba(244, 162, 97, 0)');
  контекст.fillStyle = градиент;
  контекст.fillRect(0, 0, размер, размер);
}

/**
 * Накладывает вспышку на видимый canvas сцены.
 */
export function показатьВспышкуНаХолсте(
  целевой: HTMLCanvasElement,
  x: number,
  y: number,
  картинка: ImageBitmap | HTMLCanvasElement,
  размер = 160,
): void {
  const контекст = целевой.getContext('2d');
  if (!контекст) {
    логгер.предупреждение('Нет 2D-контекста у холста сцены');
    return;
  }
  контекст.drawImage(картинка, x - размер / 2, y - размер / 2, размер, размер);
}
