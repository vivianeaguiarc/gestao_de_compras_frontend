import { describe, expect, it } from 'vitest';

import { formatDate } from './format';

describe('formatDate', () => {
  it('mostra a data no formato brasileiro', () => {
    expect(formatDate('2026-12-17T15:00:00.000Z')).toBe('17/12/2026');
  });

  it('usa o horário de Brasília, e não o UTC', () => {
    // 01:30 de 18/12 em UTC ainda é 22:30 de 17/12 em São Paulo (UTC-3).
    expect(formatDate('2026-12-18T01:30:00.000Z')).toBe('17/12/2026');
  });
});
