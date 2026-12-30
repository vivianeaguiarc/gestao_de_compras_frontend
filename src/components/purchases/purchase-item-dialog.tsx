'use client';

import { useState } from 'react';

import { FormField } from '@/components/form-field';
import { ProductFormDialog } from '@/components/products/product-form-dialog';
import { productLabel } from '@/components/products/product-label';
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
import type { FieldErrors } from '@/lib/form-errors';
import {
  formatMoney,
  multiplyMoney,
  parseMoneyInput,
  toMoneyInput,
} from '@/lib/money';
import { formatQuantity, parseQuantityInput } from '@/lib/quantity';
import { matchesSearch } from '@/lib/search';
import {
  UNIT_LABELS,
  type Product,
  type UnitOfMeasure,
} from '@/services/products.service';

import {
  itemDiverges,
  newItemKey,
  type PurchaseItemDraft,
} from './purchase-item';

const MAX_RESULTS = 8;

// O que o item é: um produto do catálogo ou só a descrição da nota.
type Choice =
  | { type: 'product'; id: string; label: string; unit: UnitOfMeasure }
  | { type: 'pending' };

type PurchaseItemDialogProps = {
  // Item em edição; sem ele, o painel adiciona um novo.
  item?: PurchaseItemDraft;
  // Catálogo completo, com os desativados.
  catalog: Product[];
  onProductCreated: (product: Product) => void;
  onClose: () => void;
  onSave: (item: PurchaseItemDraft) => void;
};

const productChoice = (product: Product): Choice => ({
  type: 'product',
  id: product.id,
  label: productLabel(product),
  unit: product.unitOfMeasure,
});

