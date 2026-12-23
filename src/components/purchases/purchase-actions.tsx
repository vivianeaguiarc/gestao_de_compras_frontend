'use client';

import { MoreHorizontalIcon } from 'lucide-react';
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
};

// Menu de ações de uma compra, para quem a registrou e para o Admin. A API
// confere a mesma regra.
export function PurchaseActions({ purchase, onUpdated }: PurchaseActionsProps) {
  const [confirming, setConfirming] = useState(false);
  const label = purchaseLabel(purchase);
  const canceling = purchase.status === 'ACTIVE';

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
          <DropdownMenuItem
            variant={canceling ? 'destructive' : 'default'}
            onSelect={() => setConfirming(true)}
          >
            {canceling ? 'Cancelar compra' : 'Reativar compra'}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={canceling ? 'Cancelar esta compra?' : 'Reativar esta compra?'}
        description={
          canceling
            ? `${label}. Ela deixa de contar nos gastos, mas continua guardada: dá para reativar depois, em "Mostrar canceladas".`
            : `${label}. Ela volta a contar nos gastos.`
        }
        confirmLabel={canceling ? 'Cancelar compra' : 'Reativar compra'}
        pendingLabel={canceling ? 'Cancelando...' : 'Reativando...'}
        // A própria ação se chama "Cancelar"; o botão de sair não pode ter o
        // mesmo nome.
        dismissLabel="Voltar"
        destructive={canceling}
        onConfirm={() =>
          canceling
            ? cancelPurchase(purchase.id)
            : reactivatePurchase(purchase.id)
        }
        onDone={onUpdated}
      />
    </>
  );
}
