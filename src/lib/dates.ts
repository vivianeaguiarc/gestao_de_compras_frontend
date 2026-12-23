// Datas de negócio (a data da compra) são só o dia, "AAAA-MM-DD", sem hora
// nem fuso. Não usar formatDate nelas: new Date("2026-12-18") é meia-noite em
// UTC, que em Brasília ainda é dia 17.

const TIME_ZONE = 'America/Sao_Paulo';

// O formato sueco (sv-SE) já é AAAA-MM-DD.
const isoFormatter = new Intl.DateTimeFormat('sv-SE', { timeZone: TIME_ZONE });

// Hoje no horário de Brasília, e não no fuso de quem abre a tela.
export function todayIso(now: Date = new Date()): string {
  return isoFormatter.format(now);
}

// "2026-12-18" → "18/12/2026", sem passar por Date.
export function formatIsoDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

// As contas usam meia-noite em UTC só como apoio: assim não há horário de
// verão nem fuso para atrapalhar a soma de dias.
const toUtc = (isoDate: string) => new Date(`${isoDate}T00:00:00Z`);
const fromUtc = (date: Date) => date.toISOString().slice(0, 10);

function addDays(isoDate: string, days: number): string {
  const date = toUtc(isoDate);
  date.setUTCDate(date.getUTCDate() + days);
  return fromUtc(date);
}

export type DateRange = { from: string; to: string };

// Semana de segunda a domingo (seção 4.1 do CLAUDE.md da API).
export function weekOf(isoDate: string): DateRange {
  // getUTCDay: 0 = domingo. Domingo é o último dia da semana, não o primeiro.
  const daysSinceMonday = (toUtc(isoDate).getUTCDay() + 6) % 7;
  const from = addDays(isoDate, -daysSinceMonday);
  return { from, to: addDays(from, 6) };
}

export function monthOf(isoDate: string): DateRange {
  const date = toUtc(isoDate);
  const from = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
  // Dia 0 do mês seguinte = último dia deste mês.
  const to = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
  );
  return { from: fromUtc(from), to: fromUtc(to) };
}

export function previousMonthOf(isoDate: string): DateRange {
  const firstDay = monthOf(isoDate).from;
  return monthOf(addDays(firstDay, -1));
}
