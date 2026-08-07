-- Migration: equipe_missao, integrantes_equipe e campos de vinculo por integrante

-- 1. Tabela de Dados da Equipe e Orçamento da Missão
create table if not exists public.equipe_missao (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nome_equipe text not null default 'Equipe de Missão',
  pais_destino text not null default 'Brasil',
  diaria_por_pessoa numeric(14,2) not null default 0,
  valor_estadia numeric(14,2) not null default 0,
  dias_estadia integer not null default 1,
  data_chegada date,
  moeda_estadia text not null default 'BRL',
  passagem_volta_por_pessoa numeric(14,2) not null default 0,
  valor_passagem_volta numeric(14,2) not null default 0,
  data_limite_passagem_volta date,
  passagem_volta_paga boolean not null default false,
  updated_at timestamptz not null default now()
);

comment on table public.equipe_missao is 'Dados da equipe, orçamento da estadia por pessoa, chegada, passagem de volta e retorno ao Brasil';

alter table public.equipe_missao enable row level security;

create policy "equipe do proprio usuario"
on public.equipe_missao
for all
to authenticated
using ((select auth.uid()) = user_id and (select private.is_authorized()))
with check ((select auth.uid()) = user_id and (select private.is_authorized()));

grant select, insert, update, delete on table public.equipe_missao to authenticated;

-- 2. Tabela de Integrantes da Equipe
create table if not exists public.integrantes_equipe (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 100),
  created_at timestamptz not null default now()
);

comment on table public.integrantes_equipe is 'Integrantes da equipe de missão';

alter table public.integrantes_equipe enable row level security;

create policy "integrantes do proprio usuario"
on public.integrantes_equipe
for all
to authenticated
using ((select auth.uid()) = user_id and (select private.is_authorized()))
with check ((select auth.uid()) = user_id and (select private.is_authorized()));

grant select, insert, update, delete on table public.integrantes_equipe to authenticated;

create index if not exists integrantes_equipe_user_idx on public.integrantes_equipe(user_id);

-- 3. Adicionar coluna nome_integrante em relatorios_testemunho, receitas e gastos_avulsos se não existir
alter table public.relatorios_testemunho add column if not exists nome_integrante text;
alter table public.receitas add column if not exists nome_integrante text;
alter table public.gastos_avulsos add column if not exists nome_integrante text;
