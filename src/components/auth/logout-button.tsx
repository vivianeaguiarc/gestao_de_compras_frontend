'use client';

import { LogOutIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { logout } from '@/services/auth.service';

// Encerra a sessão no servidor e volta para o login. Se a API não responder,
// avisa em vez de sair: a sessão continuaria válida no servidor.
export function LogoutButton() {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setIsLoggingOut(true);
    setError(null);

    try {
      await logout();
      router.replace('/login');
    } catch {
      setError('Não foi possível sair. Tente novamente.');
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button
        variant="ghost"
        onClick={() => void handleClick()}
        disabled={isLoggingOut}
      >
        <LogOutIcon aria-hidden="true" />
        {isLoggingOut ? 'Saindo...' : 'Sair'}
      </Button>
    </div>
  );
}
