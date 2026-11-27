# Pet Auto — Sistema de Gestão Automotiva

Sistema web para gerenciamento de **clientes**, **veículos** e **atendimentos** da empresa **Pet Automóveis e Peças**, desenvolvido com React, TypeScript, Vite, CSS e Supabase (PostgreSQL + Auth + RLS).

## Tecnologias

- React 19 + TypeScript + Vite
- CSS modularizado com design tokens da identidade visual Pet Auto (`#17324D`, `#E87524`, `#FFFFFF`, `#EEF2F5` e fonte `Inter`)
- Supabase (`@supabase/supabase-js`) com PostgreSQL, autenticação por e-mail/senha e políticas de Row Level Security (RLS)
- Preparado para publicação na Vercel (`vercel.json`)

## Estrutura do projeto

```text
├── supabase/
│   ├── 01_schema.sql          # Tabelas clientes, veiculos, atendimentos, FKs, constraints e índices
│   └── 02_rls.sql             # Controle de usuários autorizados e políticas RLS
├── src/
│   ├── lib/
│   │   └── supabase.ts        # Cliente Supabase lendo apenas variáveis VITE_*
│   ├── services/              # Comunicação com Supabase Auth e PostgreSQL
│   ├── pages/                 # LoginPage, ClientesPage, VeiculosPage, AtendimentosPage
│   ├── components/            # Layout administrativo e componentes reutilizáveis de UI
│   ├── styles/                # Tokens, reset global e layout responsivo
│   ├── types/                 # Tipos TypeScript das entidades do banco
│   └── utils/                 # Formatadores e validadores de entrada
├── .env.example               # Modelo das variáveis de ambiente
└── vercel.json                # Rewrite SPA para hospedagem na Vercel
```

## Configuração do ambiente local

1. **Instale as dependências:**

   ```bash
   npm install
   ```

2. **Configure o arquivo `.env` (ou `.env.local`):**

   Copie `.env.example` e preencha com as credenciais públicas do seu projeto Supabase (nunca utilize a chave `service_role` no frontend):

   ```env
   VITE_SUPABASE_URL=https://seu-projeto.supabase.co
   VITE_SUPABASE_ANON_KEY=sua-chave-anon-publica
   ```

3. **Crie o banco de dados e o RLS no Supabase:**

   No painel do Supabase, abra **SQL Editor** e execute os scripts nesta ordem:
   1. `supabase/01_schema.sql` — cria `clientes`, `veiculos`, `atendimentos`, chaves estrangeiras `ON DELETE RESTRICT`, unicidade de placa e validação de consistência entre cliente e veículo.
   2. `supabase/02_rls.sql` — habilita RLS em todas as tabelas, cria `usuarios_autorizados` e restringe leitura e escrita apenas a usuários autenticados e autorizados.

4. **Crie e autorize o usuário operador:**

   1. No painel do Supabase, acesse **Authentication > Users > Add user** e cadastre o usuário com e-mail e senha.
   2. No **SQL Editor**, autorize esse usuário na tabela `usuarios_autorizados`:

      ```sql
      insert into public.usuarios_autorizados (user_id, email, nome)
      select id, email, 'Operador Pet Auto'
      from auth.users
      where email = 'operador@seudominio.com';
      ```

## Execução e build

```bash
# Servidor de desenvolvimento local
npm run dev

# Verificação de tipos TypeScript
npm run typecheck

# Build de produção
npm run build
```

## Publicação na Vercel

1. Conecte o repositório na Vercel.
2. Cadastre as variáveis de ambiente `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` nas configurações do projeto na Vercel.
3. Mantenha o comando de build padrão (`npm run build`) e diretório de saída `dist`.
