-- Tabela de Conversas do Chat (Tópicos)
create table if not exists public.conversas_chat (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  titulo text not null default 'Nova conversa',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- RLS para conversas_chat
alter table public.conversas_chat enable row level security;

create policy "Usuário pode visualizar suas próprias conversas"
  on public.conversas_chat for select
  using (auth.uid() = user_id);

create policy "Usuário pode criar suas próprias conversas"
  on public.conversas_chat for insert
  with check (auth.uid() = user_id);

create policy "Usuário pode atualizar suas próprias conversas"
  on public.conversas_chat for update
  using (auth.uid() = user_id);

create policy "Usuário pode excluir suas próprias conversas"
  on public.conversas_chat for delete
  using (auth.uid() = user_id);

-- Adicionar conversa_id em mensagens_chat se não existir
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_name = 'mensagens_chat' and column_name = 'conversa_id'
  ) then
    alter table public.mensagens_chat
      add column conversa_id uuid references public.conversas_chat(id) on delete cascade;
  end if;
end $$;
