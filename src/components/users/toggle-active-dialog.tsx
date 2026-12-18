'use client';

import { useState } from 'react';

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/services/api-client';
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
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const deactivating = user.isActive;

  function handleOpenChange(next: boolean) {
    setError(null);
    onOpenChange(next);
  }

  async function handleConfirm() {
    setError(null);
    setIsSubmitting(true);

    try {
      const updated = deactivating
        ? await deactivateUser(user.id)
        : await reactivateUser(user.id);
      onOpenChange(false);
      onDone(
        updated,
        deactivating
          ? `Acesso de ${user.name} desativado. As sessões abertas foram encerradas.`
          : `Acesso de ${user.name} reativado.`,
      );
    } catch (err) {
      // Por exemplo, USER_LIMIT_REACHED ao reativar sem vaga.
      setError(
        err instanceof ApiError
          ? err.message
          : 'Ocorreu um erro inesperado. Tente novamente.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {deactivating
              ? `Desativar ${user.name}?`
              : `Reativar ${user.name}?`}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {deactivating
              ? 'A pessoa perde o acesso na hora: as sessões abertas são encerradas. As compras e os registros continuam no sistema, e você pode reativar depois.'
              : 'A pessoa volta a entrar no sistema e passa a ocupar uma vaga de usuário comum.'}
          </AlertDialogDescription>
        </AlertDialogHeader>

        {error && (
          <p
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
          >
            {error}
          </p>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isSubmitting}>
            Cancelar
          </AlertDialogCancel>
          {/* Botão comum, e não AlertDialogAction, que fecharia o painel antes
              da resposta da API e esconderia um erro. */}
          <Button
            variant={deactivating ? 'destructive' : 'default'}
            disabled={isSubmitting}
            onClick={() => void handleConfirm()}
          >
            {isSubmitting
              ? deactivating
                ? 'Desativando...'
                : 'Reativando...'
              : deactivating
                ? 'Desativar'
                : 'Reativar'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
