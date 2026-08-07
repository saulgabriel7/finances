-- Adicionar coluna idioma na tabela perfis
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_name = 'perfis' and column_name = 'idioma'
  ) then
    alter table public.perfis
      add column idioma text not null default 'pt';
  end if;
end $$;
