import { describe, expect, it } from 'vitest';
import { создатьРэгдолла, создатьШар, создатьПлатформу } from '../../src/tools/bodies';

describe('создание тел', () => {
  it('создаёт шар с меткой', () => {
    const шар = создатьШар(100, 100, 20);
    expect(шар.label).toBe('шар');
    expect(шар.circleRadius).toBe(20);
  });

  it('создаёт платформу между точками', () => {
    const платформа = создатьПлатформу(0, 0, 100, 0);
    expect(платформа.label).toBe('платформа');
    expect(платформа.isStatic).toBe(true);
  });

  it('собирает рэгдолла из частей и связей', () => {
    const кукла = создатьРэгдолла(200, 200);
    expect(кукла.тела).toHaveLength(6);
    expect(кукла.связи).toHaveLength(5);
    expect(кукла.тела.some((т) => т.label === 'голова')).toBe(true);
  });
});
