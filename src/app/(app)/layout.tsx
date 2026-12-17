import { SessionProvider } from '@/components/auth/session-provider';
import { AppShell } from '@/components/layout/app-shell';

// Telas do sistema: só aparecem com sessão válida, com cabeçalho e navegação.
// Cada página deste grupo exporta `instant = false`: ela espera a confirmação
// da sessão no navegador e não pode ser validada como navegação instantânea.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <AppShell>{children}</AppShell>
    </SessionProvider>
  );
}
