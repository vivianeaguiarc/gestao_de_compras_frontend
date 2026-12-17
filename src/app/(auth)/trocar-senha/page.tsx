import type { Metadata } from 'next';

import { ChangePasswordForm } from '@/components/auth/change-password-form';
import { LogoutButton } from '@/components/auth/logout-button';

export const metadata: Metadata = {
  title: 'Trocar senha | Gestão de Compras',
};

export default function ChangePasswordPage() {
  return (
    <>
      <ChangePasswordForm />
      <div className="mt-8 flex items-center justify-between gap-4 border-t pt-4 text-sm text-muted-foreground">
        <span>Entrou com a conta errada?</span>
        <LogoutButton />
      </div>
    </>
  );
}
