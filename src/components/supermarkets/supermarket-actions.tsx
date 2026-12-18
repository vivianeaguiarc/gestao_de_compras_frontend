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
import {
  deactivateSupermarket,
  deleteSupermarket,
  reactivateSupermarket,
  type Supermarket,
} from '@/services/supermarkets.service';

import { SupermarketFormDialog } from './supermarket-form-dialog';
import { supermarketLabel } from './supermarket-label';

type SupermarketActionsProps = {
  supermarket: Supermarket;
  catalog: Supermarket[];
  onUpdated: (supermarket: Supermarket, notice: string) => void;
  onDeleted: (supermarket: Supermarket, notice: string) => void;
};

// Menu de ações de um supermercado, para quem o cadastrou e para o Admin.
export function SupermarketActions({
  supermarket,
  catalog,
  onUpdated,
  onDeleted,
}: SupermarketActionsProps) {
  const [dialog, setDialog] = useState<'edit' | 'toggle' | 'delete' | null>(
    null,
  );
  const label = supermarketLabel(supermarket);
  const deactivating = supermarket.isActive;

  return (
    <>
      {/* modal={false}: o menu fecha e o painel abre sem disputar o foco. */}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm">
            <MoreHorizontalIcon aria-hidden="true" />
            <span className="sr-only">Ações para {label}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setDialog('edit')}>
            Editar
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setDialog('toggle')}>
            {deactivating ? 'Desativar' : 'Reativar'}
          </DropdownMenuItem>
          {/* Só a exclusão fica em vermelho: é a única que não tem volta. */}
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => setDialog('delete')}
          >
            Excluir
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <SupermarketFormDialog
        supermarket={supermarket}
        catalog={catalog}
        open={dialog === 'edit'}
        onOpenChange={(open) => setDialog(open ? 'edit' : null)}
        onSaved={(saved) =>
          onUpdated(saved, `${supermarketLabel(saved)}: alterações salvas.`)
        }
      />
      <ConfirmDialog
        open={dialog === 'toggle'}
        onOpenChange={(open) => setDialog(open ? 'toggle' : null)}
        title={
          deactivating ? 'Desativar supermercado?' : 'Reativar supermercado?'
        }
        description={
          deactivating
            ? `${label} sai da lista, mas continua guardado, e você pode reativar depois. Use para um lugar onde deixou de comprar.`
            : `${label} volta a aparecer na lista.`
        }
        confirmLabel={deactivating ? 'Desativar' : 'Reativar'}
        pendingLabel={deactivating ? 'Desativando...' : 'Reativando...'}
        onConfirm={() =>
          deactivating
            ? deactivateSupermarket(supermarket.id)
            : reactivateSupermarket(supermarket.id)
        }
        onDone={(updated) =>
          onUpdated(
            updated,
            `${label}: supermercado ${deactivating ? 'desativado' : 'reativado'}.`,
          )
        }
      />
      <ConfirmDialog
        open={dialog === 'delete'}
        onOpenChange={(open) => setDialog(open ? 'delete' : null)}
        title="Excluir supermercado?"
        description={`${label} será apagado da lista, e não dá para desfazer. Use para um cadastro feito por engano.`}
        confirmLabel="Excluir"
        pendingLabel="Excluindo..."
        destructive
        onConfirm={() => deleteSupermarket(supermarket.id)}
        onDone={() =>
          onDeleted(supermarket, `${label}: supermercado excluído.`)
        }
      />
    </>
  );
}
