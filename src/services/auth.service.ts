import { ApiError, apiRequest } from './api-client';

export type Role = 'ADMIN' | 'USER';

// Usuário da sessão, como a API devolve em /auth/login e /auth/me.
export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  // Quando true, a pessoa precisa trocar a senha antes de usar o sistema.
  mustChangePassword: boolean;
};

type UserResponse = { user: SessionUser };

export async function login(
  email: string,
  password: string,
): Promise<SessionUser> {
  const { user } = await apiRequest<UserResponse>('/auth/login', {
    method: 'POST',
    body: { email, password },
  });

  return user;
}

// Devolve o usuário da sessão atual, ou null se não houver sessão válida.
export async function getCurrentUser(): Promise<SessionUser | null> {
  try {
    const { user } = await apiRequest<UserResponse>('/auth/me');
    return user;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return null;
    }

    throw error;
  }
}

export async function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  await apiRequest<void>('/auth/change-password', {
    method: 'POST',
    body: { currentPassword, newPassword },
  });
}

export async function logout(): Promise<void> {
  await apiRequest<void>('/auth/logout', { method: 'POST' });
}
