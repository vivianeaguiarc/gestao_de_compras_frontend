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
  deactivateProduct,
  deleteProduct,
  reactivateProduct,
  type Product,
} from '@/services/products.service';

import { ProductFormDialog } from './product-form-dialog';
import { productLabel } from './product-label';

type ProductActionsProps = {
  product: Product;
  catalog: Product[];
  onUpdated: (product: Product, notice: string) => void;
  onDeleted: (product: Product, notice: string) => void;
};

// Menu de ações de um produto, para quem o cadastrou e para o Admin.
export function ProductActions({
  product,
  catalog,
  onUpdated,
  onDeleted,
}: ProductActionsProps) {
  const [dialog, setDialog] = useState<'edit' | 'toggle' | 'delete' | null>(
    null,
  );
  const label = productLabel(product);
  const deactivating = product.isActive;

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

      <ProductFormDialog
        product={product}
        catalog={catalog}
        open={dialog === 'edit'}
        onOpenChange={(open) => setDialog(open ? 'edit' : null)}
        onSaved={(saved) =>
          onUpdated(saved, `${productLabel(saved)}: alterações salvas.`)
        }
      />
      <ConfirmDialog
        open={dialog === 'toggle'}
        onOpenChange={(open) => setDialog(open ? 'toggle' : null)}
        title={deactivating ? 'Desativar produto?' : 'Reativar produto?'}
        description={
          deactivating
            ? `${label} sai da lista, mas continua guardado, e você pode reativar depois. Use para um produto que deixou de comprar.`
            : `${label} volta a aparecer na lista.`
        }
        confirmLabel={deactivating ? 'Desativar' : 'Reativar'}
        pendingLabel={deactivating ? 'Desativando...' : 'Reativando...'}
        onConfirm={() =>
          deactivating
            ? deactivateProduct(product.id)
            : reactivateProduct(product.id)
        }
        onDone={(updated) =>
          onUpdated(
            updated,
            `${label}: produto ${deactivating ? 'desativado' : 'reativado'}.`,
          )
        }
      />
      <ConfirmDialog
        open={dialog === 'delete'}
        onOpenChange={(open) => setDialog(open ? 'delete' : null)}
        title="Excluir produto?"
        description={`${label} será apagado do catálogo, e não dá para desfazer. Use para um cadastro feito por engano.`}
        confirmLabel="Excluir"
        pendingLabel="Excluindo..."
        destructive
        onConfirm={() => deleteProduct(product.id)}
        onDone={() => onDeleted(product, `${label}: produto excluído.`)}
      />
    </>
  );
}
