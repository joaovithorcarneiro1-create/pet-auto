import { Users, Car, ClipboardList } from 'lucide-react';
import type { PageKey } from '../../types/database';
import { BrandLogo } from '../ui/BrandLogo';

interface SidebarProps {
  activePage: PageKey;
  onSelectPage: (page: PageKey) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{ key: PageKey; label: string; icon: typeof Users }> = [
  { key: 'clientes', label: 'Clientes', icon: Users },
  { key: 'veiculos', label: 'Veículos', icon: Car },
  { key: 'atendimentos', label: 'Atendimentos', icon: ClipboardList },
];

export function Sidebar({
  activePage,
  onSelectPage,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  function handleNavigate(page: PageKey) {
    onSelectPage(page);
    onCloseMobile();
  }

  return (
    <>
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar ${mobileOpen ? 'sidebar--open' : ''}`}
        aria-label="Menu principal"
      >
        <div className="sidebar__brand">
          <BrandLogo variant="sidebar" />
        </div>

        <nav className="sidebar__nav">
          <span className="sidebar__section-label">Módulos</span>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.key;

            return (
              <button
                key={item.key}
                type="button"
                className={`sidebar__link ${isActive ? 'sidebar__link--active' : ''}`}
                onClick={() => handleNavigate(item.key)}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar__footer">
          <div>Pet Automóveis e Peças</div>
          <div style={{ opacity: 0.75, marginTop: '2px' }}>Painel Administrativo</div>
        </div>
      </aside>
    </>
  );
}
