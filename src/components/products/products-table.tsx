import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { UNIT_LABELS, type Product } from '@/services/products.service';

import { ProductActions } from './product-actions';

type ProductsTableProps = {
  products: Product[];
  // Catálogo completo, sem os filtros da tela; usado na edição.
  catalog: Product[];
  // Define em quais produtos o menu de ações aparece.
  canChange: (product: Product) => boolean;
  onProductUpdated: (product: Product, notice: string) => void;
  onProductDeleted: (product: Product, notice: string) => void;
};

// A situação aparece sempre em texto; a cor só reforça.
function ProductStatus({ product }: { product: Product }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        'font-normal',
        product.isActive
          ? 'border-primary/40 text-primary'
          : 'text-muted-foreground',
      )}
    >
      {product.isActive ? 'Ativo' : 'Inativo'}
    </Badge>
  );
}

// Tabela a partir de md; no celular, uma lista de cartões, para não rolar
// para o lado.
export function ProductsTable({
  products,
  catalog,
  canChange,
  onProductUpdated,
  onProductDeleted,
}: ProductsTableProps) {
  const actionsFor = (product: Product) =>
    canChange(product) && (
      <ProductActions
        product={product}
        catalog={catalog}
        onUpdated={onProductUpdated}
        onDeleted={onProductDeleted}
      />
    );

  return (
    <>
      <div className="hidden rounded-lg border md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Marca</TableHead>
              <TableHead>Apresentação</TableHead>
              <TableHead>Unidade</TableHead>
              <TableHead>Situação</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Ações</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.map((product) => (
              <TableRow key={product.id}>
                <TableCell className="font-medium whitespace-normal">
                  {product.name}
                </TableCell>
                <TableCell className="whitespace-normal text-muted-foreground">
                  {product.brand ?? 'Sem marca'}
                </TableCell>
                <TableCell className="whitespace-normal">
                  {product.presentation}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {UNIT_LABELS[product.unitOfMeasure]}
                </TableCell>
                <TableCell>
                  <ProductStatus product={product} />
                </TableCell>
                <TableCell className="text-right">
                  {actionsFor(product)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ul className="flex flex-col gap-3 md:hidden">
        {products.map((product) => (
          <li key={product.id} className="rounded-lg border p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium break-words">{product.name}</p>
                <p className="text-sm break-words text-muted-foreground">
                  {product.brand ?? 'Sem marca'} · {product.presentation}
                </p>
              </div>
              {actionsFor(product)}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <ProductStatus product={product} />
              <span>{UNIT_LABELS[product.unitOfMeasure]}</span>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
