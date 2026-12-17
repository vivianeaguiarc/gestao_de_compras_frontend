// Painel decorativo das telas de autenticação, em forma de cupom fiscal.
// Lista o que o sistema faz, sem prometer o que ainda depende de validação
// (como a leitura de NFC-e).
const lines = [
  'Compras registradas',
  'Gastos por período',
  'Histórico de preços',
  'Comparação entre mercados',
  'Pix separado das compras',
];

export function ReceiptPanel() {
  return (
    <div className="flex h-full flex-col justify-between bg-primary p-10 text-primary-foreground xl:p-14">
      <p className="font-heading text-lg font-semibold tracking-tight">
        Gestão de Compras
      </p>

      <div
        aria-hidden="true"
        className="w-full max-w-sm self-center bg-background px-7 pt-7 pb-9 font-mono text-[0.8rem] leading-relaxed text-foreground uppercase shadow-2xl [mask:conic-gradient(from_-45deg_at_bottom,#0000,#000_1deg_89deg,#0000_90deg)_50%/14px_100%]"
      >
        <p className="text-center font-semibold">Gestão de Compras</p>
        <p className="text-center text-muted-foreground">
          Cupom de funcionalidades
        </p>
        <hr className="my-3 border-dashed border-foreground/40" />
        <ul className="flex flex-col gap-1">
          {lines.map((line) => (
            <li key={line} className="flex items-baseline gap-2">
              <span>{line}</span>
              <span className="flex-1 border-b border-dotted border-foreground/40" />
              <span>OK</span>
            </li>
          ))}
        </ul>
        <hr className="my-3 border-dashed border-foreground/40" />
        <p className="flex justify-between font-semibold">
          <span>Pagamentos executados</span>
          <span>0</span>
        </p>
        <p className="mt-3 text-center text-muted-foreground">
          Só o registro. Sem cobrança.
        </p>
      </div>

      <p className="max-w-sm text-sm text-primary-foreground/80">
        Compras de supermercado, gastos e preços da casa, num lugar só.
      </p>
    </div>
  );
}
