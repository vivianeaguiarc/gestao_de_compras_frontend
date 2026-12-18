'use client';

import { PackagePlusIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { useSession } from '@/components/auth/session-provider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { matchesSearch } from '@/lib/search';
import { ApiError } from '@/services/api-client';
import { listProducts, type Product } from '@/services/products.service';

import { ProductFormDialog } from './product-form-dialog';
import { productLabel } from './product-label';
import { ProductsTable } from './products-table';

const compareProducts = (a: Product, b: Product) =>
  productLabel(a).localeCompare(productLabel(b), 'pt-BR', { numeric: true });

// Todos consultam e cadastram. O Admin altera qualquer produto; o usuário
// comum, só os que cadastrou. A API confere a mesma regra.
export function ProductsView() {
  const { user } = useSession();
  const canChange = (product: Product) =>
    user.role === 'ADMIN' || product.createdById === user.id;

  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  // Confirmação da última ação (por exemplo, um cadastro).
  const [notice, setNotice] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState('');
  const [showInactive, setShowInactive] = useState(false);

  useEffect(() => {
    let active = true;

    listProducts()
      .then((list) => {
        if (active) setProducts(list);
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

  function handleCreated(created: Product) {
    setProducts((current) => [...(current ?? []), created]);
    setNotice(`${productLabel(created)}: produto cadastrado.`);
    // Sem isso, uma busca ativa poderia esconder o produto novo.
    setSearch('');
  }

  function handleUpdated(updated: Product, message: string) {
    // Troca só a linha alterada, com o produto que a API devolveu.
    setProducts((current) =>
      (current ?? []).map((p) => (p.id === updated.id ? updated : p)),
    );
    setNotice(message);
  }

  function handleDeleted(deleted: Product, message: string) {
    setProducts((current) =>
      (current ?? []).filter((p) => p.id !== deleted.id),
    );
    setNotice(message);
  }

  // Ordena aqui, e não só na API, para um produto novo ou renomeado entrar no
  // lugar certo sem buscar a lista de novo.
  const visible = (products ?? [])
    .filter(
      (product) =>
        (showInactive || product.isActive) &&
        matchesSearch(productLabel(product), search),
    )
    .sort(compareProducts);

  return (
    <section className="flex max-w-5xl flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-2xl font-semibold">Produtos</h1>
          <p className="text-muted-foreground">
            O catálogo usado nas compras e na comparação de preços.
          </p>
        </div>
        {products && (
          <Button onClick={() => setCreating(true)}>
            <PackagePlusIcon aria-hidden="true" />
            Novo produto
          </Button>
        )}
      </div>

      <ProductFormDialog
        catalog={products ?? []}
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

      {!error && !products && (
        <p role="status" className="text-sm text-muted-foreground">
          Carregando produtos...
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

      {products?.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Nenhum produto cadastrado ainda.
        </p>
      )}

      {products && products.length > 0 && (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-6">
            <div className="flex w-full flex-col gap-2 sm:max-w-sm">
              <Label htmlFor="product-search">Buscar produto</Label>
              <Input
                id="product-search"
                type="search"
                autoComplete="off"
                placeholder="Nome, marca ou apresentação"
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
            <ProductsTable
              products={visible}
              catalog={products}
              canChange={canChange}
              onProductUpdated={handleUpdated}
              onProductDeleted={handleDeleted}
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              Nenhum produto encontrado com esses filtros.
            </p>
          )}
        </>
      )}
    </section>
  );
}
