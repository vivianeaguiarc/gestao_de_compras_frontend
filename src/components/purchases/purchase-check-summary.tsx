import { formatMoney } from '@/lib/money';

import type { PurchaseCheck } from './purchase-item';

// Conferência da nota enquanto a pessoa digita (RN-019). Avisa, sem impedir o
// registro.
export function PurchaseCheckSummary({ check }: { check: PurchaseCheck }) {
  const { itemsTotal, calculated, difference } = check;

  return (
    <div className="flex flex-col gap-2 rounded-lg border p-3 text-sm">
      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 tabular-nums">
        <dt>Soma dos itens</dt>
        <dd className="text-right">{formatMoney(itemsTotal)}</dd>
        {calculated !== null && (
          <>
            <dt>Com desconto e acréscimo</dt>
            <dd className="text-right">{formatMoney(calculated)}</dd>
          </>
        )}
      </dl>
      <p role="status">
        {difference === null ? (
          'Preencha o total pago para conferir com a nota.'
        ) : difference === '0.00' ? (
          'Confere com o total pago.'
        ) : (
          <span className="text-amber-800">
            Diferença de {formatMoney(difference.replace('-', ''))}: os itens
            somam {difference.startsWith('-') ? 'menos' : 'mais'} que o total
            pago. Confira a nota; dá para registrar assim mesmo.
          </span>
        )}
      </p>
    </div>
  );
}
