import { HomeIcon, type LucideIcon } from 'lucide-react';

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

// Itens da navegação principal. Cada tela nova entra aqui quando a rota existir,
// para o menu nunca apontar para uma página que ainda não foi criada.
export const navItems: NavItem[] = [
  { href: '/', label: 'Início', icon: HomeIcon },
];
