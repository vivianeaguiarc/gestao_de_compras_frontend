'use client';

import { ArrowLeftIcon } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { formatIsoDate, todayIso } from '@/lib/dates';
import type { FieldErrors } from '@/lib/form-errors';
import { formatMoney, parseMoneyInput } from '@/lib/money';
import { ApiError } from '@/services/api-client';
import { createPurchase } from '@/services/purchases.service';
import {
  listSupermarkets,
  type Supermarket,
} from '@/services/supermarkets.service';

import {
  errorsFromSave,
  PurchaseFields,
  sortSupermarkets,
  validatePurchase,
  type PurchaseField,
  type PurchaseValues,
} from './purchase-fields';

// Registro só com o que a nota sempre tem: data, supermercado e total (RN-007).
// Depois de salvar, a página fica pronta para a próxima nota.
export function PurchaseQuickForm() {
  const [today] = useState(todayIso);
  const [supermarkets, setSupermarkets] = useState<Supermarket[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const [values, setValues] = useState<PurchaseValues>({
    purchaseDate: today,
    supermarketId: '',
    total: '',
  });
  const [errors, setErrors] = useState<FieldErrors<PurchaseField>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const totalRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;

    listSupermarkets()
      .then((list) => {
        // Uma compra nova só aceita supermercado ativo; a API confere.
        if (active)
          setSupermarkets(sortSupermarkets(list.filter((s) => s.isActive)));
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

    const localErrors = validatePurchase(values);
    setErrors(localErrors);
    if (Object.keys(localErrors).length > 0) return;

    setSaving(true);

    try {
      const purchase = await createPurchase({
        purchaseDate: values.purchaseDate,
        supermarketId: values.supermarketId,
        // Já conferido em validatePurchase.
        totalAmount: parseMoneyInput(values.total) ?? '',
      });
      setSaved(
        `Compra registrada: ${purchase.supermarket.name}, ${formatMoney(purchase.totalAmount)} em ${formatIsoDate(purchase.purchaseDate)}.`,
      );
      // Data e supermercado ficam: a próxima nota costuma ser do mesmo dia.
      setValues((current) => ({ ...current, total: '' }));
      totalRef.current?.focus();
    } catch (err) {
      const result = errorsFromSave(err);
      setErrors(result.errors);
      setFormError(result.formError);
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
          <PurchaseFields
            values={values}
            onChange={setValues}
            errors={errors}
            supermarkets={supermarkets}
            today={today}
            totalRef={totalRef}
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
