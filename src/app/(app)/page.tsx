// A página só aparece depois de o SessionProvider confirmar a sessão no
// navegador; por isso fica fora da validação de navegação instantânea.
export const instant = false;

export default function Home() {
  return (
    <section className="flex flex-col gap-2">
      <h1 className="font-heading text-2xl font-semibold">Início</h1>
      <p className="text-muted-foreground">Em construção.</p>
    </section>
  );
}
