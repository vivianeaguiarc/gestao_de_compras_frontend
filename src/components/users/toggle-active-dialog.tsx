'use client';

import { ConfirmDialog } from '@/components/confirm-dialog';
import {
  deactivateUser,
  reactivateUser,
  type User,
} from '@/services/users.service';

type ToggleActiveDialogProps = {
  user: User;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone: (user: User, notice: string) => void;
};

// Confirmação para desativar ou reativar, conforme a situação atual.
export function ToggleActiveDialog({
  user,
  open,
  onOpenChange,
  onDone,
}: ToggleActiveDialogProps) {
  const deactivating = user.isActive;

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={
        deactivating ? `Desativar ${user.name}?` : `Reativar ${user.name}?`
      }
      description={
        deactivating
          ? 'A pessoa perde o acesso na hora: as sessões abertas são encerradas. As compras e os registros continuam no sistema, e você pode reativar depois.'
          : 'A pessoa volta a entrar no sistema e passa a ocupar uma vaga de usuário comum.'
      }
      confirmLabel={deactivating ? 'Desativar' : 'Reativar'}
      pendingLabel={deactivating ? 'Desativando...' : 'Reativando...'}
      destructive={deactivating}
      onConfirm={() =>
        deactivating ? deactivateUser(user.id) : reactivateUser(user.id)
      }
      onDone={(updated) =>
        onDone(
          updated,
          deactivating
            ? `Acesso de ${user.name} desativado. As sessões abertas foram encerradas.`
            : `Acesso de ${user.name} reativado.`,
        )
      }
    />
  );
}
