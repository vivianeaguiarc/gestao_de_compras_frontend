'use client';

import { MoreHorizontalIcon } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { User } from '@/services/users.service';

import { ResetPasswordDialog } from './reset-password-dialog';
import { ToggleActiveDialog } from './toggle-active-dialog';

type UserActionsProps = {
  user: User;
  onUpdated: (user: User, notice: string) => void;
};

// Menu de ações de um usuário comum. O Admin principal não tem menu: a API não
// deixa desativá-lo nem redefinir a senha dele.
export function UserActions({ user, onUpdated }: UserActionsProps) {
  const [dialog, setDialog] = useState<'reset' | 'toggle' | null>(null);

  return (
    <>
      {/* modal={false}: o menu fecha e o painel abre sem disputar o foco. */}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm">
            <MoreHorizontalIcon aria-hidden="true" />
            <span className="sr-only">Ações para {user.name}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {user.isActive && (
            <DropdownMenuItem onSelect={() => setDialog('reset')}>
              Redefinir senha
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            variant={user.isActive ? 'destructive' : 'default'}
            onSelect={() => setDialog('toggle')}
          >
            {user.isActive ? 'Desativar' : 'Reativar'}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ResetPasswordDialog
        user={user}
        open={dialog === 'reset'}
        onOpenChange={(open) => setDialog(open ? 'reset' : null)}
        onDone={onUpdated}
      />
      <ToggleActiveDialog
        user={user}
        open={dialog === 'toggle'}
        onOpenChange={(open) => setDialog(open ? 'toggle' : null)}
        onDone={onUpdated}
      />
    </>
  );
}
