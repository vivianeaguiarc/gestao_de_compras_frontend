'use client';

import { ArrowLeftIcon } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { useSession } from '@/components/auth/session-provider';
import { Button } from '@/components/ui/button';
import { todayIso } from '@/lib/dates';
import type { FieldErrors } from '@/lib/form-errors';
import { parseMoneyInput, toMoneyInput } from '@/lib/money';
import { ApiError } from '@/services/api-client';
import {
  getPurchase,
  toUpdateInput,
  updatePurchase,
  type PurchaseDetail,
} from '@/services/purchases.service';
import {
  listSupermarkets,
  type Supermarket,
} from '@/services/supermarkets.service';

import { purchaseLabel } from './purchase-actions';
import {
  errorsFromSave,
  PurchaseFields,
  sortSupermarkets,
  validatePurchase,
  type PurchaseField,
  type PurchaseValues,
} from './purchase-fields';

type Loaded = { purchase: PurchaseDetail; supermarkets: Supermarket[] };

const valuesOf = (purchase: PurchaseDetail): PurchaseValues => ({
  purchaseDate: purchase.purchaseDate,
  supermarketId: purchase.supermarket.id,
  total: toMoneyInput(purchase.totalAmount),
});

// Edita data, supermercado e total. Itens e pagamentos voltam para a API como
// estavam (toUpdateInput). Só compra ativa: a cancelada precisa ser reativada
// antes, regra que a API também confere.
export function PurchaseEditForm({ id }: { id: string }) {
  const { user } = useSession();
  const [today] = useState(todayIso);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const [values, setValues] = useState<PurchaseValues | null>(null);
  const [errors, setErrors] = useState<FieldErrors<PurchaseField>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<PurchaseDetail | null>(null);

  useEffect(() => {
    let active = true;

    Promise.all([getPurchase(id), listSupermarkets()])
      .then(([purchase, list]) => {
        if (!active) return;
        // O supermercado atual fica na lista mesmo desativado: a API aceita
        // manter o que a compra já tinha.
        const choices = list.filter(
          (s) => s.isActive || s.id === purchase.supermarket.id,
        );
        setLoaded({ purchase, supermarkets: sortSupermarkets(choices) });
        setValues(valuesOf(purchase));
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
  }, [id, attempt]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!loaded || !values) return;
    setFormError(null);
    setSaved(null);

    const localErrors = validatePurchase(values);
    setErrors(localErrors);
    if (Object.keys(localErrors).length > 0) return;

    setSaving(true);

    try {
      const updated = await updatePurchase(
        id,
        toUpdateInput(loaded.purchase, {
          purchaseDate: values.purchaseDate,
          supermarketId: values.supermarketId,
          totalAmount: parseMoneyInput(values.total) ?? '',
        }),
      );
      // A próxima edição parte do que a API gravou.
      setLoaded({ ...loaded, purchase: updated });
      setValues(valuesOf(updated));
      setSaved(updated);
    } catch (err) {
      const result = errorsFromSave(err);
      setErrors(result.errors);
      setFormError(result.formError);
    } finally {
      setSaving(false);
    }
  }

  const purchase = loaded?.purchase;
  const canChange =
    purchase && (user.role === 'ADMIN' || purchase.createdBy.id === user.id);

  return (
    <section className="flex max-w-xl flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Button asChild variant="ghost" className="self-start px-0">
          <Link href="/compras">
            <ArrowLeftIcon aria-hidden="true" />
            Compras
          </Link>
        </Button>
        <h1 className="font-heading text-2xl font-semibold">Editar compra</h1>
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

      {!loadError && !loaded && (
        <p role="status" className="text-sm text-muted-foreground">
          Carregando compra...
        </p>
      )}

      {purchase && !canChange && (
        <p className="text-sm">
          Só quem registrou a compra, ou o Admin, pode editá-la.
        </p>
      )}

      {purchase && canChange && purchase.status === 'CANCELED' && (
        <p className="text-sm">
          Esta compra está cancelada. Para editar, reative-a antes na{' '}
          <Link href="/compras" className="text-primary underline">
            lista de compras
          </Link>
          , em &ldquo;Mostrar canceladas&rdquo;.
        </p>
      )}

      <div role="status">
        {saved && (
          <div className="flex flex-col gap-2 rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-sm">
            <p>
              Alterações salvas: {purchaseLabel(saved)}.{' '}
              <Link href="/compras" className="text-primary underline">
                Ver compras
              </Link>
            </p>
            {/* Divergência não impede salvar (RN-019), mas a pessoa precisa
                saber. */}
            {saved.warnings.map((warning) => (
              <p key={warning.code} className="text-amber-800">
                Atenção: {warning.message}
              </p>
            ))}
          </div>
        )}
      </div>

      {loaded && values && canChange && purchase?.status === 'ACTIVE' && (
        <form
          noValidate
          onSubmit={handleSubmit}
          className="flex flex-col gap-5"
        >
          {purchase.itemCount > 0 && (
            <p className="text-sm text-muted-foreground">
              {purchase.itemCount === 1
                ? 'O item'
                : `Os ${purchase.itemCount} itens`}{' '}
              e os pagamentos desta compra continuam como estão.
            </p>
          )}

          <PurchaseFields
            values={values}
            onChange={setValues}
            errors={errors}
            supermarkets={loaded.supermarkets}
            today={today}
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
            {saving ? 'Salvando...' : 'Salvar alterações'}
          </Button>
        </form>
      )}
    </section>
  );
}
