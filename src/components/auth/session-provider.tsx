'use client';

import { useRouter } from 'next/navigation';
import { createContext, useContext, useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { ApiError, onAuthError } from '@/services/api-client';
import { getCurrentUser, type SessionUser } from '@/services/auth.service';

type SessionContextValue = { user: SessionUser };

const SessionContext = createContext<SessionContextValue | null>(null);

// Protege as telas do sistema: só mostra o conteúdo depois de a API confirmar
// a sessão. É conveniência de navegação; quem barra o acesso aos dados é a API.
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Mudar este número faz a verificação rodar de novo ("Tentar de novo").
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // Evita atualizar o estado se a tela já foi fechada antes da resposta.
    let active = true;

    getCurrentUser()
      .then((current) => {
        if (!active) return;

        if (!current) {
          router.replace('/login');
        } else if (current.mustChangePassword) {
          router.replace('/trocar-senha');
        } else {
          setUser(current);
        }
      })
      .catch((err: unknown) => {
        if (!active) return;

        setError(
          err instanceof ApiError
            ? err.message
            : 'Ocorreu um erro inesperado. Tente novamente.',
        );
      });

    return () => {
      active = false;
    };
  }, [router, attempt]);

  // Sessão que expira durante o uso (7 minutos sem atividade): qualquer
  // chamada à API que receber esse erro traz a pessoa para cá.
  useEffect(
    () =>
      onAuthError((err) => {
        router.replace(
          err.code === 'PASSWORD_CHANGE_REQUIRED' ? '/trocar-senha' : '/login',
        );
      }),
    [router],
  );

  if (error) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
        <p role="alert" className="max-w-sm text-muted-foreground">
          {error}
        </p>
        <Button
          variant="outline"
          onClick={() => {
            setError(null);
            setAttempt((value) => value + 1);
          }}
        >
          Tentar de novo
        </Button>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-6">
        <p role="status" className="text-sm text-muted-foreground">
          Verificando sua sessão...
        </p>
      </div>
    );
  }

  return <SessionContext value={{ user }}>{children}</SessionContext>;
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);

  if (!context) {
    throw new Error('useSession precisa ser usado dentro de SessionProvider.');
  }

  return context;
}
