'use client';

import { LogoutButton } from './logout-button';
import { useSession } from './session-provider';

// Nome de quem está logado e o botão de sair, no canto do cabeçalho.
export function UserMenu() {
  const { user } = useSession();

  return (
    <div className="ml-auto flex items-center gap-2">
      <span className="hidden text-sm text-muted-foreground sm:inline">
        {user.name}
      </span>
      <LogoutButton />
    </div>
  );
}
