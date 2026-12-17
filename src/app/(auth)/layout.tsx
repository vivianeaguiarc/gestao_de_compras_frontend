import { ReceiptPanel } from '@/components/auth/receipt-panel';

// Telas de autenticação: sem menu. No desktop, o painel do cupom fica à
// esquerda; no celular, só o formulário.
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="hidden lg:block">
        <ReceiptPanel />
      </aside>

      <main className="flex flex-col px-6 py-8 sm:px-10">
        <p className="font-heading font-semibold tracking-tight lg:hidden">
          Gestão de Compras
        </p>
        <div className="m-auto w-full max-w-sm py-10">{children}</div>
      </main>
    </div>
  );
}
