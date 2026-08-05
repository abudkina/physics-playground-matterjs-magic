import Matter from 'matter-js';
import { рассчитатьСкоростьБроска } from '../utils/physics-math';
import type { ФизическаяСцена } from '../core/scene';

const { Bodies, Body } = Matter;

const ЦВЕТА_ШАРОВ = ['#3dd6c6', '#f4a261', '#e9c46a', '#90be6d', '#4cc9f0', '#f72585'];

export function создатьШар(
  x: number,
  y: number,
  радиус = 22,
  скорость?: { x: number; y: number },
): Matter.Body {
  const цвет = ЦВЕТА_ШАРОВ[Math.floor(Math.random() * ЦВЕТА_ШАРОВ.length)] ?? '#3dd6c6';
  const шар = Bodies.circle(x, y, радиус, {
    restitution: 0.85,
    friction: 0.05,
    frictionAir: 0.01,
    density: 0.0015,
    render: {
      fillStyle: цвет,
      strokeStyle: '#0b1c24',
      lineWidth: 2,
    },
    label: 'шар',
  });

  if (скорость) {
    Body.setVelocity(шар, скорость);
  }

  return шар;
}

export function броситьШар(
  сцена: ФизическаяСцена,
  старт: { x: number; y: number },
  конец: { x: number; y: number },
): Matter.Body {
  const скорость = рассчитатьСкоростьБроска(старт, конец);
  const шар = создатьШар(старт.x, старт.y, 18 + Math.random() * 10, скорость);
  сцена.добавитьТело(шар);
  return шар;
}

export function создатьПлатформу(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): Matter.Body {
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2;
  const длина = Math.max(Math.hypot(x2 - x1, y2 - y1), 24);
  const угол = Math.atan2(y2 - y1, x2 - x1);

  const платформа = Bodies.rectangle(cx, cy, длина, 14, {
    isStatic: true,
    angle: угол,
    chamfer: { radius: 3 },
    friction: 0.9,
    render: {
      fillStyle: '#264653',
      strokeStyle: '#3dd6c6',
      lineWidth: 2,
    },
    label: 'платформа',
  });

  return платформа;
}

export function создатьРэгдолла(x: number, y: number): {
  тела: Matter.Body[];
  связи: Matter.Constraint[];
} {
  const группа = Matter.Body.nextGroup(true);
  const опцииЧасти = {
    collisionFilter: { group: группа },
    friction: 0.4,
    restitution: 0.2,
  };

  const голова = Bodies.circle(x, y - 42, 14, {
    ...опцииЧасти,
    density: 0.001,
    render: { fillStyle: '#ffe8d6' },
    label: 'голова',
  });
  const торс = Bodies.rectangle(x, y, 28, 40, {
    ...опцииЧасти,
    density: 0.002,
    chamfer: { radius: 6 },
    render: { fillStyle: '#3dd6c6' },
    label: 'торс',
  });
  const рукаЛ = Bodies.rectangle(x - 28, y - 6, 36, 10, {
    ...опцииЧасти,
    render: { fillStyle: '#2a9d8f' },
    label: 'рука-л',
  });
  const рукаП = Bodies.rectangle(x + 28, y - 6, 36, 10, {
    ...опцииЧасти,
    render: { fillStyle: '#2a9d8f' },
    label: 'рука-п',
  });
  const ногаЛ = Bodies.rectangle(x - 10, y + 40, 12, 40, {
    ...опцииЧасти,
    render: { fillStyle: '#264653' },
    label: 'нога-л',
  });
  const ногаП = Bodies.rectangle(x + 10, y + 40, 12, 40, {
    ...опцииЧасти,
    render: { fillStyle: '#264653' },
    label: 'нога-п',
  });

  const связать = (
    a: Matter.Body,
    b: Matter.Body,
    ax: number,
    ay: number,
    bx: number,
    by: number,
  ): Matter.Constraint =>
    Matter.Constraint.create({
      bodyA: a,
      bodyB: b,
      pointA: { x: ax, y: ay },
      pointB: { x: bx, y: by },
      stiffness: 0.6,
      damping: 0.1,
      length: 0,
      render: { visible: false },
    });

  const связи = [
    связать(голова, торс, 0, 14, 0, -20),
    связать(торс, рукаЛ, -14, -12, 16, 0),
    связать(торс, рукаП, 14, -12, -16, 0),
    связать(торс, ногаЛ, -8, 20, 0, -18),
    связать(торс, ногаП, 8, 20, 0, -18),
  ];

  return { тела: [голова, торс, рукаЛ, рукаП, ногаЛ, ногаП], связи };
}

export function создатьЧастицыЖидкости(
  точки: { x: number; y: number }[],
): Matter.Body[] {
  return точки.map((точка, индекс) =>
    Bodies.circle(точка.x, точка.y, 5 + (индекс % 3), {
      restitution: 0.05,
      friction: 0.01,
      frictionAir: 0.002,
      density: 0.0008,
      render: {
        fillStyle: индекс % 2 === 0 ? '#4cc9f0' : '#4895ef',
        opacity: 0.85,
      },
      label: 'частица',
    }),
  );
}
