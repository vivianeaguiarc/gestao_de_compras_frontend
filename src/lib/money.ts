// Dinheiro trafega como texto com ponto ("14.38"), igual às colunas DECIMAL da
// API. Aqui não passamos por Number: 0.1 + 0.2 não dá 0.3 em ponto flutuante,
// e um centavo perdido num total é um erro visível.

const MONEY_INPUT = /^\d{1,10}(,\d{1,2})?$/;

// Converte o que a pessoa digitou ("1.234,5", "14,38", "R$ 9") para o formato
// da API ("1234.50"). Devolve null se não for um valor válido; quem chama
// decide a mensagem.
export function parseMoneyInput(text: string): string | null {
  const compact = text.replace(/^\s*R\$\s*/i, '').replace(/\s/g, '');
  // Ponto só é aceito como separador de milhar, em grupos de três: "1.234".
  const withoutThousands = /^\d{1,3}(\.\d{3})+(,\d*)?$/.test(compact)
    ? compact.replace(/\./g, '')
    : compact;

  if (!MONEY_INPUT.test(withoutThousands)) {
    return null;
  }

  const [whole, cents = ''] = withoutThousands.split(',');
  return `${BigInt(whole)}.${cents.padEnd(2, '0')}`;
}

// "1234.5" ou "1234.50" → "R$ 1.234,50".
export function formatMoney(amount: string): string {
  const [whole, cents = ''] = amount.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `R$ ${grouped},${cents.padEnd(2, '0').slice(0, 2)}`;
}

// "1234.50" → "1234,50": o valor da API pronto para o campo de edição, sem
// separador de milhar, que a pessoa teria de apagar ao corrigir.
export function toMoneyInput(amount: string): string {
  return amount.replace('.', ',');
}