// Montado só enquanto está aberto: cada abertura começa limpa. Precisa ficar
// fora do <form> da compra, porque no React o envio de um formulário dentro do
// painel também chegaria ao formulário de fora.
export function PurchaseItemDialog({
  item,
  catalog,
  onProductCreated,
  onClose,
  onSave,
}: PurchaseItemDialogProps) {
  const [choice, setChoice] = useState<Choice | null>(() => {
    if (!item) return null;
    return item.productId
      ? {
          type: 'product',
          id: item.productId,
          label: item.label,
          unit: item.unitOfMeasure,
        }
      : { type: 'pending' };
  });
  const [search, setSearch] = useState('');
  const [description, setDescription] = useState(
    item?.originalDescription ?? '',
  );
  const [creatingProduct, setCreatingProduct] = useState(false);
  // O botão que abriu o painel. O Radix só devolve o foco sozinho quando o
  // painel tem um DialogTrigger.
  const [opener] = useState(() => document.activeElement);

  return (
    <>
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent
          className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md"
          onCloseAutoFocus={() => {
            if (opener instanceof HTMLElement) opener.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>{item ? 'Editar item' : 'Adicionar item'}</DialogTitle>
            <DialogDescription>
              {choice
                ? 'Preencha como está na nota.'
                : 'Busque o produto no catálogo.'}
            </DialogDescription>
          </DialogHeader>

          {choice ? (
            <ItemDetails
              item={item}
              choice={choice}
              description={description}
              onDescriptionChange={setDescription}
              onChangeProduct={() => setChoice(null)}
              onClose={onClose}
              onSave={onSave}
            />
          ) : (
            <ProductSearch
              catalog={catalog}
              search={search}
              onSearchChange={setSearch}
              onChoose={(product) => setChoice(productChoice(product))}
              onCreate={() => setCreatingProduct(true)}
              onLeavePending={() => {
                setDescription((current) => current || search.trim());
                setChoice({ type: 'pending' });
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      <ProductFormDialog
        catalog={catalog}
        open={creatingProduct}
        onOpenChange={setCreatingProduct}
        onSaved={(product) => {
          onProductCreated(product);
          setChoice(productChoice(product));
        }}
        // Cadastrou: segue para a quantidade. Desistiu: volta para a busca.
        onCloseAutoFocus={() =>
          (
            document.getElementById('itemQuantity') ??
            document.getElementById('productSearch')
          )?.focus()
        }
      />
    </>
  );
}

type ProductSearchProps = {
  catalog: Product[];
  search: string;
  onSearchChange: (search: string) => void;
  onChoose: (product: Product) => void;
  onCreate: () => void;
  onLeavePending: () => void;
};

function ProductSearch({
  catalog,
  search,
  onSearchChange,
  onChoose,
  onCreate,
  onLeavePending,
}: ProductSearchProps) {
  const found = catalog
    .filter(
      (product) =>
        product.isActive && matchesSearch(productLabel(product), search),
    )
    .sort((a, b) => productLabel(a).localeCompare(productLabel(b), 'pt-BR'));
  const shown = found.slice(0, MAX_RESULTS);

  return (
    <div className="flex flex-col gap-4">
      <FormField
        name="productSearch"
        label="Buscar produto"
        type="search"
        autoComplete="off"
        maxLength={200}
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
      />

      <p role="status" className="text-sm text-muted-foreground">
        {found.length === 0 && 'Nenhum produto encontrado.'}
        {found.length > shown.length &&
          `Mostrando ${shown.length} de ${found.length}. Digite mais para filtrar.`}
      </p>

      {shown.length > 0 && (
        <ul aria-label="Produtos encontrados" className="flex flex-col gap-1">
          {shown.map((product) => (
            <li key={product.id}>
              <Button
                type="button"
                variant="outline"
                className="h-auto min-h-10 w-full justify-start py-2 text-left whitespace-normal"
                onClick={() => onChoose(product)}
              >
                {productLabel(product)}
              </Button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-2 border-t pt-4">
        <p className="text-sm text-muted-foreground">
          Não está no catálogo? O item pendente fica fora da comparação de
          preços até ser associado a um produto.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={onCreate}>
            Cadastrar produto
          </Button>
          <Button type="button" variant="ghost" onClick={onLeavePending}>
            Deixar pendente
          </Button>
        </div>
      </div>
    </div>
  );
}

type ItemField =
  | 'itemDescription'
  | 'itemUnit'
  | 'itemQuantity'
  | 'itemUnitPrice'
  | 'itemTotal';

type ItemDetailsProps = {
  item?: PurchaseItemDraft;
  choice: Choice;
  description: string;
  onDescriptionChange: (description: string) => void;
  onChangeProduct: () => void;
  onClose: () => void;
  onSave: (item: PurchaseItemDraft) => void;
};

const MONEY_ERROR = 'Valor inválido. Use vírgula para os centavos, como 14,38.';

// quantidade × preço, ou null enquanto um dos dois não é válido.
function suggestTotal(quantity: string, unitPrice: string): string | null {
  const parsedQuantity = parseQuantityInput(quantity);
  const parsedPrice = parseMoneyInput(unitPrice);
  return parsedQuantity !== null && parsedPrice !== null
    ? multiplyMoney(parsedQuantity, parsedPrice)
    : null;
}

function ItemDetails({
  item,
  choice,
  description,
  onDescriptionChange,
  onChangeProduct,
  onClose,
  onSave,
}: ItemDetailsProps) {
  const [unit, setUnit] = useState<string>(
    item && !item.productId ? item.unitOfMeasure : '',
  );
  const [quantity, setQuantity] = useState(
    item ? formatQuantity(item.quantity) : '',
  );
  const [unitPrice, setUnitPrice] = useState(
    item ? toMoneyInput(item.unitPrice) : '',
  );
  const [total, setTotal] = useState(item ? toMoneyInput(item.totalPrice) : '');
  // Depois que a pessoa corrige o total conforme a nota, a sugestão não mexe
  // mais nele. Apagar o campo traz a sugestão de volta.
  const [totalEdited, setTotalEdited] = useState(
    item
      ? multiplyMoney(item.quantity, item.unitPrice) !== item.totalPrice
      : false,
  );
  const [errors, setErrors] = useState<FieldErrors<ItemField>>({});

  function updateSuggestion(nextQuantity: string, nextPrice: string) {
    if (totalEdited) return;
    const suggestion = suggestTotal(nextQuantity, nextPrice);
    setTotal(suggestion === null ? '' : toMoneyInput(suggestion));
  }

  const parsed = {
    quantity: parseQuantityInput(quantity),
    unitPrice: parseMoneyInput(unitPrice),
    totalPrice: parseMoneyInput(total),
  };
  const suggestion = suggestTotal(quantity, unitPrice);
  const diverges =
    parsed.quantity !== null &&
    parsed.unitPrice !== null &&
    parsed.totalPrice !== null &&
    itemDiverges({
      quantity: parsed.quantity,
      unitPrice: parsed.unitPrice,
      totalPrice: parsed.totalPrice,
    });

  const pending = choice.type === 'pending';
  const unitOfMeasure = pending ? unit : choice.unit;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const next: FieldErrors<ItemField> = {};
    if (pending && !description.trim())
      next.itemDescription = 'Informe a descrição da nota.';
    if (!unitOfMeasure) next.itemUnit = 'Escolha a unidade.';
    if (parsed.quantity === null)
      next.itemQuantity = 'Quantidade inválida. Use até 3 casas, como 0,437.';
    else if (/^0+(\.0+)?$/.test(parsed.quantity))
      next.itemQuantity = 'Deve ser maior que zero.';
    if (parsed.unitPrice === null) next.itemUnitPrice = MONEY_ERROR;
    if (parsed.totalPrice === null) next.itemTotal = MONEY_ERROR;
    setErrors(next);

    if (
      Object.keys(next).length > 0 ||
      parsed.quantity === null ||
      parsed.unitPrice === null ||
      parsed.totalPrice === null
    )
      return;

    onSave({
      key: item?.key ?? newItemKey(),
      label: pending ? description.trim() : choice.label,
      productId: pending ? null : choice.id,
      // A descrição original continua guardada quando o item ganha um produto.
      originalDescription: pending
        ? description.trim()
        : (item?.originalDescription ?? null),
      quantity: parsed.quantity,
      unitOfMeasure: unitOfMeasure as UnitOfMeasure,
      unitPrice: parsed.unitPrice,
      totalPrice: parsed.totalPrice,
    });
  }

  return (
    <>
      <form
        id="purchase-item-form"
        noValidate
        onSubmit={handleSubmit}
        className="flex flex-col gap-4"
      >
        <div className="flex items-start justify-between gap-3">
          <p className="font-medium">
            {pending ? 'Item sem produto (pendente)' : choice.label}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onChangeProduct}
          >
            {pending ? 'Buscar produto' : 'Trocar produto'}
          </Button>
        </div>

        {pending && (
          <>
            <FormField
              name="itemDescription"
              label="Descrição na nota"
              autoComplete="off"
              maxLength={200}
              autoFocus
              value={description}
              onChange={(event) => onDescriptionChange(event.target.value)}
              error={errors.itemDescription}
            />
            <div className="flex flex-col gap-2">
              <Label htmlFor="itemUnit">Unidade</Label>
              <select
                id="itemUnit"
                value={unit}
                onChange={(event) => setUnit(event.target.value)}
                aria-invalid={errors.itemUnit ? true : undefined}
                aria-describedby={
                  errors.itemUnit ? 'itemUnit-error' : undefined
                }
                className="h-10 w-full rounded-lg border border-input bg-background px-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm"
              >
                <option value="" disabled>
                  Escolha a unidade
                </option>
                {Object.entries(UNIT_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label} ({value})
                  </option>
                ))}
              </select>
              {errors.itemUnit && (
                <p id="itemUnit-error" className="text-sm text-destructive">
                  {errors.itemUnit}
                </p>
              )}
            </div>
          </>
        )}

        <div className="grid items-start gap-4 sm:grid-cols-2">
          <FormField
            name="itemQuantity"
            label={
              unitOfMeasure ? `Quantidade (${unitOfMeasure})` : 'Quantidade'
            }
            inputMode="decimal"
            autoComplete="off"
            autoFocus={!pending}
            value={quantity}
            onChange={(event) => {
              setQuantity(event.target.value);
              updateSuggestion(event.target.value, unitPrice);
            }}
            error={errors.itemQuantity}
            className="h-10 tabular-nums"
          />
          <FormField
            name="itemUnitPrice"
            label="Preço unitário (R$)"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0,00"
            value={unitPrice}
            onChange={(event) => {
              setUnitPrice(event.target.value);
              updateSuggestion(quantity, event.target.value);
            }}
            error={errors.itemUnitPrice}
            className="h-10 tabular-nums"
          />
        </div>

        <FormField
          name="itemTotal"
          label="Total do item (R$)"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,00"
          hint="Calculado por quantidade × preço. Corrija se a nota mostrar outro valor."
          value={total}
          onChange={(event) => {
            setTotal(event.target.value);
            setTotalEdited(event.target.value !== '');
          }}
          error={errors.itemTotal}
          className="h-10 tabular-nums sm:w-48"
        />

        <div role="status" className="empty:-mt-4">
          {diverges && suggestion !== null && (
            <p className="text-sm text-amber-800">
              Quantidade × preço dá {formatMoney(suggestion)}. Confira a nota;
              dá para salvar assim mesmo.
            </p>
          )}
        </div>
      </form>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Voltar
        </Button>
        <Button type="submit" form="purchase-item-form">
          {item ? 'Salvar item' : 'Incluir na compra'}
        </Button>
      </DialogFooter>
    </>
  );
}
