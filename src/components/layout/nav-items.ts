import {
  HomeIcon,
  PackageIcon,
  StoreIcon,
  UsersIcon,
  type LucideIcon,
} from 'lucide-react';

import type { Role } from '@/services/auth.service';

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  // Papéis que veem o item; sem a lista, todos veem. Esconder o item é só
  // conveniência: quem barra o acesso é a API.
  roles?: Role[];
};

// Itens da navegação principal. Cada tela nova entra aqui quando a rota existir,
// para o menu nunca apontar para uma página que ainda não foi criada.
export const navItems: NavItem[] = [
  { href: '/', label: 'Início', icon: HomeIcon },
  { href: '/produtos', label: 'Produtos', icon: PackageIcon },
  { href: '/supermercados', label: 'Supermercados', icon: StoreIcon },
  { href: '/usuarios', label: 'Usuários', icon: UsersIcon, roles: ['ADMIN'] },
];

export function navItemsFor(role: Role): NavItem[] {
  return navItems.filter((item) => !item.roles || item.roles.includes(role));
}
