import type { Metadata } from 'next';

import { UsersView } from '@/components/users/users-view';

// A página só aparece depois de o SessionProvider confirmar a sessão no
// navegador; por isso fica fora da validação de navegação instantânea.
export const instant = false;

export const metadata: Metadata = {
  title: 'Usuários | Gestão de Compras',
};

export default function UsersPage() {
  return <UsersView />;
}
