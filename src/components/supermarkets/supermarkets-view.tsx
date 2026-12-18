'use client';

import { PlusIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { useSession } from '@/components/auth/session-provider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { matchesSearch } from '@/lib/search';
import { ApiError } from '@/services/api-client';
import {
  listSupermarkets,
  type Supermarket,
} from '@/services/supermarkets.service';

import { SupermarketFormDialog } from './supermarket-form-dialog';
import { supermarketLabel, supermarketSearchText } from './supermarket-label';
import { SupermarketsTable } from './supermarkets-table';

const compareSupermarkets = (a: Supermarket, b: Supermarket) =>
  supermarketLabel(a).localeCompare(supermarketLabel(b), 'pt-BR', {
    numeric: true,
  });

// Todos consultam e cadastram. O Admin altera qualquer supermercado; o usuário
// comum, só os que cadastrou. A API confere a mesma regra.
export function SupermarketsView() {
  const { user } = useSession();
  const canChange = (supermarket: Supermarket) =>
    user.role === 'ADMIN' || supermarket.createdById === user.id;

  const [supermarkets, setSupermarkets] = useState<Supermarket[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  // Confirmação da última ação (por exemplo, um cadastro).
  const [notice, setNotice] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState('');
  const [showInactive, setShowInactive] = useState(false);

  useEffect(() => {
    let active = true;

    listSupermarkets()
      .then((list) => {
        if (active) setSupermarkets(list);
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

  function handleCreated(created: Supermarket) {
    setSupermarkets((current) => [...(current ?? []), created]);
    setNotice(`${supermarketLabel(created)}: supermercado cadastrado.`);
    // Sem isso, uma busca ativa poderia esconder o supermercado novo.
    setSearch('');
  }

  function handleUpdated(updated: Supermarket, message: string) {
    // Troca só a linha alterada, com o supermercado que a API devolveu.
    setSupermarkets((current) =>
      (current ?? []).map((p) => (p.id === updated.id ? updated : p)),
    );
    setNotice(message);
  }

  function handleDeleted(deleted: Supermarket, message: string) {
    setSupermarkets((current) =>
      (current ?? []).filter((p) => p.id !== deleted.id),
    );
    setNotice(message);
  }

  // Ordena aqui, e não só na API, para um supermercado novo ou renomeado entrar no
  // lugar certo sem buscar a lista de novo.
  const visible = (supermarkets ?? [])
    .filter(
      (supermarket) =>
        (showInactive || supermarket.isActive) &&
        matchesSearch(supermarketSearchText(supermarket), search),
    )
    .sort(compareSupermarkets);

  return (
    <section className="flex max-w-5xl flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl font-semibold">Supermercados</h1>
          <p className="text-muted-foreground">
            Os lugares onde você compra, para comparar os preços entre eles.
          </p>
        </div>
        {supermarkets && (
          <Button onClick={() => setCreating(true)}>
            <PlusIcon aria-hidden="true" />
            Novo supermercado
          </Button>
        )}
      </div>

      <SupermarketFormDialog
        catalog={supermarkets ?? []}
        open={creating}
        onOpenChange={setCreating}
        onSaved={handleCreated}
      />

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

      {!error && !supermarkets && (
        <p role="status" className="text-sm text-muted-foreground">
          Carregando supermercados...
        </p>
      )}

      {notice && (
        <p
          role="status"
          className="rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-sm"
        >
          {notice}
        </p>
      )}

      {supermarkets?.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Nenhum supermercado cadastrado ainda.
        </p>
      )}

      {supermarkets && supermarkets.length > 0 && (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-6">
            <div className="flex w-full flex-col gap-2 sm:max-w-sm">
              <Label htmlFor="supermarket-search">Buscar supermercado</Label>
              <Input
                id="supermarket-search"
                type="search"
                autoComplete="off"
                placeholder="Nome ou CNPJ"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="h-10"
              />
            </div>
            <Label className="h-10 font-normal">
              <input
                type="checkbox"
                checked={showInactive}
                onChange={(event) => setShowInactive(event.target.checked)}
                className="size-4 accent-primary"
              />
              Mostrar desativados
            </Label>
          </div>

          {visible.length > 0 ? (
            <SupermarketsTable
              supermarkets={visible}
              catalog={supermarkets}
              canChange={canChange}
              onSupermarketUpdated={handleUpdated}
              onSupermarketDeleted={handleDeleted}
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              Nenhum supermercado encontrado com esses filtros.
            </p>
          )}
        </>
      )}
    </section>
  );
}
