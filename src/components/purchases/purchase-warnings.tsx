import type { PurchaseWarning } from '@/services/purchases.service';

// Divergência não impede salvar (RN-019), mas a pessoa precisa saber.
export function PurchaseWarnings({
  warnings,
}: {
  warnings: PurchaseWarning[];
}) {
  return warnings.map((warning) => (
    // Vários itens podem divergir: o código sozinho se repetiria.
    <p
      key={`${warning.code}-${warning.position ?? ''}`}
      className="text-amber-800"
    >
      Atenção: {warning.message}
    </p>
  ));
}
