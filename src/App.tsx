import { useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { PageKey } from './types/database';
import { isSupabaseConfigured, supabase, supabaseConfigError } from './lib/supabase';
import { checkUserAuthorization, signOutUser, type AuthorizationStatus } from './services/authService';
import { AdminLayout } from './components/layout/AdminLayout';
import { AlertBanner } from './components/ui/AlertBanner';
import { BrandLogo } from './components/ui/BrandLogo';
import { LoadingState } from './components/ui/LoadingState';
import { ClientesPage } from './pages/ClientesPage';
import { VeiculosPage } from './pages/VeiculosPage';
import { AtendimentosPage } from './pages/AtendimentosPage';
import { LoginPage } from './pages/LoginPage';

export function App() {
  const [activePage, setActivePage] = useState<PageKey>('clientes');
  const [session, setSession] = useState<Session | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [authStatus, setAuthStatus] = useState<AuthorizationStatus | null>(null);
  const [authCheckError, setAuthCheckError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const verifyAuthorization = useCallback(async (currentSession: Session | null) => {
    if (!currentSession?.user) {
      setAuthStatus(null);
      setAuthCheckError(null);
      return;
    }

    setAuthCheckError(null);
    try {
      const status = await checkUserAuthorization(currentSession.user.id);
      setAuthStatus(status);
    } catch (error) {
      setAuthStatus(null);
      setAuthCheckError(
        error instanceof Error
          ? error.message
          : 'Erro ao verificar autorização do usuário no Supabase.',
      );
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setCheckingSession(false);
      return;
    }

    let mounted = true;

    async function initAuth() {
      try {
        const { data, error } = await supabase!.auth.getSession();
        if (error) {
          throw error;
        }
        if (!mounted) return;
        setSession(data.session);
        await verifyAuthorization(data.session);
      } catch (error) {
        if (!mounted) return;
        setAuthCheckError(
          error instanceof Error ? error.message : 'Erro ao inicializar sessão Supabase.',
        );
      } finally {
        if (mounted) {
          setCheckingSession(false);
        }
      }
    }

    void initAuth();

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      void verifyAuthorization(nextSession);
    });

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, [verifyAuthorization]);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOutUser();
    } finally {
      setSigningOut(false);
    }
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="login-screen">
        <div className="login-card">
          <div className="login-card__brand">
            <BrandLogo variant="light" />
          </div>
          <AlertBanner
            variant="error"
            message={
              supabaseConfigError ??
              'Configuração do Supabase ausente. Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.'
            }
          />
        </div>
      </div>
    );
  }

  if (checkingSession) {
    return (
      <div className="login-screen">
        <div className="login-card">
          <div className="login-card__brand">
            <BrandLogo variant="light" />
          </div>
          <LoadingState message="Verificando sessão..." />
        </div>
      </div>
    );
  }

  if (!session) {
    return <LoginPage />;
  }

  if (authCheckError || !authStatus) {
    return (
      <div className="login-screen">
        <div className="login-card">
          <div className="login-card__brand">
            <BrandLogo variant="light" />
          </div>
          {authCheckError ? (
            <AlertBanner variant="error" message={authCheckError} />
          ) : (
            <LoadingState message="Validando permissões de acesso..." />
          )}
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => void handleSignOut()}
              disabled={signingOut}
            >
              {signingOut ? 'Saindo...' : 'Sair'}
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => void verifyAuthorization(session)}
            >
              Tentar novamente
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!authStatus.authorized) {
    return (
      <div className="login-screen">
        <div className="login-card" style={{ maxWidth: '520px' }}>
          <div className="login-card__brand">
            <BrandLogo variant="light" />
            <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
              Sessão autenticada como <strong>{session.user.email}</strong>
            </p>
          </div>

          <AlertBanner
            variant="warning"
            message={
              authStatus.message ??
              'Seu usuário ainda não está autorizado para acessar os dados do sistema.'
            }
          />

          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => void handleSignOut()}
              disabled={signingOut}
            >
              {signingOut ? 'Saindo...' : 'Sair'}
            </button>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => void verifyAuthorization(session)}
            >
              Verificar novamente
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <AdminLayout
      activePage={activePage}
      onSelectPage={setActivePage}
      userEmail={session.user.email ?? null}
      operatorName={authStatus.operatorName}
      onSignOut={() => void handleSignOut()}
      signingOut={signingOut}
    >
      {activePage === 'clientes' && <ClientesPage />}
      {activePage === 'veiculos' && <VeiculosPage />}
      {activePage === 'atendimentos' && <AtendimentosPage />}
    </AdminLayout>
  );
}

export default App;
