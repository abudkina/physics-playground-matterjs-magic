import type { Инструмент } from '../core/scene';
import type { РежимГравитации } from '../utils/gravity';
import { названиеРежимаГравитации } from '../utils/gravity';
import { СПИСОК_УРОВНЕЙ, type IdУровня } from '../levels/levels';

export interface ОбработчикиUI {
  наИнструмент: (инструмент: Инструмент) => void;
  наГравитацию: (режим: РежимГравитации) => void;
  наОчистку: () => void;
  наСброс: () => void;
  наУровень: (id: IdУровня) => void;
  наЗвук: (включён: boolean) => void;
  наЧастицы: (количество: number) => void;
  наПереворот: () => void;
  наИмпорт: (файл: File) => void;
  наЭкспорт: () => void;
}

const ИНСТРУМЕНТЫ: { id: Инструмент; название: string; описание: string }[] = [
  { id: 'шар', название: 'Кинуть шар', описание: 'Потяните и отпустите, чтобы бросить шар' },
  { id: 'платформа', название: 'Нарисовать платформу', описание: 'Проведите линию — появится платформа' },
  { id: 'взрыв', название: 'Взорвать', описание: 'Нажмите, чтобы устроить взрыв' },
  { id: 'жидкость', название: 'Жидкость', описание: 'Добавить облако частиц-жидкости' },
  { id: 'рэгдолл', название: 'Рэгдолл', описание: 'Создать тряпичного человечка' },
];

const ГРАВИТАЦИИ: РежимГравитации[] = ['вниз', 'вверх', 'луна', 'ноль'];

/**
 * Собирает разметку панели управления (весь UI на русском).
 */
