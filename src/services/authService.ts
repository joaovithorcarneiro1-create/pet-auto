import { getSupabaseClient } from '../lib/supabase';
import { formatSupabaseError } from './errorHandler';

export interface AuthorizationStatus {
  authorized: boolean;
  operatorName: string | null;
  setupPending: boolean;
  message?: string;
}

export async function signInWithPassword(email: string, password: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    throw new Error(formatSupabaseError(error, 'Não foi possível autenticar.'));
  }
}

export async function signOutUser(): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.signOut();

  if (error) {
    throw new Error(formatSupabaseError(error, 'Não foi possível encerrar a sessão.'));
  }
}

export async function checkUserAuthorization(userId: string): Promise<AuthorizationStatus> {
  const supabase = getSupabaseClient();

  const { data, error } = await supabase
    .from('usuarios_autorizados')
    .select('nome, ativo')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    const code = (error as { code?: string }).code;
    if (code === '42P01' || code === 'PGRST205') {
      return {
        authorized: false,
        operatorName: null,
        setupPending: true,
        message:
          'As tabelas e políticas RLS ainda não foram executadas no painel do Supabase (scripts supabase/01_schema.sql e supabase/02_rls.sql).',
      };
    }

    throw new Error(
      formatSupabaseError(error, 'Não foi possível verificar a autorização do usuário.'),
    );
  }

  if (!data || !data.ativo) {
    return {
      authorized: false,
      operatorName: null,
      setupPending: false,
      message:
        'Usuário autenticado, mas sem permissão ativa na tabela usuarios_autorizados. Adicione este usuário no SQL Editor do Supabase para liberar o acesso.',
    };
  }

  return {
    authorized: true,
    operatorName: data.nome ?? null,
    setupPending: false,
  };
}
