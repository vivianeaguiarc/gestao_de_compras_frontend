import { SessionProvider } from '@/components/auth/session-provider';
import { AppShell } from '@/components/layout/app-shell';

// Telas do sistema: só aparecem com sessão válida, com cabeçalho e navegação.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <AppShell>{children}</AppShell>
    </SessionProvider>
  );
}
