import type { Metadata } from 'next';

import { PurchaseEditRoute } from '@/components/purchases/purchase-edit-route';

// Ver o comentário em compras/page.tsx.
export const instant = false;

export const metadata: Metadata = {
  title: 'Editar compra | Gestão de Compras',
};

export default function EditPurchasePage() {
  return <PurchaseEditRoute />;
}
