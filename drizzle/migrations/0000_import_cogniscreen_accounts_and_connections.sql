create type public.app_role as enum ('older_adult', 'family_member', 'care_professional');
create type public.account_type as enum ('independent', 'with_family', 'professional_care');
create type public.connection_kind as enum ('family', 'professional');
create type public.connection_status as enum ('pending', 'active', 'declined', 'revoked');
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default '' check (char_length(display_name) <= 100),
 account_type public.account_type,
 organization text check (char_length(organization) <= 150),
 username text check (username is null or username ~ '^[a-z0-9_.]{3,30}$'),
 onboarded boolean not null default false,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create unique index profiles_username_key on public.profiles (username);
create policy "Own profile read" on public.profiles for select to authenticated using (auth.uid() = id);
create policy "Own profile insert" on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "Own profile update" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create table public.user_roles (
 id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade not null,
 role public.app_role not null, created_at timestamptz not null default now(), unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Own roles read" on public.user_roles for select to authenticated using (auth.uid() = user_id);
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
 select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role from public, anon;
grant execute on function public.has_role to authenticated, service_role;
create or replace function public.choose_account(_role public.app_role, _account_type public.account_type, _display_name text, _organization text)
returns void language plpgsql security definer set search_path = public as $$
begin
 if auth.uid() is null then raise exception 'Not signed in'; end if;
 if exists (select 1 from public.user_roles where user_id = auth.uid()) then raise exception 'Account type already chosen'; end if;
 if _role = 'older_adult' and _account_type is null then raise exception 'Account type required'; end if;
 insert into public.user_roles(user_id, role) values (auth.uid(), _role);
 insert into public.profiles(id, display_name, account_type, organization)
 values (auth.uid(), left(coalesce(_display_name, ''), 100),
 case when _role = 'older_adult' then _account_type else null end,
 case when _role = 'care_professional' then left(_organization, 150) else null end)
 on conflict (id) do update set display_name = case when excluded.display_name <> '' then excluded.display_name else profiles.display_name end,
 account_type = excluded.account_type, organization = excluded.organization, updated_at = now();
end $$;
revoke execute on function public.choose_account from anon, public;
grant execute on function public.choose_account to authenticated;
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare _uname text := lower(nullif(new.raw_user_meta_data->>'username', ''));
begin
 insert into public.profiles(id, display_name, username)
 values (new.id, left(coalesce(new.raw_user_meta_data->>'display_name', new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''), 100),
 case when _uname ~ '^[a-z0-9_.]{3,30}$' then _uname else null end) on conflict (id) do nothing;
 return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
create or replace function public.username_available(_username text)
returns boolean language sql stable security definer set search_path = public as $$
 select not exists (select 1 from public.profiles where username = lower(_username))
$$;
revoke execute on function public.username_available from public;
grant execute on function public.username_available to anon, authenticated, service_role;
create table public.trusted_contacts (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null,
 name text not null check (char_length(name) between 1 and 100), relationship text check (char_length(relationship) <= 60),
 phone text check (char_length(phone) <= 30), email text check (char_length(email) <= 255),
 emergency_contact boolean not null default false, created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.trusted_contacts to authenticated;
grant all on public.trusted_contacts to service_role;
alter table public.trusted_contacts enable row level security;
create policy "Own contacts read" on public.trusted_contacts for select to authenticated using (auth.uid() = owner_id);
create policy "Own contacts insert" on public.trusted_contacts for insert to authenticated with check (auth.uid() = owner_id and public.has_role(auth.uid(), 'older_adult'));
create policy "Own contacts update" on public.trusted_contacts for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "Own contacts delete" on public.trusted_contacts for delete to authenticated using (auth.uid() = owner_id);
create table public.care_connections (
 id uuid primary key default gen_random_uuid(), older_adult_id uuid not null, member_id uuid,
 kind public.connection_kind not null, invite_email text not null check (char_length(invite_email) <= 255),
 invite_token uuid not null unique default gen_random_uuid(), status public.connection_status not null default 'pending',
 share_journal boolean not null default false, share_recordings boolean not null default false,
 share_life_story boolean not null default false, share_care_plan boolean not null default false,
 share_appointments boolean not null default false, emergency_notify boolean not null default false,
 created_at timestamptz not null default now(), responded_at timestamptz, unique (older_adult_id, invite_email)
);
grant select, insert, update, delete on public.care_connections to authenticated;
grant all on public.care_connections to service_role;
alter table public.care_connections enable row level security;
create policy "Older adult reads own connections" on public.care_connections for select to authenticated using (auth.uid() = older_adult_id);
create policy "Member reads own connections" on public.care_connections for select to authenticated using (auth.uid() = member_id);
create policy "Older adult creates invitations" on public.care_connections for insert to authenticated with check (auth.uid() = older_adult_id and public.has_role(auth.uid(), 'older_adult') and member_id is null and status = 'pending');
create policy "Older adult manages sharing" on public.care_connections for update to authenticated using (auth.uid() = older_adult_id) with check (auth.uid() = older_adult_id);
create policy "Older adult deletes connections" on public.care_connections for delete to authenticated using (auth.uid() = older_adult_id);
create or replace function public.guard_connection_update()
returns trigger language plpgsql set search_path = public as $$
begin
 if current_setting('cogniscreen.accepting', true) = 'on' then return new; end if;
 if new.member_id is distinct from old.member_id or new.invite_token <> old.invite_token or new.older_adult_id <> old.older_adult_id or new.kind <> old.kind then raise exception 'These fields cannot be changed'; end if;
 if new.status not in ('revoked') and new.status <> old.status then raise exception 'Only revoking is allowed here'; end if;
 return new;
end $$;
create trigger guard_connection_update before update on public.care_connections for each row execute function public.guard_connection_update();
create or replace function public.get_invitation(_token uuid)
returns table(kind public.connection_kind, status public.connection_status, inviter_name text, invite_email text)
language sql stable security definer set search_path = public as $$
 select c.kind, c.status, p.display_name, c.invite_email from public.care_connections c left join public.profiles p on p.id = c.older_adult_id
 where c.invite_token = _token and lower(c.invite_email) = lower(coalesce(auth.jwt()->>'email', ''))
$$;
revoke execute on function public.get_invitation from anon, public;
grant execute on function public.get_invitation to authenticated;
create or replace function public.respond_invitation(_token uuid, _accept boolean)
returns void language plpgsql security definer set search_path = public as $$
declare c public.care_connections;
begin
 if auth.uid() is null then raise exception 'Not signed in'; end if;
 select * into c from public.care_connections where invite_token = _token for update;
 if not found or lower(c.invite_email) <> lower(coalesce(auth.jwt()->>'email', '')) then raise exception 'Invitation not found for this account'; end if;
 if c.status <> 'pending' then raise exception 'This invitation is no longer open'; end if;
 if c.older_adult_id = auth.uid() then raise exception 'You cannot accept your own invitation'; end if;
 if _accept and not public.has_role(auth.uid(), case c.kind when 'family' then 'family_member'::public.app_role else 'care_professional'::public.app_role end) then raise exception 'This invitation needs a compatible account'; end if;
 perform set_config('cogniscreen.accepting', 'on', true);
 update public.care_connections set member_id = case when _accept then auth.uid() else null end,
 status = case when _accept then 'active'::public.connection_status else 'declined'::public.connection_status end,
 responded_at = now() where id = c.id;
 perform set_config('cogniscreen.accepting', 'off', true);
end $$;
revoke execute on function public.respond_invitation from anon, public;
grant execute on function public.respond_invitation to authenticated;
create policy "Connected members read older adult profile" on public.profiles for select to authenticated using (exists (select 1 from public.care_connections c where c.older_adult_id = profiles.id and c.member_id = auth.uid() and c.status = 'active'));
