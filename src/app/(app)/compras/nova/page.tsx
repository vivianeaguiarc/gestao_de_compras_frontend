import type { Metadata } from 'next';

import { PurchaseQuickForm } from '@/components/purchases/purchase-quick-form';

// Ver o comentário em compras/page.tsx.
export const instant = false;

export const metadata: Metadata = {
  title: 'Registrar compra | Gestão de Compras',
};

export default function NewPurchasePage() {
  return <PurchaseQuickForm />;
}
