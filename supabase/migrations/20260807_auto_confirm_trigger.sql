-- Trigger automático para confirmar e-mail e autorizar novos usuários automaticamente
create or replace function public.auto_confirm_and_authorize_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Auto-confirma o e-mail no Supabase Auth
  if new.email_confirmed_at is null then
    new.email_confirmed_at := now();
  end if;

  -- Insere o e-mail na allowlist de usuários autorizados
  if new.email is not null then
    insert into public.usuarios_autorizados (email)
    values (lower(trim(new.email)))
    on conflict (email) do nothing;
  end if;

  return new;
end;
$$;

-- Aplica o trigger antes da inserção de qualquer novo usuário no auth.users
drop trigger if exists on_auth_user_created_auto_confirm on auth.users;
create trigger on_auth_user_created_auto_confirm
  before insert on auth.users
  for each row
  execute function public.auto_confirm_and_authorize_user();

-- Atualiza e autoriza retroativamente todos os usuários já existentes que estejam pendentes
update auth.users
set email_confirmed_at = coalesce(email_confirmed_at, now())
where email_confirmed_at is null;

insert into public.usuarios_autorizados (email)
select lower(trim(email))
from auth.users
where email is not null
on conflict (email) do nothing;
