import Matter from 'matter-js';
import { логгер } from '../utils/logger';
import {
  гравитацияСУчётомПереворота,
  type РежимГравитации,
} from '../utils/gravity';
import {
  построитьУровень,
  УРОВЕНЬ_ПО_УМОЛЧАНИЮ,
  type IdУровня,
} from '../levels/levels';

const { Engine, Render, Runner, Bodies, Composite, Mouse, MouseConstraint, Events, Body } =
  Matter;

export type Инструмент = 'шар' | 'платформа' | 'взрыв' | 'жидкость' | 'рэгдолл';

export interface СостояниеСцены {
  ширина: number;
  высота: number;
  инструмент: Инструмент;
  гравитация: РежимГравитации;
  перевёрнуто: boolean;
  количествоЧастиц: number;
  уровень: IdУровня;
}

/**
 * Ядро физической сцены на Matter.js + Canvas.
 */
export class ФизическаяСцена {
  readonly движок: Matter.Engine;
  readonly отрисовка: Matter.Render;
  readonly бегунок: Matter.Runner;
  readonly мир: Matter.World;
  private стены: Matter.Body[] = [];
  private мышь: Matter.Mouse | null = null;
  private ограничениеМыши: Matter.MouseConstraint | null = null;
  private состояние: СостояниеСцены;
  private холст: HTMLCanvasElement;
  private рэгдоллы: Matter.Constraint[] = [];
  private уничтожена = false;

  constructor(контейнер: HTMLElement, начальное: Partial<СостояниеСцены> = {}) {
    const ширина = Math.max(контейнер.clientWidth || 320, 280);
    const высота = Math.max(контейнер.clientHeight || 480, 320);

    this.состояние = {
      ширина,
      высота,
      инструмент: 'шар',
      гравитация: 'вниз',
      перевёрнуто: false,
      количествоЧастиц: 40,
      уровень: УРОВЕНЬ_ПО_УМОЛЧАНИЮ,
      ...начальное,
    };

    this.движок = Engine.create({
      enableSleeping: true,
      gravity: гравитацияСУчётомПереворота(this.состояние.гравитация, this.состояние.перевёрнуто),
    });
    this.мир = this.движок.world;

    this.холст = document.createElement('canvas');
    this.холст.id = 'сцена';
    this.холст.setAttribute('role', 'img');
    this.холст.setAttribute(
      'aria-label',
      'Интерактивная физическая сцена. Управляйте инструментами с панели.',
    );
    контейнер.appendChild(this.холст);

    this.отрисовка = Render.create({
      canvas: this.холст,
      engine: this.движок,
      options: {
        width: ширина,
        height: высота,
        wireframes: false,
        background: 'transparent',
        pixelRatio: Math.min(window.devicePixelRatio || 1, 1.5),
        showAngleIndicator: false,
      },
    });

    this.бегунок = Runner.create();
    this.создатьСтены();
    this.настроитьМышь();
    this.загрузитьУровень(this.состояние.уровень);

    Render.run(this.отрисовка);
    Runner.run(this.бегунок, this.движок);

    document.addEventListener('visibilitychange', this.наВидимость);
    логгер.инфо('Физическая сцена создана', { ширина, высота });
  }

  private наВидимость = (): void => {
    if (document.hidden) {
      Runner.stop(this.бегунок);
      Render.stop(this.отрисовка);
    } else if (!this.уничтожена) {
      Render.run(this.отрисовка);
      Runner.run(this.бегунок, this.движок);
    }
  };

  получитьСостояние(): Readonly<СостояниеСцены> {
    return this.состояние;
  }

  установитьИнструмент(инструмент: Инструмент): void {
    this.состояние.инструмент = инструмент;
    if (this.ограничениеМыши) {
      // В режиме платформы/взрыва отключаем перетаскивание тел мышью
      const перетаскивание = инструмент === 'шар' || инструмент === 'рэгдолл';
      this.ограничениеМыши.collisionFilter.mask = перетаскивание ? 0xffffffff : 0;
    }
  }

  установитьГравитацию(режим: РежимГравитации): void {
    this.состояние.гравитация = режим;
    this.применитьГравитацию();
  }

  установитьПеревёрнуто(значение: boolean): void {
    if (this.состояние.перевёрнуто === значение) {
      return;
    }
    this.состояние.перевёрнуто = значение;
    this.применитьГравитацию();
  }

  установитьКоличествоЧастиц(значение: number): void {
    this.состояние.количествоЧастиц = Math.min(120, Math.max(10, Math.round(значение)));
  }

  применитьГравитацию(): void {
    const вектор = гравитацияСУчётомПереворота(
      this.состояние.гравитация,
      this.состояние.перевёрнуто,
    );
    this.движок.gravity.x = вектор.x;
    this.движок.gravity.y = вектор.y;
  }

  изменитьРазмер(ширина: number, высота: number): void {
    if (ширина < 200 || высота < 200) {
      логгер.предупреждение('Слишком маленький размер сцены', { ширина, высота });
      return;
    }

    this.состояние.ширина = ширина;
    this.состояние.высота = высота;
    this.отрисовка.options.width = ширина;
    this.отрисовка.options.height = высота;
    this.холст.width = Math.floor(ширина * (this.отрисовка.options.pixelRatio || 1));
    this.холст.height = Math.floor(высота * (this.отрисовка.options.pixelRatio || 1));
    this.холст.style.width = `${ширина}px`;
    this.холст.style.height = `${высота}px`;
    Render.setPixelRatio(this.отрисовка, this.отрисовка.options.pixelRatio || 1);

    Composite.remove(this.мир, this.стены);
    this.создатьСтены();

    if (this.мышь) {
      Mouse.setElement(this.мышь, this.холст);
    }
  }

