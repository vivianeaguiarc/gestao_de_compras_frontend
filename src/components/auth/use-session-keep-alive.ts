import { useCallback, useRef } from 'react';

import { getCurrentUser } from '@/services/auth.service';

export const KEEP_ALIVE_INTERVAL_MS = 2 * 60 * 1000;

// A sessão expira após 7 minutos sem chamadas à API, e digitar não gera
// nenhuma: numa nota longa, a pessoa perderia tudo ao salvar. A função
// devolvida deve ser chamada a cada digitação e avisa a API no máximo uma vez a
// cada 2 minutos. Sem temporizador, de propósito: quem se afasta continua sendo
// desconectado.
export function useSessionKeepAlive(): () => void {
  const lastCall = useRef<number | null>(null);

  return useCallback(() => {
    const now = Date.now();

    if (
      lastCall.current !== null &&
      now - lastCall.current < KEEP_ALIVE_INTERVAL_MS
    ) {
      return;
    }

    lastCall.current = now;
    // Se falhar, a digitação continua; a próxima, após o intervalo, tenta de
    // novo.
    getCurrentUser().catch(() => {});
  }, []);
}
