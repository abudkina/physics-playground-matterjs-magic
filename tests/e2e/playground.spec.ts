import { expect, test } from '@playwright/test';

test.describe('Критические сценарии песочницы', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('banner').getByText('Физическая Песочница')).toBeVisible();
  });

  test('интерфейс на русском и кнопки инструментов работают', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Кинуть шар' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Нарисовать платформу' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Взорвать' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Жидкость' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Рэгдолл' })).toBeVisible();

    await page.getByRole('button', { name: 'Взорвать' }).click();
    await expect(page.getByRole('button', { name: 'Взорвать' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.locator('#статус')).toContainText('взрыв');
  });

  test('переключение гравитации', async ({ page }) => {
    await page.getByRole('radio', { name: 'Луна' }).click();
    await expect(page.getByRole('radio', { name: 'Луна' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await expect(page.locator('#статус')).toContainText('луна');
  });

  test('валидация числа частиц', async ({ page }) => {
    const поле = page.locator('#поле-частицы');
    await поле.fill('5');
    await поле.blur();
    const сообщение = await поле.evaluate((эл: HTMLInputElement) => эл.validationMessage);
    expect(сообщение.length).toBeGreaterThan(0);
  });

  test('переворот включает aria-pressed', async ({ page }) => {
    const кнопка = page.getByRole('button', { name: 'Перевернуть гравитацию в потолок' });
    await кнопка.click();
    await expect(кнопка).toHaveAttribute('aria-pressed', 'true');
  });

  test('очистка и сброс сцены', async ({ page }) => {
    await page.getByRole('button', { name: 'Удалить все динамические объекты' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Объекты удалены' }).or(page.getByText('Объекты удалены').first())).toBeVisible();
    await page.getByRole('button', { name: 'Сбросить сцену' }).click();
    await expect(page.locator('#статус')).toContainText('Сцена сброшена');
  });

  test('меню уровней загружает домино и верёвки', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Меню уровней' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Сбросить сцену' })).toBeVisible();

    await page.getByRole('option', { name: 'Уровень: Верёвки' }).click();
    await expect(page.getByRole('option', { name: 'Уровень: Верёвки' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.locator('#статус')).toContainText('Верёвки');
    await expect(page.locator('.тост').filter({ hasText: 'Загружен уровень' })).toBeVisible();

    await page.getByRole('option', { name: 'Уровень: Домино' }).click();
    await expect(page.getByRole('option', { name: 'Уровень: Домино' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.locator('#статус')).toContainText('Домино');
  });

  test('жест на сцене создаёт шар', async ({ page }) => {
    const холст = page.locator('#сцена');
    await expect(холст).toBeVisible();

    await page.getByRole('button', { name: 'Кинуть шар' }).click();

    await холст.evaluate((элемент) => {
      const прямоугольник = элемент.getBoundingClientRect();
      const создать = (тип: string, nx: number, ny: number, кнопки: number) =>
        new PointerEvent(тип, {
          bubbles: true,
          cancelable: true,
          clientX: прямоугольник.left + прямоугольник.width * nx,
          clientY: прямоугольник.top + прямоугольник.height * ny,
          pointerId: 1,
          pointerType: 'mouse',
          button: 0,
          buttons: кнопки,
        });

      элемент.dispatchEvent(создать('pointerdown', 0.4, 0.3, 1));
      элемент.dispatchEvent(создать('pointerup', 0.55, 0.45, 0));
    });

    await expect(page.locator('#статус')).toContainText('Шар брошен', { timeout: 8000 });
  });

  test('мобильная ширина 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await expect(page.getByText('Физическая Песочница')).toBeVisible();
    await expect(page.locator('#сцена')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Кинуть шар' })).toBeVisible();
  });
});
