import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  КЛЮЧ_ХРАНИЛИЩА,
  НАСТРОЙКИ_ПО_УМОЛЧАНИЮ,
  загрузитьНастройки,
  нормализоватьНастройки,
  проверитьUrl,
  проверитьФайлСцены,
  сохранитьНастройки,
} from '../../src/utils/storage';

describe('хранилище и валидация', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('возвращает настройки по умолчанию', () => {
    expect(загрузитьНастройки()).toEqual(НАСТРОЙКИ_ПО_УМОЛЧАНИЮ);
  });

  it('сохраняет и загружает настройки', () => {
    сохранитьНастройки({
      инструмент: 'взрыв',
      гравитация: 'луна',
      звукВключён: false,
      количествоЧастиц: 55,
      уровень: 'верёвки',
    });
    expect(загрузитьНастройки()).toEqual({
      инструмент: 'взрыв',
      гравитация: 'луна',
      звукВключён: false,
      количествоЧастиц: 55,
      уровень: 'верёвки',
    });
  });

  it('нормализует битые данные', () => {
    const норм = нормализоватьНастройки({
      инструмент: 'хакер',
      гравитация: 123,
      количествоЧастиц: 999,
      звукВключён: 'да',
    });
    expect(норм.инструмент).toBe('шар');
    expect(норм.гравитация).toBe('вниз');
    expect(норм.количествоЧастиц).toBe(120);
    expect(норм.звукВключён).toBe(true);
  });

  it('восстанавливается после битого JSON в LocalStorage', () => {
    localStorage.setItem(КЛЮЧ_ХРАНИЛИЩА, '{не json');
    expect(загрузитьНастройки()).toEqual(НАСТРОЙКИ_ПО_УМОЛЧАНИЮ);
  });

  it('проверяет URL', () => {
    expect(проверитьUrl('').ок).toBe(false);
    expect(проверитьUrl('ftp://x').ок).toBe(false);
    expect(проверитьUrl('не адрес').ок).toBe(false);
    const ок = проверитьUrl('https://пример.рф/сцена.json');
    expect(ок.ок).toBe(true);
  });

  it('проверяет файл сцены', () => {
    const пустой = new File([''], 'сцена.json', { type: 'application/json' });
    Object.defineProperty(пустой, 'size', { value: 0 });
    expect(проверитьФайлСцены(пустой).ок).toBe(false);

    const txt = new File(['hi'], 'сцена.txt', { type: 'text/plain' });
    expect(проверитьФайлСцены(txt).ок).toBe(false);

    const json = new File(['{}'], 'сцена.json', { type: 'application/json' });
    expect(проверитьФайлСцены(json).ок).toBe(true);
  });

  it('отклоняет слишком большой файл', () => {
    const большой = new File(['x'], 'сцена.json', { type: 'application/json' });
    Object.defineProperty(большой, 'size', { value: 1024 * 1024 });
    const результат = проверитьФайлСцены(большой);
    expect(результат.ок).toBe(false);
    if (!результат.ок) {
      expect(результат.ошибка).toMatch(/слишком большой/i);
    }
  });

  it('бросает русскую ошибку при переполнении хранилища', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    expect(() =>
      сохранитьНастройки({
        инструмент: 'шар',
        гравитация: 'вниз',
        звукВключён: true,
        количествоЧастиц: 40,
        уровень: 'домино',
      }),
    ).toThrow(/Не удалось сохранить настройки/);
    spy.mockRestore();
  });
});
