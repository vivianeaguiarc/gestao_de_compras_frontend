'use client';

import { PlusIcon } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { useSession } from '@/components/auth/session-provider';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  monthOf,
  previousMonthOf,
  todayIso,
  weekOf,
  type DateRange,
} from '@/lib/dates';
import { cn } from '@/lib/utils';
import { ApiError } from '@/services/api-client';
import {
  listPurchases,
  type PurchasePage,
  type PurchaseSummary,
} from '@/services/purchases.service';

import { purchaseLabel } from './purchase-actions';
import { PurchasesTable } from './purchases-table';

type Period = 'week' | 'month' | 'last-month' | 'custom';

const PERIODS: { value: Period; label: string }[] = [
  { value: 'week', label: 'Esta semana' },
  { value: 'month', label: 'Este mês' },
  { value: 'last-month', label: 'Mês passado' },
  { value: 'custom', label: 'Escolher datas' },
];

// Período escolhido, ou null quando as datas personalizadas ainda não formam
// um intervalo válido.
function rangeFor(
  period: Period,
  today: string,
  custom: Partial<DateRange>,
): DateRange | null {
  switch (period) {
    case 'week':
      return weekOf(today);
    case 'month':
      return monthOf(today);
    case 'last-month':
      return previousMonthOf(today);
    case 'custom':
      return custom.from && custom.to && custom.from <= custom.to
        ? { from: custom.from, to: custom.to }
        : null;
  }
}

const dateInputClass =
  'h-10 w-full rounded-lg border border-input bg-background px-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm';

