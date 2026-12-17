// Telas de autenticação: sem menu, com o conteúdo centralizado.
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-muted p-4">
      {children}
    </main>
  );
}
