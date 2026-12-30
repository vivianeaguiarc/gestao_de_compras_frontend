// Quantidade trafega como texto com ponto e até 3 casas ("0.437"), igual à
// coluna DECIMAL(12,3) da API.

// Converte o que a pessoa digitou ("0,437") para o formato da API. O ponto é
// recusado: em "1.234" não dá para saber se é 1,234 kg ou 1234 unidades.
export function parseQuantityInput(text: string): string | null {
  const compact = text.trim();
  if (!/^\d{1,9}(,\d{1,3})?$/.test(compact)) return null;

  const [whole, decimals] = compact.split(',');
  return decimals ? `${BigInt(whole)}.${decimals}` : String(BigInt(whole));
}

// "0.437" → "0,437"; "2.000" → "2": sem os zeros que não dizem nada.
export function formatQuantity(quantity: string): string {
  const [whole, decimals = ''] = quantity.split('.');
  const significant = decimals.replace(/0+$/, '');
  return significant ? `${whole},${significant}` : whole;
}
