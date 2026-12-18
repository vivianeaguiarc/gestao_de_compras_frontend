import { describe, expect, it } from 'vitest';

import { formatCnpj } from './cnpj';

describe('formatCnpj', () => {
  it.each([
    ['11222333000181', '11.222.333/0001-81'],
    ['12ABC34501DE35', '12.ABC.345/01DE-35'],
    // Fora do tamanho esperado, mostra como veio.
    ['123', '123'],
  ])('%s vira %s', (cnpj, expected) => {
    expect(formatCnpj(cnpj)).toBe(expected);
  });
});
