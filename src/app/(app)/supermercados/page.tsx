import type { Metadata } from 'next';

import { SupermarketsView } from '@/components/supermarkets/supermarkets-view';

// A página só aparece depois de o SessionProvider confirmar a sessão no
// navegador; por isso fica fora da validação de navegação instantânea.
export const instant = false;

export const metadata: Metadata = {
  title: 'Supermercados | Gestão de Compras',
};

export default function SupermarketsPage() {
  return <SupermarketsView />;
}
