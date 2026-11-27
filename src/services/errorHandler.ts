interface PostgrestLikeError {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
}

export function formatSupabaseError(error: unknown, fallbackMessage: string): string {
  if (!error) return fallbackMessage;

  if (error instanceof Error && !('code' in error)) {
    if (error.message.toLowerCase().includes('failed to fetch')) {
      return 'Não foi possível conectar ao Supabase. Verifique sua conexão e a URL configurada no .env.';
    }
    return error.message || fallbackMessage;
  }

  const pgError = error as PostgrestLikeError;
  const code = pgError.code ?? '';
  const message = (pgError.message ?? '').toLowerCase();

  if (code === '23505' || message.includes('duplicate key')) {
    if (message.includes('placa')) {
      return 'Já existe um veículo cadastrado com esta placa.';
    }
    return 'Registro duplicado: este dado já está cadastrado no sistema.';
  }

  if (code === '23503' || message.includes('foreign key')) {
    return 'Operação bloqueada para preservar a integridade dos registros vinculados.';
  }

  if (code === '23514' || message.includes('check constraint')) {
    return pgError.message || 'Os dados informados não atendem às regras de validação do banco.';
  }

  if (code === '42501' || message.includes('row-level security')) {
    return 'Acesso negado pelas políticas de segurança (RLS). Verifique se seu usuário está autorizado.';
  }

  if (code === '42P01' || message.includes('does not exist')) {
    return 'As tabelas do sistema ainda não foram criadas no Supabase. Execute os scripts SQL da pasta supabase/.';
  }

  if (message.includes('invalid login credentials')) {
    return 'E-mail ou senha inválidos.';
  }

  if (message.includes('email not confirmed')) {
    return 'Confirme o e-mail do usuário no Supabase Auth antes de entrar.';
  }

  return pgError.message || fallbackMessage;
}

export function sanitizePostgrestSearch(term: string): string {
  return term.trim().replace(/["(),*%]/g, '');
}
