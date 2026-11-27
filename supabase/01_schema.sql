-- ============================================================================
-- Pet Auto — Script 01: Estrutura do Banco de Dados (Tabelas, FKs e Constraints)
-- Execute este arquivo primeiro no SQL Editor do Supabase.
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. Tabela de Clientes
create table if not exists public.clientes (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  telefone text not null,
  created_at timestamptz not null default now(),
  constraint clientes_nome_nao_vazio check (char_length(btrim(nome)) >= 3),
  constraint clientes_telefone_valido check (
    char_length(regexp_replace(telefone, '\D', '', 'g')) between 10 and 11
  )
);

-- 2. Tabela de Veículos
create table if not exists public.veiculos (
  id uuid primary key default gen_random_uuid(),
  placa text not null,
  modelo text not null,
  cliente_id uuid not null references public.clientes(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint veiculos_placa_unique unique (placa),
  constraint veiculos_placa_formato check (
    placa ~ '^[A-Z]{3}([0-9]{4}|[0-9][A-Z][0-9]{2})$'
  ),
  constraint veiculos_modelo_nao_vazio check (char_length(btrim(modelo)) >= 2)
);

-- Índice único case-insensitive/sem símbolos como garantia adicional contra duplicidade
create unique index if not exists idx_veiculos_placa_normalizada
  on public.veiculos (upper(regexp_replace(placa, '[^A-Za-z0-9]', '', 'g')));

create index if not exists idx_veiculos_cliente_id
  on public.veiculos (cliente_id);

-- 3. Tabela de Atendimentos
create table if not exists public.atendimentos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes(id) on delete restrict,
  veiculo_id uuid not null references public.veiculos(id) on delete restrict,
  data_atendimento date not null,
  descricao text not null,
  created_at timestamptz not null default now(),
  constraint atendimentos_descricao_nao_vazia check (char_length(btrim(descricao)) >= 5)
);

create index if not exists idx_atendimentos_cliente_id
  on public.atendimentos (cliente_id);

create index if not exists idx_atendimentos_veiculo_id
  on public.atendimentos (veiculo_id);

create index if not exists idx_atendimentos_data
  on public.atendimentos (data_atendimento desc);

-- Garante que o veículo selecionado no atendimento pertence ao cliente informado
create or replace function public.validar_atendimento_cliente_veiculo()
returns trigger
language plpgsql
as $$
declare
  dono_veiculo uuid;
begin
  select cliente_id into dono_veiculo
  from public.veiculos
  where id = new.veiculo_id;

  if dono_veiculo is null then
    raise exception 'Veículo informado não existe.' using errcode = '23503';
  end if;

  if dono_veiculo <> new.cliente_id then
    raise exception 'O veículo selecionado não pertence ao cliente informado.'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_validar_atendimento_cliente_veiculo on public.atendimentos;
create trigger trg_validar_atendimento_cliente_veiculo
  before insert or update on public.atendimentos
  for each row
  execute function public.validar_atendimento_cliente_veiculo();
