/**
 * Пользовательские ошибки с русскими сообщениями.
 */
export class ОшибкаПриложения extends Error {
  readonly код: string;

  constructor(сообщение: string, код = 'ОБЩАЯ') {
    super(сообщение);
    this.name = 'ОшибкаПриложения';
    this.код = код;
  }
}

export function текстОшибки(ошибка: unknown, запасной = 'Произошла неизвестная ошибка.'): string {
  if (ошибка instanceof ОшибкаПриложения) {
    return ошибка.message;
  }
  if (ошибка instanceof Error && ошибка.message) {
    return ошибка.message;
  }
  if (typeof ошибка === 'string' && ошибка.trim()) {
    return ошибка;
  }
  return запасной;
}
