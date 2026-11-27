import { getSupabaseClient } from '../lib/supabase';
import type { Veiculo, VeiculoInput } from '../types/database';
import { normalizePlate } from '../utils/formatters';
import { validatePlate, validateRequiredText } from '../utils/validators';
import { formatSupabaseError, sanitizePostgrestSearch } from './errorHandler';

function validateVeiculoInput(input: VeiculoInput): VeiculoInput {
  const placaError = validatePlate(input.placa);
  if (placaError) throw new Error(placaError);

  const modeloError = validateRequiredText(input.modelo, 'o modelo/identificação do veículo', 2);
  if (modeloError) throw new Error(modeloError);

  if (!input.cliente_id.trim()) {
    throw new Error('Selecione o cliente responsável pelo veículo.');
  }

  return {
    placa: normalizePlate(input.placa),
    modelo: input.modelo.trim(),
    cliente_id: input.cliente_id.trim(),
  };
}

async function ensureUniquePlate(placa: string, ignoreId?: string): Promise<void> {
  const supabase = getSupabaseClient();
  let query = supabase.from('veiculos').select('id').eq('placa', placa);

  if (ignoreId) {
    query = query.neq('id', ignoreId);
  }

  const { data, error } = await query.maybeSingle();

  if (error) {
    throw new Error(formatSupabaseError(error, 'Não foi possível validar a placa do veículo.'));
  }

  if (data) {
    throw new Error('Já existe um veículo cadastrado com esta placa.');
  }
}

const VEICULO_SELECT =
  'id, placa, modelo, cliente_id, created_at, cliente:clientes(id, nome, telefone)';

export async function listarVeiculos(searchTerm = ''): Promise<Veiculo[]> {
  const supabase = getSupabaseClient();
  let query = supabase
    .from('veiculos')
    .select(VEICULO_SELECT)
    .order('created_at', { ascending: false });

  const clean = sanitizePostgrestSearch(searchTerm);
  if (clean) {
    const cleanPlate = normalizePlate(clean);
    if (cleanPlate && cleanPlate !== clean.toUpperCase()) {
      query = query.or(
        `placa.ilike.%${clean}%,placa.ilike.%${cleanPlate}%,modelo.ilike.%${clean}%`,
      );
    } else {
      query = query.or(`placa.ilike.%${clean}%,modelo.ilike.%${clean}%`);
    }
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(formatSupabaseError(error, 'Não foi possível carregar os veículos.'));
  }

  return (data ?? []) as unknown as Veiculo[];
}

export async function criarVeiculo(input: VeiculoInput): Promise<Veiculo> {
  const payload = validateVeiculoInput(input);
  await ensureUniquePlate(payload.placa);

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('veiculos')
    .insert(payload)
    .select(VEICULO_SELECT)
    .single();

  if (error) {
    throw new Error(formatSupabaseError(error, 'Não foi possível cadastrar o veículo.'));
  }

  return data as unknown as Veiculo;
}

export async function atualizarVeiculo(id: string, input: VeiculoInput): Promise<Veiculo> {
  const payload = validateVeiculoInput(input);
  await ensureUniquePlate(payload.placa, id);

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('veiculos')
    .update(payload)
    .eq('id', id)
    .select(VEICULO_SELECT)
    .single();

  if (error) {
    throw new Error(formatSupabaseError(error, 'Não foi possível atualizar o veículo.'));
  }

  return data as unknown as Veiculo;
}

export async function excluirVeiculo(id: string): Promise<void> {
  const supabase = getSupabaseClient();

  const { count, error: countError } = await supabase
    .from('atendimentos')
    .select('id', { count: 'exact', head: true })
    .eq('veiculo_id', id);

  if (countError) {
    throw new Error(
      formatSupabaseError(countError, 'Erro ao verificar atendimentos vinculados ao veículo.'),
    );
  }

  if ((count ?? 0) > 0) {
    throw new Error(
      'Não é possível excluir este veículo pois existem atendimentos vinculados a ele.',
    );
  }

  const { error } = await supabase.from('veiculos').delete().eq('id', id);

  if (error) {
    throw new Error(formatSupabaseError(error, 'Não foi possível excluir o veículo.'));
  }
}
