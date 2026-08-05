import Matter from 'matter-js';

export type IdУровня = 'домино' | 'верёвки';

export interface ОписаниеУровня {
  id: IdУровня;
  название: string;
  описание: string;
}

export interface СодержимоеУровня {
  тела: Matter.Body[];
  связи: Matter.Constraint[];
}

export const СПИСОК_УРОВНЕЙ: readonly ОписаниеУровня[] = [
  {
    id: 'домино',
    название: 'Домино',
    описание: 'Ряд костяшек на платформе — толкните крайнюю',
  },
  {
    id: 'верёвки',
    название: 'Верёвки',
    описание: 'Грузы на верёвках — раскачивайте и сталкивайте',
  },
] as const;

export const УРОВЕНЬ_ПО_УМОЛЧАНИЮ: IdУровня = 'домино';

export function этоIdУровня(значение: unknown): значение is IdУровня {
  return значение === 'домино' || значение === 'верёвки';
}

export function найтиУровень(id: IdУровня): ОписаниеУровня {
  const уровень = СПИСОК_УРОВНЕЙ.find((э) => э.id === id);
  if (!уровень) {
    throw new Error('Неизвестный уровень.');
  }
  return уровень;
}

/**
 * Строит готовую сцену уровня по размерам холста.
 */
export function построитьУровень(
  id: IdУровня,
  ширина: number,
  высота: number,
): СодержимоеУровня {
  if (!Number.isFinite(ширина) || ширина < 200) {
    throw new Error('Ширина сцены слишком мала для уровня.');
  }
  if (!Number.isFinite(высота) || высота < 200) {
    throw new Error('Высота сцены слишком мала для уровня.');
  }

  switch (id) {
    case 'домино':
      return построитьДомино(ширина, высота);
    case 'верёвки':
      return построитьВерёвки(ширина, высота);
    default:
      throw new Error('Неизвестный уровень.');
  }
}

function построитьДомино(ширина: number, высота: number): СодержимоеУровня {
  const базаY = высота - 40;
  const стартX = Math.min(ширина * 0.25, 120);
  const штук = Math.min(12, Math.max(4, Math.floor((ширина - стартX - 40) / 28)));
  const тела: Matter.Body[] = [];

  for (let i = 0; i < штук; i += 1) {
    тела.push(
      Matter.Bodies.rectangle(стартX + i * 28, базаY - 35, 12, 70, {
        chamfer: { radius: 2 },
        friction: 0.6,
        restitution: 0.05,
        density: 0.002,
        render: {
          fillStyle: i % 2 === 0 ? '#f4a261' : '#e76f51',
          strokeStyle: '#0b1c24',
          lineWidth: 1,
        },
        label: 'домино',
      }),
    );
  }

  тела.push(
    Matter.Bodies.rectangle(ширина * 0.55, высота - 18, ширина * 0.7, 16, {
      isStatic: true,
      chamfer: { radius: 4 },
      render: { fillStyle: '#2a9d8f' },
      label: 'основание',
    }),
  );

  return { тела, связи: [] };
}

function построитьВерёвки(ширина: number, высота: number): СодержимоеУровня {
  const тела: Matter.Body[] = [];
  const связи: Matter.Constraint[] = [];
  const потолокY = Math.max(70, высота * 0.14);
  const длина = Math.min(160, высота * 0.32);
  const центры = [0.28, 0.5, 0.72].map((доля) => ширина * доля);
  const цвета = ['#3dd6c6', '#f4a261', '#4cc9f0'];

  for (let i = 0; i < центры.length; i += 1) {
    const x = центры[i] ?? ширина / 2;
    const якорь = Matter.Bodies.circle(x, потолокY, 8, {
      isStatic: true,
      render: { fillStyle: '#e9f1f5' },
      label: 'якорь',
    });

    const груз =
      i === 1
        ? Matter.Bodies.rectangle(x, потолокY + длина, 36, 36, {
            chamfer: { radius: 6 },
            density: 0.0025,
            frictionAir: 0.01,
            restitution: 0.4,
            render: { fillStyle: цвета[i] ?? '#3dd6c6', strokeStyle: '#0b1c24', lineWidth: 2 },
            label: 'груз',
          })
        : Matter.Bodies.circle(x, потолокY + длина, 22, {
            density: 0.002,
            frictionAir: 0.012,
            restitution: 0.55,
            render: { fillStyle: цвета[i] ?? '#3dd6c6', strokeStyle: '#0b1c24', lineWidth: 2 },
            label: 'груз',
          });

    const верёвка = Matter.Constraint.create({
      bodyA: якорь,
      bodyB: груз,
      length: длина,
      stiffness: 0.85,
      damping: 0.05,
      render: {
        visible: true,
        strokeStyle: '#9bb4bf',
        lineWidth: 2,
        type: 'line',
      },
    });

    тела.push(якорь, груз);
    связи.push(верёвка);
  }

  // Небольшая платформа снизу, чтобы грузы могли отскочить
  тела.push(
    Matter.Bodies.rectangle(ширина / 2, высота - 22, ширина * 0.55, 14, {
      isStatic: true,
      chamfer: { radius: 4 },
      render: { fillStyle: '#264653' },
      label: 'основание',
    }),
  );

  return { тела, связи };
}
