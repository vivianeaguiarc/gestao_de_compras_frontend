import { describe, expect, it } from 'vitest';

import {
  formatIsoDate,
  monthOf,
  previousMonthOf,
  todayIso,
  weekOf,
} from './dates';

describe('todayIso', () => {
  it('usa o dia de Brasília, mesmo quando em UTC já é o dia seguinte', () => {
    // 23h de 18/12 em Brasília (UTC-3).
    expect(todayIso(new Date('2026-12-19T02:00:00Z'))).toBe('2026-12-18');
  });
});

describe('formatIsoDate', () => {
  it('mostra o dia sem mudar de data', () => {
    expect(formatIsoDate('2026-12-18')).toBe('18/12/2026');
  });
});

describe('weekOf', () => {
  it('começa na segunda e termina no domingo', () => {
    // 23/12/2026 é uma quarta-feira.
    expect(weekOf('2026-12-23')).toEqual({
      from: '2026-12-21',
      to: '2026-12-27',
    });
  });

  it('põe o domingo no fim da semana, e não no começo', () => {
    expect(weekOf('2026-12-27')).toEqual({
      from: '2026-12-21',
      to: '2026-12-27',
    });
  });

  it('atravessa a virada do ano', () => {
    expect(weekOf('2027-01-01')).toEqual({
      from: '2026-12-28',
      to: '2027-01-03',
    });
  });
});

describe('monthOf e previousMonthOf', () => {
  it('cobre o mês inteiro', () => {
    expect(monthOf('2026-12-23')).toEqual({
      from: '2026-12-01',
      to: '2026-12-31',
    });
  });

  it('conhece fevereiro de ano bissexto', () => {
    expect(monthOf('2028-02-10')).toEqual({
      from: '2028-02-01',
      to: '2028-02-29',
    });
  });

  it('volta para dezembro do ano anterior em janeiro', () => {
    expect(previousMonthOf('2027-01-15')).toEqual({
      from: '2026-12-01',
      to: '2026-12-31',
    });
  });
});
