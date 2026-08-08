-- Datas efetivas permitem filtros diário, semanal e personalizado.
-- Para registros legados, usa o primeiro dia do mês de referência já salvo.
alter table public.receitas
  add column data_lancamento date;

alter table public.gastos_avulsos
  add column data_lancamento date;

update public.receitas
set data_lancamento = mes_referencia
where data_lancamento is null;

update public.gastos_avulsos
set data_lancamento = mes_referencia
where data_lancamento is null;

alter table public.receitas
  alter column data_lancamento set default current_date,
  alter column data_lancamento set not null;

alter table public.gastos_avulsos
  alter column data_lancamento set default current_date,
  alter column data_lancamento set not null;

create index receitas_user_data_idx
  on public.receitas (user_id, data_lancamento desc);

create index gastos_avulsos_user_data_idx
  on public.gastos_avulsos (user_id, data_lancamento desc);
