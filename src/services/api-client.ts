// Cliente HTTP único para falar com a API. Toda chamada passa por aqui, para
// que o envio do cookie de sessão e o tratamento de erros fiquem iguais em
// todo o frontend.

export type ErrorDetail = {
  field: string;
  message: string;
};

// Erro de uma chamada à API, no mesmo formato que ela devolve:
// { error: { code, message, details? } }.
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details: ErrorDetail[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

type RequestOptions = {
  method?: HttpMethod;
  body?: unknown;
};

type ErrorResponse = {
  error: { code: string; message: string; details?: ErrorDetail[] };
};

// Erros que significam "a sessão não permite continuar": sessão expirada ou
// troca de senha pendente. Quem cuida da sessão (SessionProvider) se inscreve
// aqui para redirecionar, e as telas não precisam tratar esses casos.
const AUTH_ERROR_CODES = new Set([
  'UNAUTHENTICATED',
  'PASSWORD_CHANGE_REQUIRED',
]);

type AuthErrorHandler = (error: ApiError) => void;

const authErrorHandlers = new Set<AuthErrorHandler>();

// Devolve a função que cancela a inscrição.
export function onAuthError(handler: AuthErrorHandler): () => void {
  authErrorHandlers.add(handler);
  return () => {
    authErrorHandlers.delete(handler);
  };
}

function getApiUrl(): string {
  // O Next.js troca este valor no build; por isso o nome precisa vir escrito
  // por extenso, e não montado numa variável.
  const url = process.env.NEXT_PUBLIC_API_URL;

  if (!url) {
    throw new Error(
      'NEXT_PUBLIC_API_URL não está definida. Copie o .env.example para .env.local.',
    );
  }

  return url.replace(/\/+$/, '');
}

function isErrorResponse(data: unknown): data is ErrorResponse {
  if (typeof data !== 'object' || data === null || !('error' in data)) {
    return false;
  }

  const { error } = data;

  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'string' &&
    'message' in error &&
    typeof error.message === 'string'
  );
}

export async function apiRequest<T>(
  path: string,
  { method = 'GET', body }: RequestOptions = {},
): Promise<T> {
  // Fora do try: falta de configuração não é falha de conexão.
  const url = `${getApiUrl()}${path}`;
  let response: Response;

  try {
    response = await fetch(url, {
      method,
      // Envia e recebe o cookie de sessão (HttpOnly), que o frontend não lê.
      credentials: 'include',
      headers:
        body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    // O fetch só rejeita quando não há resposta: rede fora ou API desligada.
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'Não foi possível conectar ao servidor. Verifique a conexão e tente novamente.',
    );
  }

  // 204 No Content: sucesso sem corpo.
  if (response.status === 204) {
    return undefined as T;
  }

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    if (isErrorResponse(data)) {
      const { code, message, details } = data.error;
      const error = new ApiError(response.status, code, message, details);

      if (AUTH_ERROR_CODES.has(code)) {
        authErrorHandlers.forEach((handler) => handler(error));
      }

      throw error;
    }

    throw new ApiError(
      response.status,
      'UNEXPECTED_ERROR',
      'Ocorreu um erro inesperado. Tente novamente.',
    );
  }

  // Confiamos no formato documentado pela API (OpenAPI).
  return data as T;
}
