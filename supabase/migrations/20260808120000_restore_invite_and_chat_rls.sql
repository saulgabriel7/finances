-- Restaura o modelo de acesso por convite.
-- Entradas existentes em usuarios_autorizados são preservadas para revisão manual.
drop trigger if exists on_auth_user_created_auto_confirm on auth.users;
drop function if exists public.auto_confirm_and_authorize_user();

-- Conversas devem pertencer ao usuário e exigir convite ainda ativo.
drop policy if exists "Usuário pode visualizar suas próprias conversas"
  on public.conversas_chat;
drop policy if exists "Usuário pode criar suas próprias conversas"
  on public.conversas_chat;
drop policy if exists "Usuário pode atualizar suas próprias conversas"
  on public.conversas_chat;
drop policy if exists "Usuário pode excluir suas próprias conversas"
  on public.conversas_chat;

create policy "conversas do proprio usuario autorizado"
on public.conversas_chat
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

grant select, insert, update, delete
on table public.conversas_chat
to authenticated;

-- Permite uma FK composta que garante que mensagem e conversa tenham o
-- mesmo proprietário.
alter table public.conversas_chat
  add constraint conversas_chat_id_user_id_key unique (id, user_id);

alter table public.mensagens_chat
  add constraint mensagens_chat_conversa_required_check
    check (conversa_id is not null) not valid,
  add constraint mensagens_chat_conversa_owner_fkey
    foreign key (conversa_id, user_id)
    references public.conversas_chat (id, user_id)
    on delete cascade
    not valid;

-- NOT VALID preserva registros legados, mas as regras já são exigidas
-- para novas mensagens.
create index if not exists conversas_chat_user_updated_idx
  on public.conversas_chat (user_id, updated_at desc);

create index if not exists mensagens_chat_conversa_created_idx
  on public.mensagens_chat (user_id, conversa_id, created_at);
