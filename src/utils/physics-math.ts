/**
 * Чистые функции для расчёта импульсов взрыва (можно считать в воркере).
 */
export interface Точка {
  x: number;
  y: number;
}

export interface ТелоДляВзрыва {
  id: number;
  x: number;
  y: number;
  масса: number;
}

export interface ИмпульсВзрыва {
  id: number;
  fx: number;
  fy: number;
}

export function рассчитатьИмпульсыВзрыва(
  эпицентр: Точка,
  тела: ТелоДляВзрыва[],
  сила: number,
  радиус: number,
): ИмпульсВзрыва[] {
  if (!Number.isFinite(сила) || сила <= 0) {
    throw new Error('Сила взрыва должна быть положительным числом.');
  }
  if (!Number.isFinite(радиус) || радиус <= 0) {
    throw new Error('Радиус взрыва должен быть положительным числом.');
  }

  const результат: ИмпульсВзрыва[] = [];

  for (const тело of тела) {
    const dx = тело.x - эпицентр.x;
    const dy = тело.y - эпицентр.y;
    const расстояние = Math.hypot(dx, dy);

    if (расстояние > радиус || расстояние === 0) {
      continue;
    }

    const затухание = 1 - расстояние / радиус;
    const нормализованнаяМасса = Math.max(тело.масса, 0.1);
    const мощность = (сила * затухание) / нормализованнаяМасса;
    const nx = dx / расстояние;
    const ny = dy / расстояние;

    результат.push({
      id: тело.id,
      fx: nx * мощность,
      fy: ny * мощность,
    });
  }

  return результат;
}

export function рассчитатьПозицииЧастиц(
  центр: Точка,
  количество: number,
  разброс: number,
): Точка[] {
  if (!Number.isFinite(количество) || количество < 1) {
    throw new Error('Количество частиц должно быть не меньше 1.');
  }
  if (!Number.isFinite(разброс) || разброс < 0) {
    throw new Error('Разброс частиц не может быть отрицательным.');
  }

  const точки: Точка[] = [];
  const n = Math.min(Math.floor(количество), 200);

  for (let i = 0; i < n; i += 1) {
    const угол = (Math.PI * 2 * i) / n + (i % 3) * 0.17;
    const r = (разброс * (0.35 + (i % 5) * 0.13)) % (разброс + 0.001);
    точки.push({
      x: центр.x + Math.cos(угол) * r,
      y: центр.y + Math.sin(угол) * r,
    });
  }

  return точки;
}

export function рассчитатьСкоростьБроска(
  старт: Точка,
  конец: Точка,
  множитель = 0.08,
): Точка {
  return {
    x: (старт.x - конец.x) * множитель,
    y: (старт.y - конец.y) * множитель,
  };
}
