import { PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatMoney } from '@/lib/money';
import { formatQuantity } from '@/lib/quantity';

import { itemDiverges, type PurchaseItemDraft } from './purchase-item';

type PurchaseItemsProps = {
  items: PurchaseItemDraft[];
  // Erros da API, pela posição do item na lista.
  errors: Record<number, string>;
  onAdd: () => void;
  onEdit: (item: PurchaseItemDraft) => void;
  onRemove: (item: PurchaseItemDraft) => void;
};

export function PurchaseItems({
  items,
  errors,
  onAdd,
  onEdit,
  onRemove,
}: PurchaseItemsProps) {
  return (
    <section
      aria-labelledby="purchase-items-title"
      className="flex flex-col gap-3"
    >
      <div className="flex flex-col gap-1">
        <h2
          id="purchase-items-title"
          className="font-heading text-lg font-semibold"
        >
          Itens (opcional)
        </h2>
        <p className="text-sm text-muted-foreground">
          São eles que alimentam o histórico e a comparação de preços.
        </p>
      </div>

      {items.length > 0 && (
        <ul
          aria-label="Itens da compra"
          className="flex flex-col divide-y rounded-lg border"
        >
          {items.map((item, index) => (
            <li key={item.key} className="flex items-start gap-2 p-3">
              <div className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
                <p className="font-medium break-words">
                  {item.label}{' '}
                  {!item.productId && <Badge variant="outline">Pendente</Badge>}
                </p>
                <p className="text-muted-foreground tabular-nums">
                  {formatQuantity(item.quantity)} {item.unitOfMeasure} ×{' '}
                  {formatMoney(item.unitPrice)} ={' '}
                  <span className="font-medium text-foreground">
                    {formatMoney(item.totalPrice)}
                  </span>
                </p>
                {itemDiverges(item) && (
                  <p className="text-amber-800">
                    O total é diferente de quantidade × preço.
                  </p>
                )}
                {errors[index] && (
                  <p role="alert" className="text-destructive">
                    {errors[index]}
                  </p>
                )}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Editar item ${item.label}`}
                onClick={() => onEdit(item)}
              >
                <PencilIcon aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Remover item ${item.label}`}
                onClick={() => onRemove(item)}
              >
                <Trash2Icon aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <Button
        type="button"
        variant="outline"
        className="h-10 self-start"
        onClick={onAdd}
      >
        <PlusIcon aria-hidden="true" />
        Adicionar item
      </Button>
    </section>
  );
}
