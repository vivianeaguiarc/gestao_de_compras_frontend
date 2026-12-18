'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { fieldErrorsFrom, type FieldErrors } from '@/lib/form-errors';
import { ApiError } from '@/services/api-client';
import { changePassword } from '@/services/auth.service';

import { AuthHeading } from './auth-heading';

const fields = ['currentPassword', 'newPassword', 'confirmPassword'] as const;
type Field = (typeof fields)[number];

export function ChangePasswordForm() {
  const router = useRouter();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<Field>>({});
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Coloca cada erro da API embaixo do campo certo; o que não for de um
  // campo vai para a mensagem geral.
  function showApiError(err: ApiError) {
    // Sem sessão (expirou ou a página foi aberta sem login): volta ao login.
    if (err.status === 401) {
      router.replace('/login');
      return;
    }

    if (err.code === 'INVALID_CURRENT_PASSWORD') {
      setFieldErrors({ currentPassword: err.message });
      return;
    }

    const byField = fieldErrorsFrom(err, fields);

    if (Object.keys(byField).length > 0) {
      setFieldErrors(byField);
    } else {
      setError(err.message);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const currentPassword = String(formData.get('currentPassword') ?? '');
    const newPassword = String(formData.get('newPassword') ?? '');
    const confirmPassword = String(formData.get('confirmPassword') ?? '');

    setFieldErrors({});
    setError(null);

    // A confirmação só existe para evitar erro de digitação: a API não a recebe.
    if (newPassword !== confirmPassword) {
      setFieldErrors({ confirmPassword: 'As senhas não conferem.' });
      return;
    }

    setIsSubmitting(true);

    try {
      await changePassword(currentPassword, newPassword);
      router.replace('/');
    } catch (err) {
      if (err instanceof ApiError) {
        showApiError(err);
      } else {
        setError('Ocorreu um erro inesperado. Tente novamente.');
      }
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <AuthHeading
        title="Troque sua senha"
        description="A senha inicial foi definida pelo administrador. Escolha uma só sua para continuar."
      />

      {/* post: se o navegador enviar o formulário antes de o React assumir a
          página, a senha não vai parar no endereço nem no histórico. */}
      <form
        method="post"
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-5"
      >
        <FormField
          name="currentPassword"
          label="Senha atual"
          type="password"
          autoComplete="current-password"
          required
          maxLength={128}
          error={fieldErrors.currentPassword}
        />
        <FormField
          name="newPassword"
          label="Nova senha"
          type="password"
          autoComplete="new-password"
          required
          minLength={12}
          maxLength={128}
          hint="De 12 a 128 caracteres. Uma frase longa é fácil de lembrar e difícil de adivinhar."
          error={fieldErrors.newPassword}
        />
        <FormField
          name="confirmPassword"
          label="Repita a nova senha"
          type="password"
          autoComplete="new-password"
          required
          maxLength={128}
          error={fieldErrors.confirmPassword}
        />

        {error && (
          <p
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
          >
            {error}
          </p>
        )}

        <Button
          type="submit"
          size="lg"
          className="mt-1 h-10"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Salvando...' : 'Salvar nova senha'}
        </Button>
      </form>
    </>
  );
}
