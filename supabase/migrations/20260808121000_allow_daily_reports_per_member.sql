-- Normaliza registros legados antes de trocar a chave de unicidade.
update public.relatorios_testemunho
set nome_integrante = 'Geral da Equipe'
where nome_integrante is null or btrim(nome_integrante) = '';

alter table public.relatorios_testemunho
  alter column nome_integrante set default 'Geral da Equipe',
  alter column nome_integrante set not null;

-- Interrompe com mensagem clara caso o banco tenha duplicidades inesperadas.
do $$
begin
  if exists (
    select 1
    from public.relatorios_testemunho
    group by user_id, data, nome_integrante
    having count(*) > 1
  ) then
    raise exception
      'Existem relatórios duplicados por usuário, data e integrante; revise-os manualmente.';
  end if;
end;
$$;

alter table public.relatorios_testemunho
  drop constraint if exists relatorios_testemunho_user_id_data_key;

alter table public.relatorios_testemunho
  add constraint relatorios_testemunho_user_data_integrante_key
    unique (user_id, data, nome_integrante),
  add constraint relatorios_testemunho_nome_integrante_check
    check (char_length(btrim(nome_integrante)) between 1 and 100)
    not valid;

create index if not exists relatorios_testemunho_user_integrante_data_idx
  on public.relatorios_testemunho
    (user_id, nome_integrante, data desc);
