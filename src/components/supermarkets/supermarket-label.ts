import { formatCnpj } from '@/lib/cnpj';
import type { Supermarket } from '@/services/supermarkets.service';

// Nome com o CNPJ, para diferenciar filiais nos avisos e nos leitores de tela.
export function supermarketLabel({ name, cnpj }: Supermarket): string {
  return cnpj ? `${name}, CNPJ ${formatCnpj(cnpj)}` : name;
}

// Texto usado na busca: encontra o CNPJ digitado com ou sem pontuação.
export function supermarketSearchText(supermarket: Supermarket): string {
  return `${supermarketLabel(supermarket)} ${supermarket.cnpj ?? ''}`;
}
