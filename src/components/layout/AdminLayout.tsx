import { useState, type ReactNode } from 'react';
import type { PageKey } from '../../types/database';
import { Sidebar } from './Sidebar';
import { TopHeader } from './TopHeader';

interface AdminLayoutProps {
  activePage: PageKey;
  onSelectPage: (page: PageKey) => void;
  userEmail: string | null;
  operatorName?: string | null;
  onSignOut: () => void;
  signingOut?: boolean;
  children: ReactNode;
}

export function AdminLayout({
  activePage,
  onSelectPage,
  userEmail,
  operatorName,
  onSignOut,
  signingOut = false,
  children,
}: AdminLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage}
        onSelectPage={onSelectPage}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="app-main">
        <TopHeader
          activePage={activePage}
          userEmail={userEmail}
          operatorName={operatorName}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onSignOut={onSignOut}
          signingOut={signingOut}
        />

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
