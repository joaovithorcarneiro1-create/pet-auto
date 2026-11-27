import { getSupabaseClient } from '../lib/supabase';
import type { Atendimento, AtendimentoInput } from '../types/database';
import { normalizePlate } from '../utils/formatters';
import { validateDate, validateRequiredText } from '../utils/validators';
import { formatSupabaseError, sanitizePostgrestSearch } from './errorHandler';

function validateAtendimentoInput(input: AtendimentoInput): AtendimentoInput {
  if (!input.cliente_id.trim()) {
    throw new Error('Selecione o cliente do atendimento.');
  }

  if (!input.veiculo_id.trim()) {
    throw new Error('Selecione o veículo atendido.');
  }

  const dataError = validateDate(input.data_atendimento);
  if (dataError) throw new Error(dataError);

  const descricaoError = validateRequiredText(
    input.descricao,
    'a descrição do serviço realizado',
    5,
  );
  if (descricaoError) throw new Error(descricaoError);

  return {
    cliente_id: input.cliente_id.trim(),
    veiculo_id: input.veiculo_id.trim(),
    data_atendimento: input.data_atendimento.trim(),
    descricao: input.descricao.trim(),
  };
}

const ATENDIMENTO_SELECT =
  'id, cliente_id, veiculo_id, data_atendimento, descricao, created_at, cliente:clientes(id, nome, telefone), veiculo:veiculos(id, placa, modelo)';

export async function listarAtendimentos(searchTerm = ''): Promise<Atendimento[]> {
  const supabase = getSupabaseClient();
  const clean = sanitizePostgrestSearch(searchTerm);

  let query = supabase
    .from('atendimentos')
    .select(ATENDIMENTO_SELECT)
    .order('data_atendimento', { ascending: false })
    .order('created_at', { ascending: false });

  if (clean) {
    const cleanPlate = normalizePlate(clean);
    const [clientesRes, veiculosRes] = await Promise.all([
      supabase.from('clientes').select('id').ilike('nome', `%${clean}%`),
      cleanPlate
        ? supabase
            .from('veiculos')
            .select('id')
            .or(`placa.ilike.%${clean}%,placa.ilike.%${cleanPlate}%`)
        : supabase.from('veiculos').select('id').ilike('placa', `%${clean}%`),
    ]);

    if (clientesRes.error) {
      throw new Error(
        formatSupabaseError(clientesRes.error, 'Erro ao pesquisar atendimentos por cliente.'),
      );
    }
    if (veiculosRes.error) {
      throw new Error(
        formatSupabaseError(veiculosRes.error, 'Erro ao pesquisar atendimentos por placa.'),
      );
    }

    const clienteIds = (clientesRes.data ?? []).map((item) => item.id as string);
    const veiculoIds = (veiculosRes.data ?? []).map((item) => item.id as string);

    if (clienteIds.length === 0 && veiculoIds.length === 0) {
      return [];
    }

    const filters: string[] = [];
    if (clienteIds.length > 0) {
      filters.push(`cliente_id.in.(${clienteIds.join(',')})`);
    }
    if (veiculoIds.length > 0) {
      filters.push(`veiculo_id.in.(${veiculoIds.join(',')})`);
    }

    query = query.or(filters.join(','));
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(
      formatSupabaseError(error, 'Não foi possível carregar o histórico de atendimentos.'),
    );
  }

  return (data ?? []) as unknown as Atendimento[];
}

export async function criarAtendimento(input: AtendimentoInput): Promise<Atendimento> {
  const payload = validateAtendimentoInput(input);
  const supabase = getSupabaseClient();

  const { data, error } = await supabase
    .from('atendimentos')
    .insert(payload)
    .select(ATENDIMENTO_SELECT)
    .single();

  if (error) {
    throw new Error(formatSupabaseError(error, 'Não foi possível registrar o atendimento.'));
  }

  return data as unknown as Atendimento;
}

export async function atualizarAtendimento(
  id: string,
  input: AtendimentoInput,
): Promise<Atendimento> {
  const payload = validateAtendimentoInput(input);
  const supabase = getSupabaseClient();

  const { data, error } = await supabase
    .from('atendimentos')
    .update(payload)
    .eq('id', id)
    .select(ATENDIMENTO_SELECT)
    .single();

  if (error) {
    throw new Error(formatSupabaseError(error, 'Não foi possível atualizar o atendimento.'));
  }

  return data as unknown as Atendimento;
}

export async function excluirAtendimento(id: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('atendimentos').delete().eq('id', id);

  if (error) {
    throw new Error(formatSupabaseError(error, 'Não foi possível excluir o atendimento.'));
  }
}
