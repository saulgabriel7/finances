-- Migration: taxas_cambio, config_relatorio_testemunho e relatorios_testemunho

-- 1. Tabela de Cache de Taxas de Câmbio (para BRL)
create table if not exists public.taxas_cambio (
  moeda text primary key,
  taxa_para_brl numeric(18,8) not null,
  atualizado_em timestamptz not null default now(),
  constraint moeda_uppercase check (moeda = upper(moeda))
);

comment on table public.taxas_cambio is 'Cache diário de taxas de conversão para BRL';

alter table public.taxas_cambio enable row level security;

create policy "taxas_cambio acessiveis por qualquer usuario autenticado"
on public.taxas_cambio
for select
to authenticated
using (true);

create policy "taxas_cambio inseriveis/atualizaveis por usuarios autenticados"
on public.taxas_cambio
for all
to authenticated
using (true)
with check (true);

grant select, insert, update on table public.taxas_cambio to authenticated;

-- 2. Tabela de Configuração dos Campos do Relatório Diário de Testemunho do Usuário
create table if not exists public.config_relatorio_testemunho (
  user_id uuid primary key references auth.users(id) on delete cascade,
  campos jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

comment on table public.config_relatorio_testemunho is 'Campos personalizados do relatório diário de testemunho definidos pelo usuário';

alter table public.config_relatorio_testemunho enable row level security;

create policy "configuracao do proprio usuario"
on public.config_relatorio_testemunho
for all
to authenticated
using ((select auth.uid()) = user_id and (select private.is_authorized()))
with check ((select auth.uid()) = user_id and (select private.is_authorized()));

grant select, insert, update, delete on table public.config_relatorio_testemunho to authenticated;

-- 3. Tabela de Registros Diários de Testemunho
create table if not exists public.relatorios_testemunho (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  data date not null,
  respostas jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, data)
);

comment on table public.relatorios_testemunho is 'Relatórios diários de atividades de testemunho salvos por usuário';

alter table public.relatorios_testemunho enable row level security;

create policy "relatorios do proprio usuario"
on public.relatorios_testemunho
for all
to authenticated
using ((select auth.uid()) = user_id and (select private.is_authorized()))
with check ((select auth.uid()) = user_id and (select private.is_authorized()));

grant select, insert, update, delete on table public.relatorios_testemunho to authenticated;

create index if not exists relatorios_testemunho_user_data_idx on public.relatorios_testemunho(user_id, data desc);
