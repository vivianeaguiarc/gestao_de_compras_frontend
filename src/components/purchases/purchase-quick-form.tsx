'use client';

import { ArrowLeftIcon } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { useSessionKeepAlive } from '@/components/auth/use-session-keep-alive';
import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { formatIsoDate, todayIso } from '@/lib/dates';
import type { FieldErrors } from '@/lib/form-errors';
import { formatMoney, parseMoneyInput } from '@/lib/money';
import { ApiError } from '@/services/api-client';
import { listProducts, type Product } from '@/services/products.service';
import {
  createPurchase,
  type PurchaseDetail,
} from '@/services/purchases.service';
import {
  listSupermarkets,
  type Supermarket,
} from '@/services/supermarkets.service';

import { PurchaseCheckSummary } from './purchase-check-summary';
import {
  errorsFromSave,
  PURCHASE_FIELDS,
  PurchaseFields,
  sortSupermarkets,
  validatePurchase,
  type PurchaseValues,
} from './purchase-fields';
import {
  checkPurchase,
  itemErrorsFrom,
  parseAdjustment,
  toItemInput,
  type AdjustmentValues,
  type PurchaseItemDraft,
} from './purchase-item';
import { PurchaseItemDialog } from './purchase-item-dialog';
import { PurchaseItems } from './purchase-items';
import { PurchaseWarnings } from './purchase-warnings';

const FORM_FIELDS = [
  ...PURCHASE_FIELDS,
  'discountAmount',
  'additionAmount',
] as const;
type FormFieldName = (typeof FORM_FIELDS)[number];

const NO_ADJUSTMENTS: AdjustmentValues = { discount: '', addition: '' };

const adjustmentError = (text: string) =>
  parseAdjustment(text) === null
    ? 'Valor inválido. Use vírgula para os centavos, como 14,38.'
    : undefined;

// Data, supermercado e total bastam (RN-007); itens, desconto e acréscimo são
// opcionais. Depois de salvar, a página fica pronta para a próxima nota.
export function PurchaseQuickForm() {
  const [today] = useState(todayIso);
  const [supermarkets, setSupermarkets] = useState<Supermarket[] | null>(null);
  const [catalog, setCatalog] = useState<Product[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const [values, setValues] = useState<PurchaseValues>({
    purchaseDate: today,
    supermarketId: '',
    total: '',
  });
  const [errors, setErrors] = useState<FieldErrors<FormFieldName>>({});
  const [items, setItems] = useState<PurchaseItemDraft[]>([]);
  const [itemErrors, setItemErrors] = useState<Record<number, string>>({});
  const [adjustments, setAdjustments] = useState(NO_ADJUSTMENTS);
  // Painel de item: fechado (null), novo ou com o item em edição.
  const [itemDialog, setItemDialog] = useState<
    PurchaseItemDraft | 'new' | null
  >(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<PurchaseDetail | null>(null);
  const totalRef = useRef<HTMLInputElement>(null);
  const keepSessionAlive = useSessionKeepAlive();

  useEffect(() => {
    let active = true;

    Promise.all([listSupermarkets(), listProducts()])
      .then(([list, products]) => {
        if (!active) return;
        // Uma compra nova só aceita supermercado ativo; a API confere.
        setSupermarkets(sortSupermarkets(list.filter((s) => s.isActive)));
        setCatalog(products);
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

  // A posição dos itens muda: os erros da API deixam de valer.
  function changeItems(next: PurchaseItemDraft[]) {
    setItems(next);
    setItemErrors({});
  }

  function saveItem(item: PurchaseItemDraft) {
    changeItems(
      items.some(({ key }) => key === item.key)
        ? items.map((current) => (current.key === item.key ? item : current))
        : [...items, item],
    );
    setItemDialog(null);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setSaved(null);

    setItemErrors({});

    const localErrors: FieldErrors<FormFieldName> = {
      ...validatePurchase(values),
      discountAmount: adjustmentError(adjustments.discount),
      additionAmount: adjustmentError(adjustments.addition),
    };
    setErrors(localErrors);
    if (Object.values(localErrors).some(Boolean)) return;

    setSaving(true);

    try {
      const purchase = await createPurchase({
        purchaseDate: values.purchaseDate,
        supermarketId: values.supermarketId,
        // Já conferido em validatePurchase.
        totalAmount: parseMoneyInput(values.total) ?? '',
        discountAmount: parseAdjustment(adjustments.discount) ?? undefined,
        additionAmount: parseAdjustment(adjustments.addition) ?? undefined,
        items: items.map(toItemInput),
      });
      setSaved(purchase);
      changeItems([]);
      setAdjustments(NO_ADJUSTMENTS);
      // Data e supermercado ficam: a próxima nota costuma ser do mesmo dia.
      setValues((current) => ({ ...current, total: '' }));
      totalRef.current?.focus();
    } catch (err) {
      const result = errorsFromSave(err, FORM_FIELDS);
      const byItem = itemErrorsFrom(err);
      setErrors(result.errors);
      setItemErrors(byItem);
      setFormError(
        Object.keys(byItem).length > 0
          ? 'Corrija os itens destacados.'
          : result.formError,
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    // onChange aqui recebe também a digitação dos painéis: no React, os eventos
    // seguem a árvore de componentes.
    <section
      onChange={keepSessionAlive}
      className="flex max-w-xl flex-col gap-6"
    >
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
            gastos. Os itens são opcionais.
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
          <div className="flex flex-col gap-2 rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-sm">
            <p>
              Compra registrada: {saved.supermarket.name},{' '}
              {formatMoney(saved.totalAmount)} em{' '}
              {formatIsoDate(saved.purchaseDate)}.{' '}
              <Link href="/compras" className="text-primary underline">
                Ver compras
              </Link>
            </p>
            <PurchaseWarnings warnings={saved.warnings} />
            {saved.warnings.length > 0 && (
              <Link
                href={`/compras/${saved.id}/editar`}
                className="self-start text-primary underline"
              >
                Editar esta compra
              </Link>
            )}
          </div>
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

          <PurchaseItems
            items={items}
            errors={itemErrors}
            onAdd={() => setItemDialog('new')}
            onEdit={setItemDialog}
            onRemove={(item) =>
              changeItems(items.filter(({ key }) => key !== item.key))
            }
          />

          <div className="grid items-start gap-5 sm:grid-cols-2">
            <FormField
              name="discountAmount"
              label="Desconto da nota (R$, opcional)"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0,00"
              value={adjustments.discount}
              onChange={(event) =>
                setAdjustments({ ...adjustments, discount: event.target.value })
              }
              error={errors.discountAmount}
              className="h-10 tabular-nums"
            />
            <FormField
              name="additionAmount"
              label="Acréscimo da nota (R$, opcional)"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0,00"
              value={adjustments.addition}
              onChange={(event) =>
                setAdjustments({ ...adjustments, addition: event.target.value })
              }
              error={errors.additionAmount}
              className="h-10 tabular-nums"
            />
          </div>

          {items.length > 0 && (
            <PurchaseCheckSummary
              check={checkPurchase(items, adjustments, values.total)}
            />
          )}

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

      {itemDialog && (
        <PurchaseItemDialog
          item={itemDialog === 'new' ? undefined : itemDialog}
          catalog={catalog}
          onProductCreated={(product) =>
            setCatalog((current) => [...current, product])
          }
          onClose={() => setItemDialog(null)}
          onSave={saveItem}
        />
      )}
    </section>
  );
}
