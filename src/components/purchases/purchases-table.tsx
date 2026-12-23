import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatIsoDate } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { cn } from '@/lib/utils';
import type { PurchaseSummary } from '@/services/purchases.service';

import { PurchaseActions } from './purchase-actions';

// "Sem itens" diz que a compra foi registrada só com o total: ela entra nos
// gastos, mas não na comparação de preços.
function itemsLabel(count: number): string {
  if (count === 0) return 'Sem itens';
  return count === 1 ? '1 item' : `${count} itens`;
}

function ItemsCell({ count }: { count: number }) {
  return (
    <span className={cn(count === 0 && 'text-muted-foreground')}>
      {itemsLabel(count)}
    </span>
  );
}

// Só a compra cancelada ganha marca; ativa é o normal e não precisa de aviso.
function CanceledBadge({ purchase }: { purchase: PurchaseSummary }) {
  if (purchase.status !== 'CANCELED') return null;

  return (
    <Badge variant="outline" className="font-normal text-muted-foreground">
      Cancelada
    </Badge>
  );
}

// O valor de uma compra cancelada fica riscado: ela não entra nos gastos.
function Amount({ purchase }: { purchase: PurchaseSummary }) {
  const canceled = purchase.status === 'CANCELED';
  return (
    <span
      className={cn(
        'font-medium tabular-nums',
        canceled && 'text-muted-foreground line-through',
      )}
    >
      {formatMoney(purchase.totalAmount)}
    </span>
  );
}

type PurchasesTableProps = {
  purchases: PurchaseSummary[];
  // Define em quais compras o menu de ações aparece.
  canChange: (purchase: PurchaseSummary) => boolean;
  onPurchaseUpdated: (purchase: PurchaseSummary) => void;
  onPurchaseDeleted: (purchase: PurchaseSummary) => void;
};

export function PurchasesTable({
  purchases,
  canChange,
  onPurchaseUpdated,
  onPurchaseDeleted,
}: PurchasesTableProps) {
  const actionsFor = (purchase: PurchaseSummary) =>
    canChange(purchase) && (
      <PurchaseActions
        purchase={purchase}
        onUpdated={onPurchaseUpdated}
        onDeleted={onPurchaseDeleted}
      />
    );

  return (
    <>
      <div className="hidden rounded-lg border md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Data</TableHead>
              <TableHead>Supermercado</TableHead>
              <TableHead>Itens</TableHead>
              <TableHead>Registrada por</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Ações</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {purchases.map((purchase) => (
              <TableRow key={purchase.id}>
                <TableCell className="tabular-nums">
                  {formatIsoDate(purchase.purchaseDate)}
                </TableCell>
                <TableCell className="whitespace-normal">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">
                      {purchase.supermarket.name}
                    </span>
                    <CanceledBadge purchase={purchase} />
                  </span>
                </TableCell>
                <TableCell>
                  <ItemsCell count={purchase.itemCount} />
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {purchase.createdBy.name}
                </TableCell>
                <TableCell className="text-right">
                  <Amount purchase={purchase} />
                </TableCell>
                <TableCell className="text-right">
                  {actionsFor(purchase)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ul className="flex flex-col gap-3 md:hidden">
        {purchases.map((purchase) => (
          <li key={purchase.id} className="rounded-lg border p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium break-words">
                  {purchase.supermarket.name}
                </p>
                <p className="text-sm text-muted-foreground tabular-nums">
                  {formatIsoDate(purchase.purchaseDate)} ·{' '}
                  {purchase.createdBy.name}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Amount purchase={purchase} />
                {actionsFor(purchase)}
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2 text-sm">
              <ItemsCell count={purchase.itemCount} />
              <CanceledBadge purchase={purchase} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