// A consulta é compartilhada: todo usuário ativo vê as compras de todos
// (RN-013). Cancelar e reativar ficam com quem registrou e com o Admin; a API
// confere a mesma regra.
export function PurchasesView() {
  const { user } = useSession();
  const canChange = (purchase: PurchaseSummary) =>
    user.role === 'ADMIN' || purchase.createdBy.id === user.id;
  // Confirmação da última ação (por exemplo, um cancelamento).
  const [notice, setNotice] = useState<string | null>(null);
  // Calculado uma vez: a tela não muda de semana sozinha à meia-noite.
  const [today] = useState(todayIso);
  const [period, setPeriod] = useState<Period>('week');
  const [custom, setCustom] = useState<Partial<DateRange>>({});
  const [showCanceled, setShowCanceled] = useState(false);
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);

  const range = rangeFor(period, today, custom);
  const from = range?.from;
  const to = range?.to;
  // Identifica a consulta atual. A resposta guarda a chave de quem a pediu:
  // se for de um filtro antigo, a tela continua em "Carregando".
  const requestKey = range
    ? `${range.from}|${range.to}|${showCanceled}|${page}|${attempt}`
    : null;

  const [result, setResult] = useState<{
    key: string;
    data?: PurchasePage;
    error?: string;
  } | null>(null);

  useEffect(() => {
    if (!from || !to || !requestKey) return;
    let active = true;

    listPurchases({
      from,
      to,
      status: showCanceled ? undefined : 'ACTIVE',
      page,
    })
      .then((data) => {
        if (active) setResult({ key: requestKey, data });
      })
      .catch((err: unknown) => {
        if (!active) return;
        setResult({
          key: requestKey,
          error:
            err instanceof ApiError
              ? err.message
              : 'Ocorreu um erro inesperado. Tente novamente.',
        });
      });

    return () => {
      active = false;
    };
  }, [from, to, showCanceled, page, requestKey]);

  const current = result?.key === requestKey ? result : null;
  const data = current?.data;
  const pageCount = data
    ? Math.max(1, Math.ceil(data.total / data.pageSize))
    : 1;

  // Atualiza só a compra alterada, com o que a API devolveu, sem buscar a
  // lista de novo. Se as canceladas estão escondidas, a cancelada sai da tela.
  function handleUpdated(updated: PurchaseSummary) {
    const canceled = updated.status === 'CANCELED';
    const hide = canceled && !showCanceled;

    setResult((previous) => {
      if (!previous?.data) return previous;
      const { purchases, total } = previous.data;
      return {
        ...previous,
        data: {
          ...previous.data,
          purchases: hide
            ? purchases.filter((p) => p.id !== updated.id)
            : purchases.map((p) => (p.id === updated.id ? updated : p)),
          total: hide ? total - 1 : total,
        },
      };
    });
    setNotice(
      canceled
        ? `Compra cancelada: ${purchaseLabel(updated)}. Para desfazer, marque "Mostrar canceladas" e reative.`
        : `Compra reativada: ${purchaseLabel(updated)}.`,
    );
  }

  function handleDeleted(deleted: PurchaseSummary) {
    setResult((previous) => {
      if (!previous?.data) return previous;
      return {
        ...previous,
        data: {
          ...previous.data,
          purchases: previous.data.purchases.filter((p) => p.id !== deleted.id),
          total: previous.data.total - 1,
        },
      };
    });
    setNotice(`Compra excluída: ${purchaseLabel(deleted)}.`);
  }

  // Mudar o filtro volta para a primeira página.
  function changePeriod(next: Period) {
    setPeriod(next);
    setPage(1);
    if (next === 'custom' && range) {
      // Começa com o período que estava na tela, em vez de campos vazios.
      setCustom(range);
    }
  }

  function changeCustom(field: keyof DateRange, value: string) {
    setCustom((dates) => ({ ...dates, [field]: value }));
    setPage(1);
  }

  const customInvalid =
    period === 'custom' &&
    Boolean(custom.from && custom.to && custom.from > custom.to);

  return (
    <section className="flex max-w-5xl flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl font-semibold">Compras</h1>
          <p className="text-muted-foreground">
            O que foi gasto no supermercado, por período.
          </p>
        </div>
        <Button asChild>
          <Link href="/compras/nova">
            <PlusIcon aria-hidden="true" />
            Registrar compra
          </Link>
        </Button>
      </div>

      <div className="flex flex-col gap-4">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-medium">Período</legend>
          <div className="flex flex-wrap gap-2">
            {PERIODS.map((option) => (
              <label
                key={option.value}
                className={cn(
                  'cursor-pointer rounded-full border px-3 py-1.5 text-sm transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50',
                  period === option.value
                    ? 'border-primary bg-primary/10 font-medium text-primary'
                    : 'hover:bg-muted',
                )}
              >
                <input
                  type="radio"
                  name="period"
                  value={option.value}
                  checked={period === option.value}
                  onChange={() => changePeriod(option.value)}
                  className="sr-only"
                />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>

        {period === 'custom' && (
          <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
            <div className="flex flex-col gap-2 sm:w-44">
              <Label htmlFor="period-from">De</Label>
              <input
                id="period-from"
                type="date"
                value={custom.from ?? ''}
                onChange={(event) => changeCustom('from', event.target.value)}
                className={dateInputClass}
              />
            </div>
            <div className="flex flex-col gap-2 sm:w-44">
              <Label htmlFor="period-to">Até</Label>
              <input
                id="period-to"
                type="date"
                value={custom.to ?? ''}
                aria-invalid={customInvalid || undefined}
                aria-describedby={customInvalid ? 'period-error' : undefined}
                onChange={(event) => changeCustom('to', event.target.value)}
                className={dateInputClass}
              />
            </div>
          </div>
        )}
        {customInvalid && (
          <p id="period-error" className="text-sm text-destructive">
            A data final deve ser igual ou posterior à inicial.
          </p>
        )}

        <Label className="font-normal">
          <input
            type="checkbox"
            checked={showCanceled}
            onChange={(event) => {
              setShowCanceled(event.target.checked);
              setPage(1);
            }}
            className="size-4 accent-primary"
          />
          Mostrar canceladas
        </Label>
      </div>

      {current?.error && (
        <div className="flex flex-col items-start gap-3">
          <p role="alert" className="text-sm text-destructive">
            {current.error}
          </p>
          <Button
            variant="outline"
            onClick={() => setAttempt((value) => value + 1)}
          >
            Tentar de novo
          </Button>
        </div>
      )}

      {notice && (
        <p
          role="status"
          className="rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-sm"
        >
          {notice}
        </p>
      )}

      {range && !current && (
        <p role="status" className="text-sm text-muted-foreground">
          Carregando compras...
        </p>
      )}

      {data && data.total === 0 && (
        <p className="text-sm text-muted-foreground">
          Nenhuma compra neste período.
        </p>
      )}

      {data && data.total > 0 && (
        <>
          <p className="text-sm text-muted-foreground">
            {data.total === 1 ? '1 compra' : `${data.total} compras`} no
            período.
          </p>
          <PurchasesTable
            purchases={data.purchases}
            canChange={canChange}
            onPurchaseUpdated={handleUpdated}
            onPurchaseDeleted={handleDeleted}
          />

          {pageCount > 1 && (
            <nav
              aria-label="Páginas"
              className="flex items-center justify-between gap-3"
            >
              <Button
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((value) => value - 1)}
              >
                Anterior
              </Button>
              <span className="text-sm text-muted-foreground">
                Página {page} de {pageCount}
              </span>
              <Button
                variant="outline"
                disabled={page >= pageCount}
                onClick={() => setPage((value) => value + 1)}
              >
                Próxima
              </Button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
