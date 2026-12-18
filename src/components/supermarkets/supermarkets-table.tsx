import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatCnpj } from '@/lib/cnpj';
import { cn } from '@/lib/utils';
import type { Supermarket } from '@/services/supermarkets.service';

import { SupermarketActions } from './supermarket-actions';

type SupermarketsTableProps = {
  supermarkets: Supermarket[];
  // Lista completa, sem os filtros da tela; usado na edição.
  catalog: Supermarket[];
  // Define em quais supermercados o menu de ações aparece.
  canChange: (supermarket: Supermarket) => boolean;
  onSupermarketUpdated: (supermarket: Supermarket, notice: string) => void;
  onSupermarketDeleted: (supermarket: Supermarket, notice: string) => void;
};

// A situação aparece sempre em texto; a cor só reforça.
function SupermarketStatus({ supermarket }: { supermarket: Supermarket }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        'font-normal',
        supermarket.isActive
          ? 'border-primary/40 text-primary'
          : 'text-muted-foreground',
      )}
    >
      {supermarket.isActive ? 'Ativo' : 'Inativo'}
    </Badge>
  );
}

// Tabela a partir de md; no celular, uma lista de cartões, para não rolar
// para o lado.
export function SupermarketsTable({
  supermarkets,
  catalog,
  canChange,
  onSupermarketUpdated,
  onSupermarketDeleted,
}: SupermarketsTableProps) {
  const actionsFor = (supermarket: Supermarket) =>
    canChange(supermarket) && (
      <SupermarketActions
        supermarket={supermarket}
        catalog={catalog}
        onUpdated={onSupermarketUpdated}
        onDeleted={onSupermarketDeleted}
      />
    );

  return (
    <>
      <div className="hidden rounded-lg border md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>CNPJ</TableHead>
              <TableHead>Situação</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Ações</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {supermarkets.map((supermarket) => (
              <TableRow key={supermarket.id}>
                <TableCell className="font-medium whitespace-normal">
                  {supermarket.name}
                </TableCell>
                <TableCell className="text-muted-foreground tabular-nums">
                  {supermarket.cnpj ? formatCnpj(supermarket.cnpj) : 'Sem CNPJ'}
                </TableCell>
                <TableCell>
                  <SupermarketStatus supermarket={supermarket} />
                </TableCell>
                <TableCell className="text-right">
                  {actionsFor(supermarket)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ul className="flex flex-col gap-3 md:hidden">
        {supermarkets.map((supermarket) => (
          <li key={supermarket.id} className="rounded-lg border p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium break-words">{supermarket.name}</p>
                <p className="text-sm text-muted-foreground tabular-nums">
                  {supermarket.cnpj ? formatCnpj(supermarket.cnpj) : 'Sem CNPJ'}
                </p>
              </div>
              {actionsFor(supermarket)}
            </div>
            <div className="mt-3">
              <SupermarketStatus supermarket={supermarket} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
