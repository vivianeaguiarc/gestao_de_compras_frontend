import type { Metadata } from 'next';

import { ChangePasswordForm } from '@/components/auth/change-password-form';

export const metadata: Metadata = {
  title: 'Trocar senha | Gestão de Compras',
};

export default function ChangePasswordPage() {
  return <ChangePasswordForm />;
}