  добавитьТело(тело: Matter.Body | Matter.Body[]): void {
    Composite.add(this.мир, тело);
  }

  добавитьОграничение(ограничение: Matter.Constraint | Matter.Constraint[]): void {
    Composite.add(this.мир, ограничение);
    if (Array.isArray(ограничение)) {
      this.рэгдоллы.push(...ограничение);
    } else {
      this.рэгдоллы.push(ограничение);
    }
  }

  получитьДинамическиеТела(): Matter.Body[] {
    return Composite.allBodies(this.мир).filter((тело) => !тело.isStatic);
  }

  найтиТелоПоId(id: number): Matter.Body | undefined {
    return Composite.get(this.мир, id, 'body') as Matter.Body | undefined;
  }

  применитьИмпульс(тело: Matter.Body, fx: number, fy: number): void {
    Body.applyForce(тело, тело.position, { x: fx, y: fy });
  }

  очиститьДинамику(): void {
    this.очиститьСодержимоеУровня();
    логгер.инфо('Динамические тела очищены');
  }

  загрузитьУровень(id: IdУровня): void {
    this.состояние.уровень = id;
    this.очиститьСодержимоеУровня();
    const содержимое = построитьУровень(id, this.состояние.ширина, this.состояние.высота);
    Composite.add(this.мир, содержимое.тела);
    if (содержимое.связи.length > 0) {
      Composite.add(this.мир, содержимое.связи);
      this.рэгдоллы.push(...содержимое.связи);
    }
    логгер.инфо('Уровень загружен', { id });
  }

  сброситьСцену(): void {
    this.загрузитьУровень(this.состояние.уровень);
  }

  получитьХолст(): HTMLCanvasElement {
    return this.холст;
  }

  получитьКоординатыСобытия(событие: PointerEvent | MouseEvent): { x: number; y: number } {
    const прямоугольник = this.холст.getBoundingClientRect();
    return {
      x: событие.clientX - прямоугольник.left,
      y: событие.clientY - прямоугольник.top,
    };
  }

  подписатьсяНаПослеОбновления(колбэк: () => void): () => void {
    const обработчик = () => колбэк();
    Events.on(this.движок, 'afterUpdate', обработчик);
    return () => Events.off(this.движок, 'afterUpdate', обработчик);
  }

  уничтожить(): void {
    if (this.уничтожена) return;
    this.уничтожена = true;
    document.removeEventListener('visibilitychange', this.наВидимость);
    Runner.stop(this.бегунок);
    Render.stop(this.отрисовка);
    Engine.clear(this.движок);
    if (this.отрисовка.canvas.parentElement) {
      this.отрисовка.canvas.remove();
    }
    логгер.инфо('Физическая сцена уничтожена');
  }

  private создатьСтены(): void {
    const { ширина, высота } = this.состояние;
    const толщина = 60;
    const опции = {
      isStatic: true,
      render: { fillStyle: '#1a3a45' },
      label: 'стена',
      friction: 0.8,
      restitution: 0.1,
    };

    this.стены = [
      Bodies.rectangle(ширина / 2, высота + толщина / 2, ширина + толщина * 2, толщина, {
        ...опции,
        label: 'пол',
      }),
      Bodies.rectangle(ширина / 2, -толщина / 2, ширина + толщина * 2, толщина, {
        ...опции,
        label: 'потолок',
      }),
      Bodies.rectangle(-толщина / 2, высота / 2, толщина, высота + толщина * 2, {
        ...опции,
        label: 'стена-лево',
      }),
      Bodies.rectangle(ширина + толщина / 2, высота / 2, толщина, высота + толщина * 2, {
        ...опции,
        label: 'стена-право',
      }),
    ];
    Composite.add(this.мир, this.стены);
  }

  private настроитьМышь(): void {
    this.мышь = Mouse.create(this.холст);
    this.ограничениеМыши = MouseConstraint.create(this.движок, {
      mouse: this.мышь,
      constraint: {
        stiffness: 0.2,
        render: { visible: false },
      },
    });
    Composite.add(this.мир, this.ограничениеМыши);

    // Отключаем зум колёсиком мыши у Matter Mouse
    try {
      // @ts-expect-error внутренний обработчик Matter
      this.мышь.element.removeEventListener('mousewheel', this.мышь.mousewheel);
      // @ts-expect-error внутренний обработчик Matter
      this.мышь.element.removeEventListener('DOMMouseScroll', this.мышь.mousewheel);
    } catch {
      /* игнорируем */
    }
  }

  /** Удаляет всё, кроме стен и мышиного ограничения */
  private очиститьСодержимоеУровня(): void {
    const меткиСтен = new Set(['стена', 'пол', 'потолок', 'стена-лево', 'стена-право']);
    const тела = Composite.allBodies(this.мир).filter((тело) => !меткиСтен.has(тело.label));
    const связи = Composite.allConstraints(this.мир).filter((связь) => {
      if (!this.ограничениеМыши) return true;
      return связь !== this.ограничениеМыши.constraint;
    });
    if (тела.length) Composite.remove(this.мир, тела);
    if (связи.length) Composite.remove(this.мир, связи);
    this.рэгдоллы = [];
  }
}
