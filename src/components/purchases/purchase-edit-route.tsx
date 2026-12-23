'use client';

import { useParams } from 'next/navigation';

import { PurchaseEditForm } from './purchase-edit-form';

// Lê o id da URL no navegador, como o resto das telas de (app), que só
// aparecem depois de a sessão ser confirmada.
export function PurchaseEditRoute() {
  const { id } = useParams<{ id: string }>();
  // key: trocar de compra pela URL recomeça o formulário do zero.
  return <PurchaseEditForm key={id} id={id} />;
}
