import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { User } from '@/services/users.service';

type Status = { label: string; className: string };

// A situação aparece sempre em texto; a cor só reforça.
export function statusOf(user: User): Status {
  if (!user.isActive) {
    return { label: 'Inativo', className: 'text-muted-foreground' };
  }

  if (user.mustChangePassword) {
    return {
      label: 'Aguardando troca de senha',
      className: 'border-amber-600/40 text-amber-800 dark:text-amber-300',
    };
  }

  return {
    label: 'Ativo',
    className: 'border-primary/40 text-primary',
  };
}

export function UserStatus({ user }: { user: User }) {
  const { label, className } = statusOf(user);

  return (
    <Badge variant="outline" className={cn('font-normal', className)}>
      {label}
    </Badge>
  );
}
