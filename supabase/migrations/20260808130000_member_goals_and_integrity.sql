-- Metas financeiras individuais e histórico de evolução da reserva.
-- A migration é aditiva: não remove nem reinterpreta registros existentes.

alter table public.integrantes_equipe
  add constraint integrantes_equipe_id_user_id_key unique (id, user_id);

create table public.metas_integrantes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  integrante_id uuid not null,
  nome text not null,
  tipo_calculo text not null default 'total',
  valor_periodo numeric(14,2),
  quantidade_periodos integer,
  unidade_periodo text,
  valor_total numeric(14,2) not null,
  reserva_atual numeric(14,2) not null default 0,
  reserva_anterior numeric(14,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint metas_integrantes_owner_fkey
    foreign key (integrante_id, user_id)
    references public.integrantes_equipe (id, user_id)
    on delete restrict,
  constraint metas_integrantes_id_user_id_key unique (id, user_id),
  constraint metas_integrantes_nome_check
    check (char_length(btrim(nome)) between 1 and 100),
  constraint metas_integrantes_tipo_calculo_check
    check (tipo_calculo in ('periodo', 'total')),
  constraint metas_integrantes_valores_check
    check (
      valor_total > 0
      and reserva_atual >= 0
      and reserva_anterior >= 0
      and (
        (
          tipo_calculo = 'periodo'
          and valor_periodo > 0
          and quantidade_periodos > 0
          and char_length(btrim(unidade_periodo)) between 1 and 30
          and valor_total = round(valor_periodo * quantidade_periodos, 2)
        )
        or (
          tipo_calculo = 'total'
          and valor_periodo is null
          and quantidade_periodos is null
          and unidade_periodo is null
        )
      )
    )
);

comment on table public.metas_integrantes is
  'Metas financeiras pessoais dos integrantes, independentes do caixa da equipe.';

create table public.historico_reservas_integrantes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  meta_id uuid not null,
  valor_anterior numeric(14,2) not null check (valor_anterior >= 0),
  valor_novo numeric(14,2) not null check (valor_novo >= 0),
  created_at timestamptz not null default now(),
  constraint historico_reservas_meta_owner_fkey
    foreign key (meta_id, user_id)
    references public.metas_integrantes (id, user_id)
    on delete cascade
);

comment on table public.historico_reservas_integrantes is
  'Histórico imutável das alterações de reserva de cada meta individual.';

create or replace function public.track_member_goal_reserve()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.reserva_atual is distinct from old.reserva_atual then
    new.reserva_anterior := old.reserva_atual;
    new.updated_at := now();

    insert into public.historico_reservas_integrantes (
      user_id,
      meta_id,
      valor_anterior,
      valor_novo
    ) values (
      new.user_id,
      new.id,
      old.reserva_atual,
      new.reserva_atual
    );
  end if;

  return new;
end;
$$;

revoke all on function public.track_member_goal_reserve() from public;

create trigger track_member_goal_reserve_before_update
before update of reserva_atual on public.metas_integrantes
for each row
execute function public.track_member_goal_reserve();

alter table public.metas_integrantes enable row level security;
alter table public.historico_reservas_integrantes enable row level security;

create policy "metas do proprio usuario autorizado"
on public.metas_integrantes
for all
to authenticated
using (
  (select auth.uid()) = user_id
  and (select private.is_authorized())
)
with check (
  (select auth.uid()) = user_id
  and (select private.is_authorized())
);

create policy "historico de metas do proprio usuario autorizado"
on public.historico_reservas_integrantes
for select
to authenticated
using (
  (select auth.uid()) = user_id
  and (select private.is_authorized())
);

grant select, insert, update, delete on table public.metas_integrantes to authenticated;
grant select on table public.historico_reservas_integrantes to authenticated;

create index metas_integrantes_user_member_idx
  on public.metas_integrantes (user_id, integrante_id, created_at);

create index historico_reservas_user_meta_created_idx
  on public.historico_reservas_integrantes (user_id, meta_id, created_at desc);

-- Restringe novos valores inválidos sem bloquear a migration por dados legados.
alter table public.perfis
  add constraint perfis_idioma_check
    check (idioma in ('pt', 'en', 'es', 'ja', 'ko'))
    not valid;

alter table public.equipe_missao
  add constraint equipe_missao_valores_check
    check (
      char_length(btrim(nome_equipe)) between 1 and 100
      and char_length(btrim(pais_destino)) between 1 and 100
      and diaria_por_pessoa >= 0
      and dias_estadia > 0
      and passagem_volta_por_pessoa >= 0
      and moeda_estadia ~ '^[A-Z]{3}$'
    )
    not valid;

alter table public.integrantes_equipe
  add constraint integrantes_equipe_nome_normalizado_check
    check (char_length(btrim(nome)) between 1 and 100)
    not valid;

alter table public.conversas_chat
  add constraint conversas_chat_titulo_check
    check (char_length(btrim(titulo)) between 1 and 100)
    not valid;

-- Taxas são globais: usuários autenticados podem ler, mas não adulterar o cache.
drop policy if exists "taxas_cambio inseriveis/atualizaveis por usuarios autenticados"
  on public.taxas_cambio;

revoke insert, update, delete on table public.taxas_cambio from authenticated;
