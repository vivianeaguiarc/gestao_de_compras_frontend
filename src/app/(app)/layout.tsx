import { AppShell } from '@/components/layout/app-shell';

// Telas do sistema: com cabeçalho e navegação.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
