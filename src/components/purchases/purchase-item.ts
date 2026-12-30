import {
  isWithinOneCent,
  multiplyMoney,
  parseMoneyInput,
  subtractMoney,
  sumMoney,
} from '@/lib/money';
import type { ApiError } from '@/services/api-client';
import type { PurchaseItemInput } from '@/services/purchases.service';

// Item já conferido, no formato da API, com o que a tela precisa a mais.
export type PurchaseItemDraft = PurchaseItemInput & {
  // Identifica a linha na tela enquanto o item não tem id no banco.
  key: string;
  // Nome completo do produto ou, no item pendente, a descrição da nota.
  label: string;
};

let lastItemKey = 0;

// Só precisa ser único nesta página. crypto.randomUUID não serve: ele não
// existe quando o sistema é aberto por HTTP em outro aparelho da rede.
export const newItemKey = () => `item-${++lastItemKey}`;

export const toItemInput = ({
  productId,
  originalDescription,
  quantity,
  unitOfMeasure,
  unitPrice,
  totalPrice,
}: PurchaseItemDraft): PurchaseItemInput => ({
  productId,
  originalDescription,
  quantity,
  unitOfMeasure,
  unitPrice,
  totalPrice,
});

export const itemDiverges = (
  item: Pick<PurchaseItemInput, 'quantity' | 'unitPrice' | 'totalPrice'>,
) =>
  !isWithinOneCent(
    multiplyMoney(item.quantity, item.unitPrice),
    item.totalPrice,
  );

// Desconto e acréscimo como a pessoa digitou. Vazio vale zero.
export type AdjustmentValues = { discount: string; addition: string };

export const parseAdjustment = (text: string) =>
  text.trim() === '' ? '0.00' : parseMoneyInput(text);

export type PurchaseCheck = {
  itemsTotal: string;
  // soma dos itens − desconto + acréscimo; null se um dos ajustes é inválido.
  calculated: string | null;
  // calculado − informado; null enquanto não dá para comparar.
  difference: string | null;
};

// Prévia da conferência da RN-019, para mostrar durante a digitação. A que
// vale é a da API, que refaz a conta ao salvar.
export function checkPurchase(
  items: PurchaseItemDraft[],
  adjustments: AdjustmentValues,
  total: string,
): PurchaseCheck {
  const itemsTotal = sumMoney(items.map((item) => item.totalPrice));
  const discount = parseAdjustment(adjustments.discount);
  const addition = parseAdjustment(adjustments.addition);
  const informed = parseMoneyInput(total);
  const calculated =
    discount !== null && addition !== null
      ? subtractMoney(sumMoney([itemsTotal, addition]), discount)
      : null;

  return {
    itemsTotal,
    calculated,
    difference:
      calculated !== null && informed !== null
        ? subtractMoney(calculated, informed)
        : null,
  };
}

// A API aponta o item pela posição na lista ("items.0.productId").
export function itemErrorsFrom(err: unknown): Record<number, string> {
  const errors: Record<number, string> = {};

  for (const { field, message } of (err as ApiError).details ?? []) {
    const index = /^items\.(\d+)\./.exec(field)?.[1];
    if (index !== undefined) errors[Number(index)] ??= message;
  }

  return errors;
}
