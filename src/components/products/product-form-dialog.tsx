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
import { Label } from '@/components/ui/label';
import { fieldErrorsFrom, type FieldErrors } from '@/lib/form-errors';
import { isSameText } from '@/lib/search';
import { ApiError } from '@/services/api-client';
import {
  createProduct,
  UNIT_LABELS,
  updateProduct,
  type Product,
} from '@/services/products.service';

const fields = ['name', 'brand', 'presentation', 'unitOfMeasure'] as const;
type Field = (typeof fields)[number];

type ProductFormDialogProps = {
  // Produto em edição; sem ele, o painel cadastra um novo.
  product?: Product;
  // Catálogo completo, para avisar sobre produtos parecidos.
  catalog: Product[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (product: Product) => void;
  // Para onde vai o foco ao fechar, quando o painel abre sobre outro.
  onCloseAutoFocus?: () => void;
};

export function ProductFormDialog({
  product,
  catalog,
  open,
  onOpenChange,
  onSaved,
  onCloseAutoFocus,
}: ProductFormDialogProps) {
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<Field>>({});
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Nome e marca digitados; null enquanto nada mudou no formulário.
  const [draft, setDraft] = useState<{ name: string; brand: string } | null>(
    null,
  );

  // A API só recusa a repetição exata. "5kg" e "5 kg" passariam como produtos
  // diferentes, por isso a tela mostra o que já existe, sem bloquear.
  const similar = draft
    ? catalog.filter(
        (other) =>
          other.id !== product?.id &&
          isSameText(other.name, draft.name) &&
          isSameText(other.brand ?? '', draft.brand),
      )
    : [];

  function handleOpenChange(next: boolean) {
    // Cada abertura começa limpa; os campos já somem ao fechar o painel.
    setFieldErrors({});
    setError(null);
    setDraft(null);
    onOpenChange(next);
  }

  function showApiError(err: ApiError) {
    const byField = fieldErrorsFrom(err, fields);

    if (Object.keys(byField).length > 0) {
      setFieldErrors(byField);
    } else {
      // Por exemplo, PRODUCT_ALREADY_EXISTS, que não é de um campo só.
      setError(err.message);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const value = (field: Field) => String(formData.get(field) ?? '');
    const input = {
      name: value('name'),
      brand: value('brand'),
      presentation: value('presentation'),
      unitOfMeasure: value('unitOfMeasure'),
    };

    setFieldErrors({});
    setError(null);
    setIsSubmitting(true);

    try {
      const saved = product
        ? await updateProduct(product.id, input)
        : await createProduct(input);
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
      <DialogContent
        className="sm:max-w-md"
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <DialogHeader>
          <DialogTitle>
            {product ? 'Editar produto' : 'Novo produto'}
          </DialogTitle>
          <DialogDescription>
            Cada embalagem é um produto separado, para não misturar os preços.
          </DialogDescription>
        </DialogHeader>

        <form
          id="product-form"
          onSubmit={(event) => void handleSubmit(event)}
          onChange={(event) => {
            const formData = new FormData(event.currentTarget);
            setDraft({
              name: String(formData.get('name') ?? ''),
              brand: String(formData.get('brand') ?? ''),
            });
          }}
          className="flex flex-col gap-4"
        >
          <FormField
            name="name"
            label="Nome"
            autoComplete="off"
            required
            maxLength={120}
            defaultValue={product?.name}
            error={fieldErrors.name}
          />
          <FormField
            name="brand"
            label="Marca (opcional)"
            autoComplete="off"
            maxLength={80}
            defaultValue={product?.brand ?? ''}
            error={fieldErrors.brand}
          />
          <FormField
            name="presentation"
            label="Apresentação"
            autoComplete="off"
            required
            maxLength={80}
            defaultValue={product?.presentation}
            hint="Como vem na embalagem. Exemplo: Pacote 5 kg."
            error={fieldErrors.presentation}
          />
          {/* Sempre presente, para o leitor de tela anunciar o aviso quando
              ele aparecer. Vazio, a margem anula o espaço do formulário. */}
          <div role="status" className="empty:-mt-4">
            {similar.length > 0 && (
              <div className="rounded-md border border-amber-600/40 bg-amber-500/10 px-3 py-2 text-sm">
                <p>Já existe com este nome e marca. Confira a apresentação:</p>
                <ul className="mt-1 list-disc pl-5">
                  {similar.map((other) => (
                    <li key={other.id}>
                      {other.presentation}
                      {!other.isActive && ' (desativado)'}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <UnitField
            defaultValue={product?.unitOfMeasure}
            error={fieldErrors.unitOfMeasure}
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
          <Button type="submit" form="product-form" disabled={isSubmitting}>
            {isSubmitting ? 'Salvando...' : product ? 'Salvar' : 'Cadastrar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Lista nativa do navegador: funciona com teclado e abre o seletor do celular.
function UnitField({
  defaultValue = '',
  error,
}: {
  defaultValue?: string;
  error?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="unitOfMeasure">Unidade</Label>
      <select
        id="unitOfMeasure"
        name="unitOfMeasure"
        required
        defaultValue={defaultValue}
        aria-invalid={error ? true : undefined}
        aria-describedby={
          error
            ? 'unitOfMeasure-hint unitOfMeasure-error'
            : 'unitOfMeasure-hint'
        }
        className="h-10 w-full rounded-lg border border-input bg-background px-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm"
      >
        <option value="" disabled>
          Escolha a unidade
        </option>
        {Object.entries(UNIT_LABELS).map(([unit, label]) => (
          <option key={unit} value={unit}>
            {label} ({unit})
          </option>
        ))}
      </select>
      <p id="unitOfMeasure-hint" className="text-sm text-muted-foreground">
        Como a quantidade será registrada na compra.
      </p>
      {error && (
        <p id="unitOfMeasure-error" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
