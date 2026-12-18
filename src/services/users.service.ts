import { apiRequest } from './api-client';
import type { Role } from './auth.service';

// Limite de usuários comuns ativos, além do Admin. A regra vale na API (e no
// banco); aqui serve só para a tela mostrar quantas vagas restam.
export const MAX_ACTIVE_COMMON_USERS = 4;

// Usuário como a API devolve nas rotas de /users (exclusivas do Admin).
export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  mustChangePassword: boolean;
  // Data e hora em ISO 8601 (UTC).
  createdAt: string;
};

export type CreateUserInput = {
  name: string;
  email: string;
  // Senha inicial: o usuário precisa trocá-la no primeiro acesso.
  password: string;
};

type UsersResponse = { users: User[] };
type UserResponse = { user: User };

export async function listUsers(): Promise<User[]> {
  const { users } = await apiRequest<UsersResponse>('/users');
  return users;
}

export async function createUser(input: CreateUserInput): Promise<User> {
  const { user } = await apiRequest<UserResponse>('/users', {
    method: 'POST',
    body: input,
  });
  return user;
}

export async function deactivateUser(id: string): Promise<User> {
  const { user } = await apiRequest<UserResponse>(
    `/users/${encodeURIComponent(id)}/deactivate`,
    { method: 'POST' },
  );
  return user;
}

export async function reactivateUser(id: string): Promise<User> {
  const { user } = await apiRequest<UserResponse>(
    `/users/${encodeURIComponent(id)}/reactivate`,
    { method: 'POST' },
  );
  return user;
}

// Define uma nova senha inicial; o usuário volta a precisar trocá-la.
export async function resetUserPassword(
  id: string,
  password: string,
): Promise<User> {
  const { user } = await apiRequest<UserResponse>(
    `/users/${encodeURIComponent(id)}/password`,
    { method: 'POST', body: { password } },
  );
  return user;
}
