import '@fontsource/manrope/500.css';
import '@fontsource/manrope/700.css';
import '@fontsource/manrope/800.css';
import '@fontsource/jetbrains-mono/500.css';
import './styles/main.css';
import { логгер } from './utils/logger';

const корень = document.querySelector<HTMLElement>('#приложение');

if (!корень) {
  document.body.innerHTML =
    '<p role="alert">Не удалось найти корневой элемент приложения. Проверьте разметку.</p>';
  throw new Error('Корневой элемент #приложение не найден');
}

корень.innerHTML = '<p class="панель__статус" role="status">Загрузка песочницы…</p>';

void (async () => {
  try {
    const { Приложение } = await import('./ui/app');
    корень.innerHTML = '';
    const приложение = new Приложение(корень);
    приложение.запустить();

    window.addEventListener('beforeunload', () => {
      приложение.уничтожить();
    });
  } catch (ошибка) {
    логгер.ошибка('Критическая ошибка запуска', ошибка);
    корень.innerHTML =
      '<p class="критическая-ошибка" role="alert">Не удалось запустить песочницу. Обновите страницу.</p>';
  }
})();
