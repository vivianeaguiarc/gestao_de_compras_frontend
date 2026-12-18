'use client';

import { useEffect, useState } from 'react';

import { useSession } from '@/components/auth/session-provider';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/services/api-client';
import {
  listUsers,
  MAX_ACTIVE_COMMON_USERS,
  type User,
} from '@/services/users.service';

import { CreateUserDialog } from './create-user-dialog';
import { UsersTable } from './users-table';

export function UsersView() {
  const { user } = useSession();

  // Só o Admin chega aqui pelo menu; quem abrir o endereço direto vê o aviso,
  // sem chamar a API (que recusaria com 403 de qualquer forma).
  if (user.role !== 'ADMIN') {
    return (
      <section className="flex flex-col gap-2">
        <h1 className="font-heading text-2xl font-semibold">Usuários</h1>
        <p role="alert" className="text-muted-foreground">
          Você não tem permissão para acessar esta página.
        </p>
      </section>
    );
  }

  return <AdminUsers />;
}

function AdminUsers() {
  const [users, setUsers] = useState<User[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  // Confirmação da última ação (por exemplo, um cadastro).
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    listUsers()
      .then((list) => {
        if (active) setUsers(list);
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
  }, [attempt]);

  const activeCommonUsers =
    users?.filter((u) => u.role === 'USER' && u.isActive).length ?? 0;
  const hasCommonUsers = users?.some((u) => u.role === 'USER') ?? false;
  const limitReached = activeCommonUsers >= MAX_ACTIVE_COMMON_USERS;

  return (
    <section className="flex max-w-5xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-heading text-2xl font-semibold">Usuários</h1>
        <p className="text-muted-foreground">
          Quem pode entrar no sistema. Além do Admin, até{' '}
          {MAX_ACTIVE_COMMON_USERS} usuários comuns ativos.
        </p>
      </div>

      {error && (
        <div className="flex flex-col items-start gap-3">
          <p role="alert" className="text-sm text-destructive">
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
      )}

      {!error && !users && (
        <p role="status" className="text-sm text-muted-foreground">
          Carregando usuários...
        </p>
      )}

      {users && (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-1">
              <p className="text-sm">
                <span className="font-medium tabular-nums">
                  {activeCommonUsers} de {MAX_ACTIVE_COMMON_USERS}
                </span>{' '}
                <span className="text-muted-foreground">
                  vagas de usuário comum em uso
                </span>
              </p>
              {limitReached && (
                <p className="text-sm text-muted-foreground">
                  Limite atingido. Desative alguém para liberar uma vaga.
                </p>
              )}
            </div>
            <CreateUserDialog
              disabled={limitReached}
              onCreated={(created) => {
                setUsers((current) => [...(current ?? []), created]);
                setNotice(
                  `Cadastro de ${created.name} concluído. Passe a senha inicial por um canal seguro.`,
                );
              }}
            />
          </div>

          {notice && (
            <p
              role="status"
              className="rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-sm"
            >
              {notice}
            </p>
          )}

          <UsersTable
            users={users}
            onUserUpdated={(updated, message) => {
              // Troca só a linha alterada, com o usuário que a API devolveu.
              setUsers((current) =>
                (current ?? []).map((u) => (u.id === updated.id ? updated : u)),
              );
              setNotice(message);
            }}
          />

          {!hasCommonUsers && (
            <p className="text-sm text-muted-foreground">
              Nenhum usuário comum cadastrado ainda.
            </p>
          )}
        </>
      )}
    </section>
  );
}
