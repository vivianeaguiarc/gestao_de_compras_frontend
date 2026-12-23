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

type ConfirmDialogProps<T> = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  // Texto do botão enquanto a API não responde.
  pendingLabel: string;
  // Botão que fecha sem fazer nada. Trocar quando a própria ação se chama
  // "Cancelar" (por exemplo, cancelar uma compra), para não haver dois iguais.
  dismissLabel?: string;
  destructive?: boolean;
  onConfirm: () => Promise<T>;
  // Chamada com a resposta da API, depois de o painel fechar.
  onDone: (result: T) => void;
};

// Confirmação de uma ação na API. Só fecha depois da resposta; um erro aparece
// dentro do painel.
export function ConfirmDialog<T>({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  pendingLabel,
  dismissLabel = 'Cancelar',
  destructive = false,
  onConfirm,
  onDone,
}: ConfirmDialogProps<T>) {
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleOpenChange(next: boolean) {
    setError(null);
    onOpenChange(next);
  }

  async function handleConfirm() {
    setError(null);
    setIsSubmitting(true);

    try {
      const result = await onConfirm();
      onOpenChange(false);
      onDone(result);
    } catch (err) {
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
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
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
            {dismissLabel}
          </AlertDialogCancel>
          {/* Botão comum, e não AlertDialogAction, que fecharia o painel antes
              da resposta da API e esconderia um erro. */}
          <Button
            variant={destructive ? 'destructive' : 'default'}
            disabled={isSubmitting}
            onClick={() => void handleConfirm()}
          >
            {isSubmitting ? pendingLabel : confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
