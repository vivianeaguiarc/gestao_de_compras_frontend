import type { Metadata } from 'next';

import { LoginForm } from '@/components/auth/login-form';

export const metadata: Metadata = {
  title: 'Entrar | Gestão de Compras',
};

export default function LoginPage() {
  return <LoginForm />;
}
