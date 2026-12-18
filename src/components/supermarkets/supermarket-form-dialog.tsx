'use client';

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
} from '@/components/ui/dialog';
import { formatCnpj } from '@/lib/cnpj';
import { fieldErrorsFrom, type FieldErrors } from '@/lib/form-errors';
import { isSameText } from '@/lib/search';
import { ApiError } from '@/services/api-client';
import {
  createSupermarket,
  updateSupermarket,
  type Supermarket,
} from '@/services/supermarkets.service';

const fields = ['name', 'cnpj'] as const;
type Field = (typeof fields)[number];

type SupermarketFormDialogProps = {
  // Supermercado em edição; sem ele, o painel cadastra um novo.
  supermarket?: Supermarket;
  // Lista completa, para avisar sobre nomes repetidos.
  catalog: Supermarket[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (supermarket: Supermarket) => void;
};

export function SupermarketFormDialog({
  supermarket,
  catalog,
  open,
  onOpenChange,
  onSaved,
}: SupermarketFormDialogProps) {
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<Field>>({});
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Nome digitado; null enquanto nada mudou no formulário.
  const [draftName, setDraftName] = useState<string | null>(null);

  // Nome repetido pode ser outra filial ou um engano. Quem sabe é a pessoa,
  // por isso a tela mostra o que já existe, sem bloquear.
  const sameName =
    draftName === null
      ? []
      : catalog.filter(
          (other) =>
            other.id !== supermarket?.id && isSameText(other.name, draftName),
        );

  function handleOpenChange(next: boolean) {
    // Cada abertura começa limpa; os campos já somem ao fechar o painel.
    setFieldErrors({});
    setError(null);
    setDraftName(null);
    onOpenChange(next);
  }

  function showApiError(err: ApiError) {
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
    const value = (field: Field) => String(formData.get(field) ?? '');
    const input = { name: value('name'), cnpj: value('cnpj') };

    setFieldErrors({});
    setError(null);
    setIsSubmitting(true);

    try {
      const saved = supermarket
        ? await updateSupermarket(supermarket.id, input)
        : await createSupermarket(input);
      handleOpenChange(false);
      onSaved(saved);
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
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {supermarket ? 'Editar supermercado' : 'Novo supermercado'}
          </DialogTitle>
          <DialogDescription>
            Cada filial é um supermercado separado, com o próprio CNPJ.
          </DialogDescription>
        </DialogHeader>

        <form
          id="supermarket-form"
          onSubmit={(event) => void handleSubmit(event)}
          onChange={(event) =>
            setDraftName(
              String(new FormData(event.currentTarget).get('name') ?? ''),
            )
          }
          className="flex flex-col gap-4"
        >
          <FormField
            name="name"
            label="Nome"
            autoComplete="off"
            required
            maxLength={120}
            defaultValue={supermarket?.name}
            error={fieldErrors.name}
          />
          {/* Sempre presente, para o leitor de tela anunciar o aviso quando
              ele aparecer. Vazio, a margem anula o espaço do formulário. */}
          <div role="status" className="empty:-mt-4">
            {sameName.length > 0 && (
              <div className="rounded-md border border-amber-600/40 bg-amber-500/10 px-3 py-2 text-sm">
                <p>
                  Já existe com este nome. Se for outra loja, informe o CNPJ:
                </p>
                <ul className="mt-1 list-disc pl-5">
                  {sameName.map((other) => (
                    <li key={other.id}>
                      {other.cnpj ? formatCnpj(other.cnpj) : 'Sem CNPJ'}
                      {!other.isActive && ' (desativado)'}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          {/* Sem teclado numérico: o CNPJ pode ter letras. A folga no tamanho
              evita cortar um CNPJ colado com espaços. */}
          <FormField
            name="cnpj"
            label="CNPJ (opcional)"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={30}
            defaultValue={supermarket?.cnpj ? formatCnpj(supermarket.cnpj) : ''}
            hint="Está no topo da nota fiscal. Pode digitar sem pontuação."
            error={fieldErrors.cnpj}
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
          <Button type="submit" form="supermarket-form" disabled={isSubmitting}>
            {isSubmitting
              ? 'Salvando...'
              : supermarket
                ? 'Salvar'
                : 'Cadastrar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
