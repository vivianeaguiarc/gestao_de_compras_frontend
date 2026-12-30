import { describe, expect, it } from 'vitest';

import {
  formatMoney,
  isWithinOneCent,
  multiplyMoney,
  parseMoneyInput,
  subtractMoney,
  sumMoney,
  toMoneyInput,
} from './money';

describe('parseMoneyInput', () => {
  it.each([
    ['14,38', '14.38'],
    ['14,3', '14.30'],
    ['14', '14.00'],
    ['0,99', '0.99'],
    ['1.234,56', '1234.56'],
    ['1.234.567', '1234567.00'],
    ['R$ 9,90', '9.90'],
    ['  25,00 ', '25.00'],
    ['007,50', '7.50'],
  ])('converte "%s" para "%s"', (text, expected) => {
    expect(parseMoneyInput(text)).toBe(expected);
  });

  it.each([
    '',
    'abc',
    '-5',
    '10,505',
    '1,2,3',
    '12.5',
    '1.23,45',
    '12345678901',
  ])('recusa "%s"', (text) => {
    expect(parseMoneyInput(text)).toBeNull();
  });
});

describe('formatMoney', () => {
  it.each([
    ['14.38', 'R$ 14,38'],
    ['0.5', 'R$ 0,50'],
    ['1234.00', 'R$ 1.234,00'],
    ['1234567.89', 'R$ 1.234.567,89'],
    ['7', 'R$ 7,00'],
  ])('mostra "%s" como "%s"', (amount, expected) => {
    expect(formatMoney(amount)).toBe(expected);
  });
});

describe('toMoneyInput', () => {
  it('troca o ponto pela vírgula, sem separar milhar', () => {
    expect(toMoneyInput('1234.50')).toBe('1234,50');
    expect(parseMoneyInput(toMoneyInput('1234.50'))).toBe('1234.50');
  });
});

describe('contas com dinheiro', () => {
  it('soma sem erro de ponto flutuante', () => {
    expect(sumMoney(['0.10', '0.20'])).toBe('0.30');
    expect(sumMoney([])).toBe('0.00');
  });

  it('subtrai, inclusive com resultado negativo', () => {
    expect(subtractMoney('10.00', '0.01')).toBe('9.99');
    expect(subtractMoney('1.00', '1.05')).toBe('-0.05');
  });

  it.each([
    ['0.437', '32.90', '14.38'],
    ['2', '5.49', '10.98'],
    ['0.5', '0.01', '0.01'],
    ['0.499', '0.01', '0.00'],
  ])('%s × %s = %s', (quantity, price, expected) => {
    expect(multiplyMoney(quantity, price)).toBe(expected);
  });

  it('tolera 1 centavo de diferença, mas não 2', () => {
    expect(isWithinOneCent('14.37', '14.38')).toBe(true);
    expect(isWithinOneCent('14.38', '14.37')).toBe(true);
    expect(isWithinOneCent('14.36', '14.38')).toBe(false);
  });
});
