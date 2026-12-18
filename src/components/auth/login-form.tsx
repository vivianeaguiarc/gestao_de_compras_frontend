'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { FormField } from '@/components/form-field';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/services/api-client';
import { login } from '@/services/auth.service';

import { AuthHeading } from './auth-heading';

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    // Os campos não ficam no estado do React: lemos os valores só no envio,
    // e a senha não fica guardada em memória entre renderizações.
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get('email') ?? '');
    const password = String(formData.get('password') ?? '');

    setError(null);
    setIsSubmitting(true);

    try {
      const user = await login(email, password);
      // replace: o botão "voltar" não retorna para o login.
      router.replace(user.mustChangePassword ? '/trocar-senha' : '/');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Ocorreu um erro inesperado. Tente novamente.',
      );
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <AuthHeading
        title="Entrar"
        description="Use o e-mail e a senha cadastrados pelo administrador."
      />

      {/* post: se o navegador enviar o formulário antes de o React assumir a
          página, a senha não vai parar no endereço nem no histórico. */}
      <form
        method="post"
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-5"
      >
        <FormField
          name="email"
          label="E-mail"
          type="email"
          autoComplete="email"
          required
        />
        <FormField
          name="password"
          label="Senha"
          type="password"
          autoComplete="current-password"
          required
          maxLength={128}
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
          {isSubmitting ? 'Entrando...' : 'Entrar'}
        </Button>
      </form>
    </>
  );
}
