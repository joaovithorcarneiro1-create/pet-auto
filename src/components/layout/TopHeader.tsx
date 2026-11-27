import { LogOut, Menu } from 'lucide-react';
import type { PageKey } from '../../types/database';

interface TopHeaderProps {
  activePage: PageKey;
  userEmail: string | null;
  operatorName?: string | null;
  onOpenMobileMenu: () => void;
  onSignOut: () => void;
  signingOut?: boolean;
}

const PAGE_TITLES: Record<PageKey, { title: string; subtitle: string }> = {
  clientes: {
    title: 'Clientes',
    subtitle: 'Cadastro e consulta de proprietários e contatos',
  },
  veiculos: {
    title: 'Veículos',
    subtitle: 'Controle de frota por placa, modelo e responsável',
  },
  atendimentos: {
    title: 'Atendimentos',
    subtitle: 'Registro e histórico de serviços realizados',
  },
};

function getInitials(label: string | null): string {
  if (!label) return 'PA';
  const base = label.includes('@') ? label.split('@')[0] : label;
  const parts = base.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  const letters = base.replace(/[^a-zA-Z0-9]/g, '').slice(0, 2).toUpperCase();
  return letters || 'PA';
}

export function TopHeader({
  activePage,
  userEmail,
  operatorName,
  onOpenMobileMenu,
  onSignOut,
  signingOut = false,
}: TopHeaderProps) {
  const meta = PAGE_TITLES[activePage];
  const displayName = operatorName?.trim() || userEmail || 'Operador';

  return (
    <header className="top-header">
      <div className="top-header__left">
        <button
          type="button"
          className="top-header__menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Abrir menu lateral"
        >
          <Menu size={20} />
        </button>

        <div>
          <h1 className="top-header__title">{meta.title}</h1>
          <p className="top-header__subtitle">{meta.subtitle}</p>
        </div>
      </div>

      <div className="top-header__user">
        <div className="user-badge" title={userEmail ?? displayName}>
          <div className="user-badge__avatar">{getInitials(displayName)}</div>
          <div className="user-badge__info">
            <span className="user-badge__name">{displayName}</span>
            <span className="user-badge__role">{userEmail ?? 'Sessão autenticada'}</span>
          </div>
        </div>

        <button
          type="button"
          className="btn btn--secondary btn--sm"
          onClick={onSignOut}
          disabled={signingOut}
        >
          <LogOut size={15} />
          <span>{signingOut ? 'Saindo...' : 'Sair'}</span>
        </button>
      </div>
    </header>
  );
}
