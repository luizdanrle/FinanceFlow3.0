-- ==============================================================================
-- SCHEMA DO SISTEMA FINANCEIRO E ERP SAAS (SUPABASE / POSTGRESQL)
-- Arquitetura: Multi-tenant (Isolamento por Organization)
-- Autor: Arquiteto de Dados Sênior
-- Data: 2026-02-21
-- ==============================================================================

-- Habilita extensão para UUIDs randômicos
create extension if not exists "pgcrypto";

-- ==============================================================================
-- 0. TABELA LEGADA (JSON BACKUP) - Para compatibilidade com o Frontend atual
-- ==============================================================================
create table if not exists public.finance_flow_data (
  id text primary key, -- Sync ID
  content jsonb,
  updated_at timestamptz default now()
);

-- Habilitar RLS na tabela legada (Opcional, mas recomendado)
alter table public.finance_flow_data enable row level security;
create policy "Public Access (Dev)" on public.finance_flow_data for all using (true);

-- ==============================================================================
-- 1. ESTRUTURA CORE & MULTI-TENANCY
-- ==============================================================================

-- Tabela de Planos SaaS (Global)
create table public.plans (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price numeric(10, 2) not null,
  limits jsonb default '{}'::jsonb, -- Ex: {"users": 5, "storage": "10GB"}
  created_at timestamptz default now()
);

-- Tabela de Organizações (Tenants)
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  logo_url text,
  plan_id uuid references public.plans(id),
  created_at timestamptz default now()
);

-- Tabela de Perfis de Usuário (Vinculada ao auth.users do Supabase)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  org_id uuid references public.organizations(id),
  full_name text,
  avatar_url text,
  role text check (role in ('owner', 'admin', 'manager', 'member', 'viewer')),
  created_at timestamptz default now()
);

-- Grupos de Usuários (Permissões Granulares)
create table public.user_groups (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references public.organizations(id) not null,
  name text not null,
  permissions jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

-- ==============================================================================
-- 2. MÓDULO FINANCEIRO (FLUXO DE CAIXA)
-- ==============================================================================

-- Contas Bancárias / Carteiras
create table public.bank_accounts (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references public.organizations(id) not null,
  name text not null,
  balance numeric(15, 2) default 0,
  currency text default 'BRL',
  created_at timestamptz default now()
);

-- Categorias Financeiras
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references public.organizations(id) not null,
  name text not null,
  type text check (type in ('INCOME', 'EXPENSE')),
  color text,
  parent_id uuid references public.categories(id), -- Hierarquia de categorias
  created_at timestamptz default now()
);

-- Transações
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references public.organizations(id) not null,
  description text not null,
  amount numeric(15, 2) not null,
  date date not null,
  status text check (status in ('PAID', 'PENDING', 'CANCELED')),
  type text check (type in ('INCOME', 'EXPENSE')),
  category_id uuid references public.categories(id),
  account_id uuid references public.bank_accounts(id),
  recurrence_rule text, -- Ex: "FREQ=MONTHLY;INTERVAL=1"
  attachment_url text,
  created_at timestamptz default now()
);

-- Metas Financeiras
create table public.goals (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references public.organizations(id) not null,
  name text not null,
  target_amount numeric(15, 2) not null,
  current_amount numeric(15, 2) default 0,
  deadline date,
  created_at timestamptz default now()
);

-- ==============================================================================
-- 3. MÓDULO DE VENDAS E CLIENTES (CRM)
-- ==============================================================================

-- Clientes
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references public.organizations(id) not null,
  name text not null,
  email text,
  phone text,
  address jsonb,
  created_at timestamptz default now()
);

-- Orçamentos
create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references public.organizations(id) not null,
  client_id uuid references public.clients(id),
  total_amount numeric(15, 2) not null,
  status text default 'DRAFT' check (status in ('DRAFT', 'SENT', 'APPROVED', 'REJECTED')),
  valid_until date,
  items jsonb default '[]'::jsonb, -- Detalhes dos itens do orçamento
  created_at timestamptz default now()
);

-- Faturas / Invoices
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references public.organizations(id) not null,
  client_id uuid references public.clients(id),
  amount numeric(15, 2) not null,
  due_date date,
  status text default 'UNPAID' check (status in ('UNPAID', 'PAID', 'OVERDUE', 'VOID')),
  pdf_url text,
  created_at timestamptz default now()
);

-- ==============================================================================
-- 4. MÓDULO OPERACIONAL
-- ==============================================================================

-- Agendamentos
create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references public.organizations(id) not null,
  title text not null,
  start_time timestamptz not null,
  end_time timestamptz not null,
  client_id uuid references public.clients(id),
  assignee_id uuid references public.profiles(id),
  status text default 'SCHEDULED',
  created_at timestamptz default now()
);

-- Tarefas
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references public.organizations(id) not null,
  title text not null,
  description text,
  status text default 'TODO' check (status in ('TODO', 'IN_PROGRESS', 'DONE', 'ARCHIVED')),
  priority text default 'MEDIUM',
  assignee_id uuid references public.profiles(id),
  due_date timestamptz,
  created_at timestamptz default now()
);

