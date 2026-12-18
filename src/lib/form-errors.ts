import type { ApiError } from '@/services/api-client';

export type FieldErrors<F extends string> = Partial<Record<F, string>>;

// Separa os erros de validação da API (details) por campo do formulário.
// Ignora campos que o formulário não tem; se nenhum sobrar, devolve {} e a
// tela mostra a mensagem geral.
export function fieldErrorsFrom<F extends string>(
  error: ApiError,
  fields: readonly F[],
): FieldErrors<F> {
  const result: FieldErrors<F> = {};

  for (const detail of error.details) {
    if ((fields as readonly string[]).includes(detail.field)) {
      result[detail.field as F] = detail.message;
    }
  }

  return result;
}
