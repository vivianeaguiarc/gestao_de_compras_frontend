'use client';

import { ArrowLeftIcon } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { FormField } from '@/components/form-field';
import { supermarketLabel } from '@/components/supermarkets/supermarket-label';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { formatIsoDate, todayIso } from '@/lib/dates';
import { fieldErrorsFrom, type FieldErrors } from '@/lib/form-errors';
import { formatMoney, parseMoneyInput } from '@/lib/money';
import { ApiError } from '@/services/api-client';
import { createPurchase } from '@/services/purchases.service';
import {
  listSupermarkets,
  type Supermarket,
} from '@/services/supermarkets.service';

const FIELDS = ['purchaseDate', 'supermarketId', 'totalAmount'] as const;
type Field = (typeof FIELDS)[number];

const selectClass =
  'h-10 w-full rounded-lg border border-input bg-background px-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm';

// Confere o total antes de enviar, para a mensagem falar de vírgula, que é o
// que a pessoa digita. A API confere de novo: a regra que vale é a dela.
function totalError(text: string): string | undefined {
  const amount = parseMoneyInput(text);
  if (amount === null) {
    return 'Valor inválido. Use vírgula para os centavos, como 14,38.';
  }
  if (/^0+\.00$/.test(amount)) return 'Deve ser maior que zero.';
  return undefined;
}

// Registro só com o que a nota sempre tem: data, supermercado e total (RN-007).
// Depois de salvar, a página fica pronta para a próxima nota.
export function PurchaseQuickForm() {
  const [today] = useState(todayIso);
  const [supermarkets, setSupermarkets] = useState<Supermarket[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const [purchaseDate, setPurchaseDate] = useState(today);
  const [supermarketId, setSupermarketId] = useState('');
  const [total, setTotal] = useState('');
  const [errors, setErrors] = useState<FieldErrors<Field>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const totalRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;

    listSupermarkets()
      .then((list) => {
        if (!active) return;
        // Uma compra nova só aceita supermercado ativo; a API confere.
        setSupermarkets(
          list
            .filter((supermarket) => supermarket.isActive)
            .sort((a, b) =>
              supermarketLabel(a).localeCompare(supermarketLabel(b), 'pt-BR'),
            ),
        );
      })
      .catch((err: unknown) => {
        if (!active) return;
        setLoadError(
          err instanceof ApiError
            ? err.message
            : 'Ocorreu um erro inesperado. Tente novamente.',
        );
      });

    return () => {
      active = false;
    };
  }, [attempt]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setSaved(null);

    const localErrors: FieldErrors<Field> = {
      purchaseDate: purchaseDate ? undefined : 'Informe a data da compra.',
      supermarketId: supermarketId ? undefined : 'Escolha o supermercado.',
      totalAmount: totalError(total),
    };
    if (Object.values(localErrors).some(Boolean)) {
      setErrors(localErrors);
      return;
    }

    setErrors({});
    setSaving(true);

    try {
      const purchase = await createPurchase({
        purchaseDate,
        supermarketId,
        // Já conferido em totalError.
        totalAmount: parseMoneyInput(total) ?? '',
      });
      setSaved(
        `Compra registrada: ${purchase.supermarket.name}, ${formatMoney(purchase.totalAmount)} em ${formatIsoDate(purchase.purchaseDate)}.`,
      );
      // Data e supermercado ficam: a próxima nota costuma ser do mesmo dia.
      setTotal('');
      totalRef.current?.focus();
    } catch (err) {
      if (err instanceof ApiError) {
        const byField = fieldErrorsFrom(err, FIELDS);
        setErrors(byField);
        if (Object.keys(byField).length === 0) setFormError(err.message);
      } else {
        setFormError('Ocorreu um erro inesperado. Tente novamente.');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="flex max-w-xl flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Button asChild variant="ghost" className="self-start px-0">
          <Link href="/compras">
            <ArrowLeftIcon aria-hidden="true" />
            Compras
          </Link>
        </Button>
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl font-semibold">
            Registrar compra
          </h1>
          <p className="text-muted-foreground">
            Com a data, o supermercado e o total pago a compra já entra nos
            gastos.
          </p>
        </div>
      </div>

      {loadError && (
        <div className="flex flex-col items-start gap-3">
          <p role="alert" className="text-sm text-destructive">
            {loadError}
          </p>
          <Button
            variant="outline"
            onClick={() => {
              setLoadError(null);
              setAttempt((value) => value + 1);
            }}
          >
            Tentar de novo
          </Button>
        </div>
      )}

      {!loadError && !supermarkets && (
        <p role="status" className="text-sm text-muted-foreground">
          Carregando supermercados...
        </p>
      )}

      {supermarkets?.length === 0 && (
        <p className="text-sm">
          Nenhum supermercado ativo. Antes de registrar a compra,{' '}
          <Link href="/supermercados" className="text-primary underline">
            cadastre o supermercado
          </Link>
          .
        </p>
      )}

      <div role="status">
        {saved && (
          <p className="rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-sm">
            {saved}{' '}
            <Link href="/compras" className="text-primary underline">
              Ver compras
            </Link>
          </p>
        )}
      </div>

      {supermarkets && supermarkets.length > 0 && (
        <form
          noValidate
          onSubmit={handleSubmit}
          className="flex flex-col gap-5"
        >
          <FormField
            name="purchaseDate"
            label="Data da compra"
            type="date"
            max={today}
            value={purchaseDate}
            onChange={(event) => setPurchaseDate(event.target.value)}
            error={errors.purchaseDate}
            className="h-10 sm:w-48"
          />

          <div className="flex flex-col gap-2">
            <Label htmlFor="supermarketId">Supermercado</Label>
            <select
              id="supermarketId"
              name="supermarketId"
              value={supermarketId}
              onChange={(event) => setSupermarketId(event.target.value)}
              aria-invalid={errors.supermarketId ? true : undefined}
              aria-describedby={
                errors.supermarketId ? 'supermarketId-error' : undefined
              }
              className={selectClass}
            >
              <option value="" disabled>
                Escolha o supermercado
              </option>
              {supermarkets.map((supermarket) => (
                <option key={supermarket.id} value={supermarket.id}>
                  {supermarketLabel(supermarket)}
                </option>
              ))}
            </select>
            {errors.supermarketId && (
              <p id="supermarketId-error" className="text-sm text-destructive">
                {errors.supermarketId}
              </p>
            )}
          </div>

          <FormField
            ref={totalRef}
            name="totalAmount"
            label="Total pago (R$)"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0,00"
            hint="O valor final da nota, já com descontos."
            value={total}
            onChange={(event) => setTotal(event.target.value)}
            error={errors.totalAmount}
            className="h-10 tabular-nums sm:w-48"
          />

          {formError && (
            <p role="alert" className="text-sm text-destructive">
              {formError}
            </p>
          )}

          <Button
            type="submit"
            disabled={saving}
            className="h-10 self-start px-4"
          >
            {saving ? 'Salvando...' : 'Registrar compra'}
          </Button>
        </form>
      )}
    </section>
  );
}