-- Notificações do Sistema
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references public.organizations(id) not null,
  user_id uuid references public.profiles(id) not null,
  title text not null,
  message text,
  read boolean default false,
  link text,
  created_at timestamptz default now()
);

-- Chat Interno / Mensagens
create table public.messages_chat (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references public.organizations(id) not null,
  sender_id uuid references public.profiles(id) not null,
  content text,
  channel_id text, -- Pode ser ID de um ticket, projeto ou sala
  attachments jsonb default '[]'::jsonb,
  created_at timestamptz default now()
);

-- ==============================================================================
-- 5. MÓDULO SAAS & METRICS
-- ==============================================================================

-- Assinaturas da Organização (Billing)
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references public.organizations(id) not null,
  plan_id uuid references public.plans(id) not null,
  status text check (status in ('active', 'trialing', 'past_due', 'canceled', 'incomplete')),
  current_period_end timestamptz,
  stripe_subscription_id text,
  created_at timestamptz default now()
);

-- Métricas de Uso (Para limites do plano)
create table public.usage_metrics (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references public.organizations(id) not null,
  metric_name text not null, -- Ex: 'users_count', 'storage_used'
  value numeric default 0,
  recorded_at timestamptz default now()
);

-- ==============================================================================
-- 6. INTELIGÊNCIA ARTIFICIAL
-- ==============================================================================

-- Metadados de Relatórios IA
create table public.ai_reports_metadata (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references public.organizations(id) not null,
  report_type text not null, -- Ex: 'cash_flow_forecast', 'expense_anomaly'
  summary text,
  data_source jsonb, -- Snapshot dos dados usados na análise
  insights jsonb, -- Lista de insights gerados
  created_at timestamptz default now()
);

-- ==============================================================================
-- 7. SEGURANÇA (ROW LEVEL SECURITY - RLS)
-- ==============================================================================

-- Função auxiliar para obter o ID da organização do usuário atual
create or replace function public.get_auth_org_id()
returns uuid as $$
  select org_id from public.profiles where id = auth.uid() limit 1;
$$ language sql security definer;

-- Habilitar RLS em todas as tabelas
alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.user_groups enable row level security;
alter table public.bank_accounts enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.goals enable row level security;
alter table public.clients enable row level security;
alter table public.budgets enable row level security;
alter table public.invoices enable row level security;
alter table public.appointments enable row level security;
alter table public.tasks enable row level security;
alter table public.notifications enable row level security;
alter table public.messages_chat enable row level security;
alter table public.subscriptions enable row level security;
alter table public.usage_metrics enable row level security;
alter table public.ai_reports_metadata enable row level security;

-- Políticas de Acesso (Policies)

-- Organizations: Usuários só veem sua própria organização
create policy "Users can view own organization" on public.organizations
  for select using (id = public.get_auth_org_id());

-- Profiles: Usuários veem perfis da mesma organização
create policy "Users can view profiles in same org" on public.profiles
  for select using (org_id = public.get_auth_org_id());

-- Profiles: Usuário pode editar seu próprio perfil
create policy "Users can update own profile" on public.profiles
  for update using (id = auth.uid());

-- Regra Genérica para tabelas com org_id:
-- "Apenas usuários pertencentes à organização podem ver/editar os dados"

-- Bank Accounts
create policy "Org access bank_accounts" on public.bank_accounts
  for all using (org_id = public.get_auth_org_id());

-- Categories
create policy "Org access categories" on public.categories
  for all using (org_id = public.get_auth_org_id());

-- Transactions
create policy "Org access transactions" on public.transactions
  for all using (org_id = public.get_auth_org_id());

-- Goals
create policy "Org access goals" on public.goals
  for all using (org_id = public.get_auth_org_id());

-- Clients
create policy "Org access clients" on public.clients
  for all using (org_id = public.get_auth_org_id());

-- Budgets
create policy "Org access budgets" on public.budgets
  for all using (org_id = public.get_auth_org_id());

-- Invoices
create policy "Org access invoices" on public.invoices
  for all using (org_id = public.get_auth_org_id());

-- Appointments
create policy "Org access appointments" on public.appointments
  for all using (org_id = public.get_auth_org_id());

-- Tasks
create policy "Org access tasks" on public.tasks
  for all using (org_id = public.get_auth_org_id());

-- Notifications (Apenas o próprio usuário vê suas notificações)
create policy "User access own notifications" on public.notifications
  for all using (user_id = auth.uid());

-- Messages Chat
create policy "Org access messages" on public.messages_chat
  for all using (org_id = public.get_auth_org_id());

-- Subscriptions (Apenas leitura para membros, escrita para admins - simplificado aqui para leitura da org)
create policy "Org view subscriptions" on public.subscriptions
  for select using (org_id = public.get_auth_org_id());

-- AI Reports
create policy "Org access ai_reports" on public.ai_reports_metadata
  for all using (org_id = public.get_auth_org_id());

-- ==============================================================================
-- 8. TRIGGERS AUTOMÁTICOS
-- ==============================================================================

-- Trigger para criar Profile automaticamente ao criar User no Auth
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url');
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

