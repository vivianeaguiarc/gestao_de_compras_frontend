'use client';

import { MoreHorizontalIcon } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { formatIsoDate } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import {
  cancelPurchase,
  deletePurchase,
  reactivatePurchase,
  type PurchaseSummary,
} from '@/services/purchases.service';

// "Mercado Bom, R$ 14,38 em 23/12/2026": o que identifica a compra para quem
// usa, já que ela não tem nome.
export function purchaseLabel(purchase: PurchaseSummary): string {
  return `${purchase.supermarket.name}, ${formatMoney(purchase.totalAmount)} em ${formatIsoDate(purchase.purchaseDate)}`;
}

type PurchaseActionsProps = {
  purchase: PurchaseSummary;
  onUpdated: (purchase: PurchaseSummary) => void;
  onDeleted: (purchase: PurchaseSummary) => void;
};

// Menu de ações de uma compra, para quem a registrou e para o Admin; a API
// confere a mesma regra. Ativa: editar ou cancelar. Cancelada: reativar ou
// excluir de vez. A cancelada não se edita (a API recusa): reativa antes.
export function PurchaseActions({
  purchase,
  onUpdated,
  onDeleted,
}: PurchaseActionsProps) {
  const [dialog, setDialog] = useState<'status' | 'delete' | null>(null);
  const label = purchaseLabel(purchase);
  const active = purchase.status === 'ACTIVE';

  return (
    <>
      {/* modal={false}: o menu fecha e o painel abre sem disputar o foco. */}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm">
            <MoreHorizontalIcon aria-hidden="true" />
            <span className="sr-only">Ações para a compra {label}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {active ? (
            <>
              <DropdownMenuItem asChild>
                <Link
                  href={`/compras/${encodeURIComponent(purchase.id)}/editar`}
                >
                  Editar compra
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => setDialog('status')}
              >
                Cancelar compra
              </DropdownMenuItem>
            </>
          ) : (
            <>
              <DropdownMenuItem onSelect={() => setDialog('status')}>
                Reativar compra
              </DropdownMenuItem>
              {/* Só a exclusão fica em vermelho aqui: é a que não tem volta. */}
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => setDialog('delete')}
              >
                Excluir compra
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={dialog === 'status'}
        onOpenChange={(open) => setDialog(open ? 'status' : null)}
        title={active ? 'Cancelar esta compra?' : 'Reativar esta compra?'}
        description={
          active
            ? `${label}. Ela deixa de contar nos gastos, mas continua guardada: dá para reativar depois, em "Mostrar canceladas".`
            : `${label}. Ela volta a contar nos gastos.`
        }
        confirmLabel={active ? 'Cancelar compra' : 'Reativar compra'}
        pendingLabel={active ? 'Cancelando...' : 'Reativando...'}
        // A própria ação se chama "Cancelar"; o botão de sair não pode ter o
        // mesmo nome.
        dismissLabel="Voltar"
        destructive={active}
        onConfirm={() =>
          active ? cancelPurchase(purchase.id) : reactivatePurchase(purchase.id)
        }
        onDone={onUpdated}
      />
      <ConfirmDialog
        open={dialog === 'delete'}
        onOpenChange={(open) => setDialog(open ? 'delete' : null)}
        title="Excluir esta compra?"
        description={`${label}. Ela será apagada com os itens e os pagamentos, e não dá para desfazer. Use para uma compra registrada por engano.`}
        confirmLabel="Excluir compra"
        pendingLabel="Excluindo..."
        dismissLabel="Voltar"
        destructive
        onConfirm={() => deletePurchase(purchase.id)}
        onDone={() => onDeleted(purchase)}
      />
    </>
  );
}
