import { FormField } from '@/components/form-field';
import { supermarketLabel } from '@/components/supermarkets/supermarket-label';
import { Label } from '@/components/ui/label';
import { fieldErrorsFrom, type FieldErrors } from '@/lib/form-errors';
import { parseMoneyInput } from '@/lib/money';
import { ApiError } from '@/services/api-client';
import type { Supermarket } from '@/services/supermarkets.service';

export const PURCHASE_FIELDS = [
  'purchaseDate',
  'supermarketId',
  'totalAmount',
] as const;
export type PurchaseField = (typeof PURCHASE_FIELDS)[number];

// O que a pessoa digita; o total fica como texto, com vírgula.
export type PurchaseValues = {
  purchaseDate: string;
  supermarketId: string;
  total: string;
};

// Confere antes de enviar, para a mensagem falar de vírgula, que é o que a
// pessoa digita. A API confere de novo: a regra que vale é a dela.
export function validatePurchase(
  values: PurchaseValues,
): FieldErrors<PurchaseField> {
  const amount = parseMoneyInput(values.total);
  let totalAmount: string | undefined;
  if (amount === null) {
    totalAmount = 'Valor inválido. Use vírgula para os centavos, como 14,38.';
  } else if (/^0+\.00$/.test(amount)) {
    totalAmount = 'Deve ser maior que zero.';
  }

  const errors: FieldErrors<PurchaseField> = {
    purchaseDate: values.purchaseDate ? undefined : 'Informe a data da compra.',
    supermarketId: values.supermarketId ? undefined : 'Escolha o supermercado.',
    totalAmount,
  };
  return Object.values(errors).some(Boolean) ? errors : {};
}

export const sortSupermarkets = (list: Supermarket[]) =>
  [...list].sort((a, b) =>
    supermarketLabel(a).localeCompare(supermarketLabel(b), 'pt-BR'),
  );

const selectClass =
  'h-10 w-full rounded-lg border border-input bg-background px-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm';

type PurchaseFieldsProps = {
  values: PurchaseValues;
  onChange: (values: PurchaseValues) => void;
  errors: FieldErrors<PurchaseField>;
  // Já filtrados e em ordem.
  supermarkets: Supermarket[];
  today: string;
  totalRef?: React.Ref<HTMLInputElement>;
};

// Data, supermercado e total: o mínimo de uma compra (RN-007), usado no
// registro e na edição.
export function PurchaseFields({
  values,
  onChange,
  errors,
  supermarkets,
  today,
  totalRef,
}: PurchaseFieldsProps) {
  const set = (field: keyof PurchaseValues, value: string) =>
    onChange({ ...values, [field]: value });

  return (
    <>
      <FormField
        name="purchaseDate"
        label="Data da compra"
        type="date"
        max={today}
        value={values.purchaseDate}
        onChange={(event) => set('purchaseDate', event.target.value)}
        error={errors.purchaseDate}
        className="h-10 sm:w-48"
      />

      <div className="flex flex-col gap-2">
        <Label htmlFor="supermarketId">Supermercado</Label>
        <select
          id="supermarketId"
          name="supermarketId"
          value={values.supermarketId}
          onChange={(event) => set('supermarketId', event.target.value)}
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
              {supermarket.isActive ? '' : ' (desativado)'}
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
        value={values.total}
        onChange={(event) => set('total', event.target.value)}
        error={errors.totalAmount}
        className="h-10 tabular-nums sm:w-48"
      />
    </>
  );
}

// Separa o erro da API: por campo, quando ela aponta um dos informados; senão,
// a mensagem geral.
export function errorsFromSave<F extends string>(
  err: unknown,
  fields: readonly F[],
): {
  errors: FieldErrors<F>;
  formError: string | null;
} {
  if (!(err instanceof ApiError)) {
    return {
      errors: {},
      formError: 'Ocorreu um erro inesperado. Tente novamente.',
    };
  }
  const errors = fieldErrorsFrom(err, fields);
  return {
    errors,
    formError: Object.keys(errors).length === 0 ? err.message : null,
  };
}
