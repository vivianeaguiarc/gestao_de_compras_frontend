'use client';

import { UserPlusIcon } from 'lucide-react';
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
  DialogTrigger,
} from '@/components/ui/dialog';
import { fieldErrorsFrom, type FieldErrors } from '@/lib/form-errors';
import { ApiError } from '@/services/api-client';
import { createUser, type User } from '@/services/users.service';

const fields = ['name', 'email', 'password'] as const;
type Field = (typeof fields)[number];

type CreateUserDialogProps = {
  // Com o limite de usuários atingido, o botão fica desativado.
  disabled?: boolean;
  onCreated: (user: User) => void;
};

export function CreateUserDialog({
  disabled = false,
  onCreated,
}: CreateUserDialogProps) {
  const [open, setOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<Field>>({});
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleOpenChange(next: boolean) {
    setOpen(next);
    // Cada abertura começa limpa; os campos já somem ao fechar o painel.
    setFieldErrors({});
    setError(null);
  }

  function showApiError(err: ApiError) {
    if (err.code === 'EMAIL_ALREADY_IN_USE') {
      setFieldErrors({ email: err.message });
      return;
    }

    const byField = fieldErrorsFrom(err, fields);

    if (Object.keys(byField).length > 0) {
      setFieldErrors(byField);
    } else {
      // Por exemplo, USER_LIMIT_REACHED: outra aba cadastrou alguém antes.
      setError(err.message);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);

    setFieldErrors({});
    setError(null);
    setIsSubmitting(true);

    try {
      const user = await createUser({
        name: String(formData.get('name') ?? ''),
        email: String(formData.get('email') ?? ''),
        password: String(formData.get('password') ?? ''),
      });
      setOpen(false);
      onCreated(user);
    } catch (err) {
      if (err instanceof ApiError) {
        showApiError(err);
      } else {
        setError('Ocorreu um erro inesperado. Tente novamente.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button disabled={disabled}>
          <UserPlusIcon aria-hidden="true" />
          Novo usuário
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Novo usuário</DialogTitle>
          <DialogDescription>
            Defina uma senha inicial. A pessoa vai precisar trocá-la no primeiro
            acesso.
          </DialogDescription>
        </DialogHeader>

        <form
          id="create-user-form"
          onSubmit={(event) => void handleSubmit(event)}
          className="flex flex-col gap-4"
        >
          <FormField
            name="name"
            label="Nome"
            autoComplete="off"
            required
            maxLength={120}
            error={fieldErrors.name}
          />
          <FormField
            name="email"
            label="E-mail"
            type="email"
            autoComplete="off"
            required
            maxLength={254}
            error={fieldErrors.email}
          />
          <FormField
            name="password"
            label="Senha inicial"
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={128}
            hint="De 12 a 128 caracteres. Repasse por um canal seguro."
            error={fieldErrors.password}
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
          <Button type="submit" form="create-user-form" disabled={isSubmitting}>
            {isSubmitting ? 'Cadastrando...' : 'Cadastrar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
