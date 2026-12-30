import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { getCurrentUser } from '@/services/auth.service';

import {
  KEEP_ALIVE_INTERVAL_MS,
  useSessionKeepAlive,
} from './use-session-keep-alive';

vi.mock('@/services/auth.service', () => ({ getCurrentUser: vi.fn() }));

const getMock = vi.mocked(getCurrentUser);

beforeEach(() => {
  vi.useFakeTimers();
  getMock.mockResolvedValue(null);
});

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

it('chama a API no máximo uma vez por intervalo enquanto há digitação', () => {
  const { result } = renderHook(() => useSessionKeepAlive());

  result.current();
  result.current();
  expect(getMock).toHaveBeenCalledTimes(1);

  vi.advanceTimersByTime(KEEP_ALIVE_INTERVAL_MS);
  result.current();
  expect(getMock).toHaveBeenCalledTimes(2);
});

it('não chama a API sozinho quando a pessoa para de digitar', () => {
  const { result } = renderHook(() => useSessionKeepAlive());

  result.current();
  vi.advanceTimersByTime(KEEP_ALIVE_INTERVAL_MS * 10);

  expect(getMock).toHaveBeenCalledTimes(1);
});
