import { useState, type FormEvent } from 'react';
import { LockKeyhole, Mail } from 'lucide-react';
import { isSupabaseConfigured, supabaseConfigError } from '../lib/supabase';
import { signInWithPassword } from '../services/authService';
import { BrandLogo } from '../components/ui/BrandLogo';
import { AlertBanner } from '../components/ui/AlertBanner';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setErrorMessage(null);

    if (!isSupabaseConfigured) {
      setErrorMessage(
        supabaseConfigError ??
          'Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no arquivo .env.',
      );
      return;
    }

    if (!email.trim() || !password) {
      setErrorMessage('Informe e-mail e senha para entrar no sistema.');
      return;
    }

    setLoading(true);
    try {
      await signInWithPassword(email, password);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Não foi possível realizar o login.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-screen">
      <div className="login-card">
        <div className="login-card__brand">
          <BrandLogo variant="light" />
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem' }}>
            Acesse o sistema de gestão automotiva com suas credenciais autorizadas.
          </p>
        </div>

        {!isSupabaseConfigured && supabaseConfigError && (
          <AlertBanner variant="warning" message={supabaseConfigError} />
        )}

        {errorMessage && (
          <AlertBanner
            variant="error"
            message={errorMessage}
            onClose={() => setErrorMessage(null)}
          />
        )}

        <form onSubmit={handleSubmit} className="form-grid" noValidate>
          <div className="form-field col-12">
            <label className="form-label" htmlFor="login-email">
              E-mail<span className="form-label__required">*</span>
            </label>
            <div style={{ position: 'relative' }}>
              <Mail
                size={16}
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--color-text-muted)',
                }}
              />
              <input
                id="login-email"
                type="email"
                className="form-control"
                style={{ paddingLeft: '38px' }}
                placeholder="operador@petauto.com.br"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                disabled={loading}
              />
            </div>
          </div>

          <div className="form-field col-12">
            <label className="form-label" htmlFor="login-password">
              Senha<span className="form-label__required">*</span>
            </label>
            <div style={{ position: 'relative' }}>
              <LockKeyhole
                size={16}
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--color-text-muted)',
                }}
              />
              <input
                id="login-password"
                type="password"
                className="form-control"
                style={{ paddingLeft: '38px' }}
                placeholder="Digite sua senha"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                disabled={loading}
              />
            </div>
          </div>

          <div className="col-12">
            <button
              type="submit"
              className="btn btn--primary"
              style={{ width: '100%' }}
              disabled={loading}
            >
              {loading ? 'Autenticando...' : 'Entrar no sistema'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
