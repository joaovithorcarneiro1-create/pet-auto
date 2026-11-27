-- ============================================================================
-- Pet Auto — Script 02: Segurança (RLS e Usuários Autorizados)
-- Execute este arquivo após o 01_schema.sql no SQL Editor do Supabase.
-- ============================================================================

-- Lista de operadores autorizados (vinculados ao Supabase Auth)
create table if not exists public.usuarios_autorizados (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  nome text,
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.usuarios_autorizados enable row level security;
alter table public.clientes enable row level security;
alter table public.veiculos enable row level security;
alter table public.atendimentos enable row level security;

-- Função auxiliar que verifica se o usuário autenticado está autorizado e ativo
create or replace function public.usuario_eh_autorizado()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.usuarios_autorizados
    where user_id = auth.uid()
      and ativo = true
  );
$$;

revoke all on function public.usuario_eh_autorizado() from public;
grant execute on function public.usuario_eh_autorizado() to authenticated;

-- Política para que o usuário autenticado consulte apenas o próprio registro de autorização
drop policy if exists "Usuario consulta propria autorizacao" on public.usuarios_autorizados;
create policy "Usuario consulta propria autorizacao"
  on public.usuarios_autorizados
  for select
  to authenticated
  using (user_id = auth.uid());

-- Políticas para CLIENTES (somente usuários autenticados e autorizados)
drop policy if exists "Clientes - leitura autorizada" on public.clientes;
create policy "Clientes - leitura autorizada"
  on public.clientes
  for select
  to authenticated
  using (public.usuario_eh_autorizado());

drop policy if exists "Clientes - insercao autorizada" on public.clientes;
create policy "Clientes - insercao autorizada"
  on public.clientes
  for insert
  to authenticated
  with check (public.usuario_eh_autorizado());

drop policy if exists "Clientes - edicao autorizada" on public.clientes;
create policy "Clientes - edicao autorizada"
  on public.clientes
  for update
  to authenticated
  using (public.usuario_eh_autorizado())
  with check (public.usuario_eh_autorizado());

drop policy if exists "Clientes - exclusao autorizada" on public.clientes;
create policy "Clientes - exclusao autorizada"
  on public.clientes
  for delete
  to authenticated
  using (public.usuario_eh_autorizado());

-- Políticas para VEICULOS (somente usuários autenticados e autorizados)
drop policy if exists "Veiculos - leitura autorizada" on public.veiculos;
create policy "Veiculos - leitura autorizada"
  on public.veiculos
  for select
  to authenticated
  using (public.usuario_eh_autorizado());

drop policy if exists "Veiculos - insercao autorizada" on public.veiculos;
create policy "Veiculos - insercao autorizada"
  on public.veiculos
  for insert
  to authenticated
  with check (public.usuario_eh_autorizado());

drop policy if exists "Veiculos - edicao autorizada" on public.veiculos;
create policy "Veiculos - edicao autorizada"
  on public.veiculos
  for update
  to authenticated
  using (public.usuario_eh_autorizado())
  with check (public.usuario_eh_autorizado());

drop policy if exists "Veiculos - exclusao autorizada" on public.veiculos;
create policy "Veiculos - exclusao autorizada"
  on public.veiculos
  for delete
  to authenticated
  using (public.usuario_eh_autorizado());

-- Políticas para ATENDIMENTOS (somente usuários autenticados e autorizados)
drop policy if exists "Atendimentos - leitura autorizada" on public.atendimentos;
create policy "Atendimentos - leitura autorizada"
  on public.atendimentos
  for select
  to authenticated
  using (public.usuario_eh_autorizado());

drop policy if exists "Atendimentos - insercao autorizada" on public.atendimentos;
create policy "Atendimentos - insercao autorizada"
  on public.atendimentos
  for insert
  to authenticated
  with check (public.usuario_eh_autorizado());

drop policy if exists "Atendimentos - edicao autorizada" on public.atendimentos;
create policy "Atendimentos - edicao autorizada"
  on public.atendimentos
  for update
  to authenticated
  using (public.usuario_eh_autorizado())
  with check (public.usuario_eh_autorizado());

drop policy if exists "Atendimentos - exclusao autorizada" on public.atendimentos;
create policy "Atendimentos - exclusao autorizada"
  on public.atendimentos
  for delete
  to authenticated
  using (public.usuario_eh_autorizado());

-- ============================================================================
-- PASSO MANUAL OBRIGATÓRIO APÓS CRIAR USUÁRIO NO SUPABASE AUTH:
-- 1) No painel Supabase, vá em Authentication -> Users -> Add user
--    e crie o usuário operador com e-mail e senha.
-- 2) Em seguida, autorize esse usuário executando o comando abaixo
--    (substituindo pelo e-mail real criado):
--
-- insert into public.usuarios_autorizados (user_id, email, nome)
-- select id, email, 'Operador Pet Auto'
-- from auth.users
-- where email = 'operador@seudominio.com';
-- ============================================================================
