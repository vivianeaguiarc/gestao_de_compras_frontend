import { describe, expect, it } from 'vitest';

import { isSameText, matchesSearch } from './search';

describe('isSameText', () => {
  it.each([
    [' TIO  joão ', true],
    ['tio joao', true],
    ['Tio', false],
    ['', false],
  ])('compara "%s" com "Tio João": %s', (text, expected) => {
    expect(isSameText(text, 'Tio João')).toBe(expected);
  });
});

describe('matchesSearch', () => {
  it.each([
    ['acucar', true],
    ['AÇÚCAR', true],
    ['uniao refinado', true],
    ['  ', true],
    ['açúcar mascavo', false],
  ])('busca "%s" em "Açúcar refinado União": %s', (search, expected) => {
    expect(matchesSearch('Açúcar refinado União', search)).toBe(expected);
  });
});
