import { getSupabaseClient } from '../lib/supabase';
import type { Cliente, ClienteInput } from '../types/database';
import { formatPhone } from '../utils/formatters';
import { validatePhone, validateRequiredText } from '../utils/validators';
import { formatSupabaseError, sanitizePostgrestSearch } from './errorHandler';

function validateClienteInput(input: ClienteInput): ClienteInput {
  const nomeError = validateRequiredText(input.nome, 'o nome completo do cliente', 3);
  if (nomeError) throw new Error(nomeError);

  const telefoneError = validatePhone(input.telefone);
  if (telefoneError) throw new Error(telefoneError);

  return {
    nome: input.nome.trim(),
    telefone: formatPhone(input.telefone),
  };
}

export async function listarClientes(searchTerm = ''): Promise<Cliente[]> {
  const supabase = getSupabaseClient();
  let query = supabase
    .from('clientes')
    .select('id, nome, telefone, created_at')
    .order('nome', { ascending: true });

  const clean = sanitizePostgrestSearch(searchTerm);
  if (clean) {
    query = query.or(`nome.ilike.%${clean}%,telefone.ilike.%${clean}%`);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(formatSupabaseError(error, 'Não foi possível carregar os clientes.'));
  }

  return (data ?? []) as Cliente[];
}

export async function criarCliente(input: ClienteInput): Promise<Cliente> {
  const payload = validateClienteInput(input);
  const supabase = getSupabaseClient();

  const { data, error } = await supabase
    .from('clientes')
    .insert(payload)
    .select('id, nome, telefone, created_at')
    .single();

  if (error) {
    throw new Error(formatSupabaseError(error, 'Não foi possível cadastrar o cliente.'));
  }

  return data as Cliente;
}

export async function atualizarCliente(id: string, input: ClienteInput): Promise<Cliente> {
  const payload = validateClienteInput(input);
  const supabase = getSupabaseClient();

  const { data, error } = await supabase
    .from('clientes')
    .update(payload)
    .eq('id', id)
    .select('id, nome, telefone, created_at')
    .single();

  if (error) {
    throw new Error(formatSupabaseError(error, 'Não foi possível atualizar o cliente.'));
  }

  return data as Cliente;
}

export async function excluirCliente(id: string): Promise<void> {
  const supabase = getSupabaseClient();

  const [veiculosRes, atendimentosRes] = await Promise.all([
    supabase
      .from('veiculos')
      .select('id', { count: 'exact', head: true })
      .eq('cliente_id', id),
    supabase
      .from('atendimentos')
      .select('id', { count: 'exact', head: true })
      .eq('cliente_id', id),
  ]);

  if (veiculosRes.error) {
    throw new Error(
      formatSupabaseError(veiculosRes.error, 'Erro ao verificar veículos vinculados ao cliente.'),
    );
  }
  if (atendimentosRes.error) {
    throw new Error(
      formatSupabaseError(
        atendimentosRes.error,
        'Erro ao verificar atendimentos vinculados ao cliente.',
      ),
    );
  }

  const totalVeiculos = veiculosRes.count ?? 0;
  const totalAtendimentos = atendimentosRes.count ?? 0;

  if (totalVeiculos > 0 || totalAtendimentos > 0) {
    throw new Error(
      'Não é possível excluir este cliente pois existem veículos ou atendimentos vinculados a ele.',
    );
  }

  const { error } = await supabase.from('clientes').delete().eq('id', id);

  if (error) {
    throw new Error(formatSupabaseError(error, 'Não foi possível excluir o cliente.'));
  }
}