export function создатьИнтерфейс(
  корень: HTMLElement,
  начальные: {
    инструмент: Инструмент;
    гравитация: РежимГравитации;
    звукВключён: boolean;
    количествоЧастиц: number;
    уровень: IdУровня;
  },
  обработчики: ОбработчикиUI,
): {
  областьСцены: HTMLElement;
  обновитьСтатус: (текст: string) => void;
  обновитьПереворот: (вкл: boolean) => void;
  обновитьУровень: (id: IdУровня) => void;
} {
  корень.innerHTML = `
    <header class="шапка">
      <div class="шапка__бренд">
        <p class="шапка__имя">Физическая Песочница</p>
        <p class="шапка__подзаголовок">Интерактивная коробка с живой физикой твёрдых тел</p>
      </div>
      <div class="шапка__действия">
        <button type="button" class="кнопка кнопка--призрак" id="кнопка-переворот" aria-label="Перевернуть гравитацию в потолок" aria-pressed="false">
          Переворот
        </button>
        <button type="button" class="кнопка кнопка--призрак" id="кнопка-звук" aria-label="Включить или выключить звук" aria-pressed="${начальные.звукВключён}">
          ${начальные.звукВключён ? 'Звук: вкл' : 'Звук: выкл'}
        </button>
      </div>
    </header>

    <main class="макет">
      <aside class="панель" aria-label="Панель инструментов">
        <section class="панель__блок" aria-labelledby="заголовок-уровни">
          <h2 id="заголовок-уровни" class="панель__заголовок">Меню уровней</h2>
          <div class="панель__группа" role="listbox" aria-label="Готовые сцены" id="группа-уровни"></div>
          <div class="панель__ряд панель__ряд--сброс">
            <button type="button" class="кнопка кнопка--акцент" id="кнопка-сброс" aria-label="Сбросить сцену">
              Сбросить сцену
            </button>
          </div>
        </section>

        <section class="панель__блок" aria-labelledby="заголовок-инструменты">
          <h2 id="заголовок-инструменты" class="панель__заголовок">Инструменты</h2>
          <div class="панель__группа" role="toolbar" aria-label="Выбор инструмента" id="группа-инструменты"></div>
        </section>

        <section class="панель__блок" aria-labelledby="заголовок-гравитация">
          <h2 id="заголовок-гравитация" class="панель__заголовок">Гравитация</h2>
          <div class="панель__группа" role="radiogroup" aria-label="Режим гравитации" id="группа-гравитация"></div>
        </section>

        <section class="панель__блок" aria-labelledby="заголовок-жидкость">
          <h2 id="заголовок-жидкость" class="панель__заголовок">Жидкость</h2>
          <label class="поле" for="поле-частицы">
            <span class="поле__подпись">Число частиц (10–120)</span>
            <input
              id="поле-частицы"
              class="поле__ввод"
              type="number"
              min="10"
              max="120"
              step="5"
              value="${начальные.количествоЧастиц}"
              inputmode="numeric"
              aria-describedby="подсказка-частицы"
            />
          </label>
          <p id="подсказка-частицы" class="поле__подсказка">Больше частиц — гуще «жидкость», но тяжелее для слабых устройств.</p>
        </section>

        <section class="панель__блок" aria-labelledby="заголовок-сцена">
          <h2 id="заголовок-сцена" class="панель__заголовок">Сцена</h2>
          <div class="панель__ряд">
            <button type="button" class="кнопка" id="кнопка-очистить" aria-label="Удалить все динамические объекты">Очистить</button>
            <button type="button" class="кнопка кнопка--вторичная" id="кнопка-экспорт" aria-label="Экспортировать сцену в JSON">Экспорт</button>
            <label class="кнопка кнопка--вторичная кнопка--файл" for="поле-импорт">
              Импорт
              <input id="поле-импорт" type="file" accept="application/json,.json" hidden aria-label="Импортировать сцену из JSON-файла" />
            </label>
          </div>
        </section>

        <p class="панель__статус" id="статус" role="status">Готово к игре</p>
      </aside>

      <section class="сцена-обёртка" aria-label="Область физической сцены">
        <div class="сцена-рамка" id="область-сцены"></div>
        <p class="сцена-подсказка" id="подсказка-сцены">Выберите инструмент и взаимодействуйте со сценой</p>
      </section>
    </main>

    <footer class="подвал">
      <p>Без сервера · данные в локальном хранилище · работает офлайн после загрузки</p>
    </footer>
  `;

  const группаУровни = корень.querySelector('#группа-уровни') as HTMLElement;
  for (const уровень of СПИСОК_УРОВНЕЙ) {
    const кнопка = document.createElement('button');
    кнопка.type = 'button';
    кнопка.className = 'кнопка-уровень';
    кнопка.dataset.уровень = уровень.id;
    кнопка.setAttribute('role', 'option');
    кнопка.setAttribute('aria-selected', String(уровень.id === начальные.уровень));
    кнопка.setAttribute('aria-label', `Уровень: ${уровень.название}`);
    кнопка.title = уровень.описание;
    кнопка.innerHTML = `<span class="кнопка-уровень__имя">${уровень.название}</span><span class="кнопка-уровень__описание">${уровень.описание}</span>`;
    кнопка.addEventListener('click', () => {
      for (const эл of группаУровни.querySelectorAll('[aria-selected]')) {
        эл.setAttribute('aria-selected', 'false');
      }
      кнопка.setAttribute('aria-selected', 'true');
      const подсказка = корень.querySelector('#подсказка-сцены');
      if (подсказка) подсказка.textContent = уровень.описание;
      обработчики.наУровень(уровень.id);
    });
    группаУровни.appendChild(кнопка);
  }

  const группаИнструменты = корень.querySelector('#группа-инструменты') as HTMLElement;
  for (const инструмент of ИНСТРУМЕНТЫ) {
    const кнопка = document.createElement('button');
    кнопка.type = 'button';
    кнопка.className = 'кнопка-инструмент';
    кнопка.dataset.инструмент = инструмент.id;
    кнопка.setAttribute('aria-label', инструмент.название);
    кнопка.setAttribute('aria-pressed', String(инструмент.id === начальные.инструмент));
    кнопка.title = инструмент.описание;
    кнопка.innerHTML = `<span class="кнопка-инструмент__имя">${инструмент.название}</span>`;
    кнопка.addEventListener('click', () => {
      for (const эл of группаИнструменты.querySelectorAll('[aria-pressed]')) {
        эл.setAttribute('aria-pressed', 'false');
      }
      кнопка.setAttribute('aria-pressed', 'true');
      const подсказка = корень.querySelector('#подсказка-сцены');
      if (подсказка) подсказка.textContent = инструмент.описание;
      обработчики.наИнструмент(инструмент.id);
    });
    группаИнструменты.appendChild(кнопка);
  }

  const группаГравитация = корень.querySelector('#группа-гравитация') as HTMLElement;
  for (const режим of ГРАВИТАЦИИ) {
    const кнопка = document.createElement('button');
    кнопка.type = 'button';
    кнопка.className = 'кнопка-гравитация';
    кнопка.dataset.гравитация = режим;
    кнопка.setAttribute('role', 'radio');
    кнопка.setAttribute('aria-checked', String(режим === начальные.гравитация));
    кнопка.setAttribute('aria-label', названиеРежимаГравитации(режим));
    кнопка.textContent = названиеРежимаГравитации(режим);
    кнопка.addEventListener('click', () => {
      for (const эл of группаГравитация.querySelectorAll('[aria-checked]')) {
        эл.setAttribute('aria-checked', 'false');
      }
      кнопка.setAttribute('aria-checked', 'true');
      обработчики.наГравитацию(режим);
    });
    группаГравитация.appendChild(кнопка);
  }

  const полеЧастицы = корень.querySelector('#поле-частицы') as HTMLInputElement;
  полеЧастицы.addEventListener('change', () => {
    const значение = Number(полеЧастицы.value);
    if (!Number.isFinite(значение)) {
      полеЧастицы.setCustomValidity('Введите число от 10 до 120');
      полеЧастицы.reportValidity();
      return;
    }
    if (значение < 10 || значение > 120) {
      полеЧастицы.setCustomValidity('Число частиц должно быть от 10 до 120');
      полеЧастицы.reportValidity();
      return;
    }
    полеЧастицы.setCustomValidity('');
    обработчики.наЧастицы(значение);
  });

  (корень.querySelector('#кнопка-очистить') as HTMLButtonElement).addEventListener('click', () =>
    обработчики.наОчистку(),
  );
  (корень.querySelector('#кнопка-сброс') as HTMLButtonElement).addEventListener('click', () =>
    обработчики.наСброс(),
  );
  (корень.querySelector('#кнопка-экспорт') as HTMLButtonElement).addEventListener('click', () =>
    обработчики.наЭкспорт(),
  );

  const полеИмпорт = корень.querySelector('#поле-импорт') as HTMLInputElement;
  полеИмпорт.addEventListener('change', () => {
    const файл = полеИмпорт.files?.[0];
    if (файл) {
      обработчики.наИмпорт(файл);
    }
    полеИмпорт.value = '';
  });

  const кнопкаЗвук = корень.querySelector('#кнопка-звук') as HTMLButtonElement;
  кнопкаЗвук.addEventListener('click', () => {
    const сейчас = кнопкаЗвук.getAttribute('aria-pressed') === 'true';
    const дальше = !сейчас;
    кнопкаЗвук.setAttribute('aria-pressed', String(дальше));
    кнопкаЗвук.textContent = дальше ? 'Звук: вкл' : 'Звук: выкл';
    обработчики.наЗвук(дальше);
  });

  const кнопкаПереворот = корень.querySelector('#кнопка-переворот') as HTMLButtonElement;
  кнопкаПереворот.addEventListener('click', () => обработчики.наПереворот());

  const областьСцены = корень.querySelector('#область-сцены') as HTMLElement;
  const статус = корень.querySelector('#статус') as HTMLElement;

  return {
    областьСцены,
    обновитьСтатус: (текст: string) => {
      статус.textContent = текст;
    },
    обновитьПереворот: (вкл: boolean) => {
      кнопкаПереворот.setAttribute('aria-pressed', String(вкл));
      document.documentElement.classList.toggle('перевёрнуто', вкл);
    },
    обновитьУровень: (id: IdУровня) => {
      for (const эл of группаУровни.querySelectorAll<HTMLElement>('[data-уровень]')) {
        эл.setAttribute('aria-selected', String(эл.dataset.уровень === id));
      }
    },
  };
}
