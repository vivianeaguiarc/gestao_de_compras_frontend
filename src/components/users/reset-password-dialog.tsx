'use client';

import { useState } from 'react';

import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { fieldErrorsFrom } from '@/lib/form-errors';
import { ApiError } from '@/services/api-client';
import { resetUserPassword, type User } from '@/services/users.service';

type ResetPasswordDialogProps = {
  user: User;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone: (user: User, notice: string) => void;
};

// O Admin define uma nova senha inicial para quem esqueceu a sua.
export function ResetPasswordDialog({
  user,
  open,
  onOpenChange,
  onDone,
}: ResetPasswordDialogProps) {
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleOpenChange(next: boolean) {
    setFieldError(undefined);
    setError(null);
    onOpenChange(next);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const password = String(
      new FormData(event.currentTarget).get('password') ?? '',
    );

    setFieldError(undefined);
    setError(null);
    setIsSubmitting(true);

    try {
      const updated = await resetUserPassword(user.id, password);
      onOpenChange(false);
      onDone(
        updated,
        `Senha de ${user.name} redefinida e sessões abertas encerradas. Passe a nova senha inicial por um canal seguro.`,
      );
    } catch (err) {
      if (err instanceof ApiError) {
        const { password: passwordError } = fieldErrorsFrom(err, [
          'password',
        ] as const);
        if (passwordError) {
          setFieldError(passwordError);
        } else {
          setError(err.message);
        }
      } else {
        setError('Ocorreu um erro inesperado. Tente novamente.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Redefinir senha de {user.name}</DialogTitle>
          <DialogDescription>
            As sessões abertas são encerradas, e a pessoa vai precisar trocar
            esta senha no próximo acesso.
          </DialogDescription>
        </DialogHeader>

        <form
          id="reset-password-form"
          onSubmit={(event) => void handleSubmit(event)}
          className="flex flex-col gap-4"
        >
          <FormField
            name="password"
            label="Nova senha inicial"
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={128}
            hint="De 12 a 128 caracteres. Repasse por um canal seguro."
            error={fieldError}
          />

          {error && (
            <p
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
            >
              {error}
            </p>
          )}
        </form>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="reset-password-form"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Salvando...' : 'Redefinir senha'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
