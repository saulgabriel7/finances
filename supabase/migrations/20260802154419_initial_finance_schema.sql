-- Fechou!: schema financeiro multiusuário com convite e isolamento por RLS.
create extension if not exists pgcrypto;
create schema if not exists private;

create table public.usuarios_autorizados (
  email text primary key,
  created_at timestamptz not null default now(),
  constraint email_normalizado check (email = lower(trim(email)))
);

comment on table public.usuarios_autorizados is
  'Allowlist do MVP. Gerenciada apenas pelo Table Editor/SQL do Supabase.';

alter table public.usuarios_autorizados enable row level security;

create policy "usuario consulta apenas o proprio convite"
on public.usuarios_autorizados
for select
to authenticated
using (email = lower(coalesce((select auth.jwt() ->> 'email'), '')));

create or replace function private.is_authorized()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
    and exists (
      select 1
      from public.usuarios_autorizados ua
      where ua.email = lower(coalesce((select auth.jwt() ->> 'email'), ''))
    );
$$;

revoke all on function private.is_authorized() from public;
grant usage on schema private to authenticated;
grant execute on function private.is_authorized() to authenticated;

create table public.perfis (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 100),
  onboarding_concluido boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.reservas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 100),
  valor numeric(14,2) not null check (valor >= 0),
  local_aplicacao text check (char_length(local_aplicacao) <= 180),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.despesas_recorrentes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 100),
  valor_mensal numeric(14,2) not null check (valor_mensal > 0),
  categoria text not null default 'Outros' check (char_length(categoria) between 1 and 50),
  dia_vencimento smallint check (dia_vencimento between 1 and 31),
  inicio_em date not null default date_trunc('month', current_date)::date,
  ativa boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.despesas_parceladas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 100),
  valor_mensal numeric(14,2) not null check (valor_mensal > 0),
  categoria text not null default 'Outros' check (char_length(categoria) between 1 and 50),
  dia_vencimento smallint check (dia_vencimento between 1 and 31),
  mes_inicio date not null,
  mes_fim date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint periodo_parcelamento_valido check (mes_fim >= mes_inicio)
);

create table public.gastos_avulsos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 100),
  valor numeric(14,2) not null check (valor > 0),
  categoria text not null default 'Outros' check (char_length(categoria) between 1 and 50),
  mes_referencia date not null,
  observacao text check (char_length(observacao) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.receitas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 100),
  valor numeric(14,2) not null check (valor > 0),
  mes_referencia date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.pagamentos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tipo_despesa text not null check (tipo_despesa in ('recorrente', 'parcelada', 'avulsa')),
  despesa_id uuid not null,
  mes_referencia date not null,
  pago boolean not null default false,
  pago_em timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, tipo_despesa, despesa_id, mes_referencia)
);

create table public.mensagens_chat (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  conteudo text not null check (char_length(conteudo) between 1 and 12000),
  created_at timestamptz not null default now()
);

-- Toda tabela exposta recebe RLS. A policy combina propriedade + convite ativo.
alter table public.perfis enable row level security;
alter table public.reservas enable row level security;
alter table public.despesas_recorrentes enable row level security;
alter table public.despesas_parceladas enable row level security;
alter table public.gastos_avulsos enable row level security;
alter table public.receitas enable row level security;
alter table public.pagamentos enable row level security;
alter table public.mensagens_chat enable row level security;

create policy "dados do proprio usuario" on public.perfis
for all to authenticated
using ((select auth.uid()) = user_id and (select private.is_authorized()))
with check ((select auth.uid()) = user_id and (select private.is_authorized()));

create policy "dados do proprio usuario" on public.reservas
for all to authenticated
using ((select auth.uid()) = user_id and (select private.is_authorized()))
with check ((select auth.uid()) = user_id and (select private.is_authorized()));

create policy "dados do proprio usuario" on public.despesas_recorrentes
for all to authenticated
using ((select auth.uid()) = user_id and (select private.is_authorized()))
with check ((select auth.uid()) = user_id and (select private.is_authorized()));

create policy "dados do proprio usuario" on public.despesas_parceladas
for all to authenticated
using ((select auth.uid()) = user_id and (select private.is_authorized()))
with check ((select auth.uid()) = user_id and (select private.is_authorized()));

create policy "dados do proprio usuario" on public.gastos_avulsos
for all to authenticated
using ((select auth.uid()) = user_id and (select private.is_authorized()))
with check ((select auth.uid()) = user_id and (select private.is_authorized()));

create policy "dados do proprio usuario" on public.receitas
for all to authenticated
using ((select auth.uid()) = user_id and (select private.is_authorized()))
with check ((select auth.uid()) = user_id and (select private.is_authorized()));

create policy "dados do proprio usuario" on public.pagamentos
for all to authenticated
using ((select auth.uid()) = user_id and (select private.is_authorized()))
with check ((select auth.uid()) = user_id and (select private.is_authorized()));

create policy "dados do proprio usuario" on public.mensagens_chat
for all to authenticated
using ((select auth.uid()) = user_id and (select private.is_authorized()))
with check ((select auth.uid()) = user_id and (select private.is_authorized()));

-- Privilégios da Data API. RLS continua sendo a barreira efetiva por linha.
revoke all on table public.usuarios_autorizados from anon, authenticated;
grant select on table public.usuarios_autorizados to authenticated;
grant select, insert, update, delete on table
  public.perfis,
  public.reservas,
  public.despesas_recorrentes,
  public.despesas_parceladas,
  public.gastos_avulsos,
  public.receitas,
  public.pagamentos,
  public.mensagens_chat
to authenticated;

create index reservas_user_id_idx on public.reservas(user_id);
create index recorrentes_user_id_idx on public.despesas_recorrentes(user_id);
create index parceladas_user_periodo_idx on public.despesas_parceladas(user_id, mes_inicio, mes_fim);
create index avulsos_user_mes_idx on public.gastos_avulsos(user_id, mes_referencia);
create index receitas_user_mes_idx on public.receitas(user_id, mes_referencia);
create index pagamentos_user_mes_idx on public.pagamentos(user_id, mes_referencia);
create index chat_user_created_idx on public.mensagens_chat(user_id, created_at desc);
