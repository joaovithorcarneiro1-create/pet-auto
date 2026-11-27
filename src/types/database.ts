export type PageKey = 'clientes' | 'veiculos' | 'atendimentos';

export interface Cliente {
  id: string;
  nome: string;
  telefone: string;
  created_at: string;
}

export interface Veiculo {
  id: string;
  placa: string;
  modelo: string;
  cliente_id: string;
  created_at: string;
  cliente?: Pick<Cliente, 'id' | 'nome' | 'telefone'> | null;
}

export interface Atendimento {
  id: string;
  cliente_id: string;
  veiculo_id: string;
  data_atendimento: string;
  descricao: string;
  created_at: string;
  cliente?: Pick<Cliente, 'id' | 'nome' | 'telefone'> | null;
  veiculo?: Pick<Veiculo, 'id' | 'placa' | 'modelo'> | null;
}

export interface ClienteInput {
  nome: string;
  telefone: string;
}

export interface VeiculoInput {
  placa: string;
  modelo: string;
  cliente_id: string;
}

export interface AtendimentoInput {
  cliente_id: string;
  veiculo_id: string;
  data_atendimento: string;
  descricao: string;
}
