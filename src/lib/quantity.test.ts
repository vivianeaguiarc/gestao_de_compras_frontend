import { describe, expect, it } from 'vitest';

import { formatQuantity, parseQuantityInput } from './quantity';

describe('parseQuantityInput', () => {
  it.each([
    ['2', '2'],
    ['0,437', '0.437'],
    [' 1,5 ', '1.5'],
    ['007', '7'],
  ])('converte "%s" para "%s"', (text, expected) => {
    expect(parseQuantityInput(text)).toBe(expected);
  });

  it.each(['', 'abc', '-1', '1.234', '0,4375', ',5', '1234567890'])(
    'recusa "%s"',
    (text) => {
      expect(parseQuantityInput(text)).toBeNull();
    },
  );
});

describe('formatQuantity', () => {
  it.each([
    ['0.437', '0,437'],
    ['2.000', '2'],
    ['1.500', '1,5'],
    ['10', '10'],
  ])('mostra "%s" como "%s"', (quantity, expected) => {
    expect(formatQuantity(quantity)).toBe(expected);
  });
});
