-- Support-person (partner) linking, the way Flo and Clue do it:
-- the mother creates a private code in her app and sends it; the support person
-- signs up with their own account and enters the code. The mother can stop
-- sharing at any time. The support person only ever sees a short, read-only
-- summary, and only while she has partner sharing switched on.

-- ---------------------------------------------------------------------------
-- An account's role is fixed at sign-up
-- ---------------------------------------------------------------------------
create or replace function public.keep_profile_role()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role then
    raise exception 'role_locked' using hint = 'A mother account and a support-person account are separate. Create a new account instead.';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_keep_role on public.profiles;
create trigger profiles_keep_role
  before update on public.profiles
  for each row execute function public.keep_profile_role();

-- ---------------------------------------------------------------------------
-- Links
-- ---------------------------------------------------------------------------
create table if not exists public.partner_links (
  id uuid primary key default gen_random_uuid(),
  mother_id uuid not null references auth.users (id) on delete cascade,
  -- 6 characters, no 0/O/1/I so it is easy to read out over the phone.
  code text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  partner_id uuid references auth.users (id) on delete cascade,
  relationship text check (relationship in ('partner', 'mother', 'sister', 'friend', 'other')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  revoked_at timestamptz,
  check (partner_id is null or partner_id <> mother_id)
);

comment on table public.partner_links is 'Invite codes and links between a mother and one support person. Changed only through the functions below.';

-- One open link per mother and one per support person.
create unique index if not exists partner_links_one_per_mother on public.partner_links (mother_id) where revoked_at is null;
create unique index if not exists partner_links_one_per_partner on public.partner_links (partner_id) where revoked_at is null and partner_id is not null;

alter table public.partner_links enable row level security;
create policy "Own partner links: read" on public.partner_links for select to authenticated
  using ((select auth.uid()) in (mother_id, partner_id));
revoke insert, update, delete on public.partner_links from authenticated, anon;

-- ---------------------------------------------------------------------------
-- Mother: create (or replace) her invite code
-- ---------------------------------------------------------------------------
create or replace function public.create_partner_invite()
returns table (code text, expires_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text;
  tries int := 0;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  if not exists (select 1 from public.profiles p where p.id = me and p.role = 'mother') then
    raise exception 'mothers_only';
  end if;
  if exists (select 1 from public.partner_links l where l.mother_id = me and l.revoked_at is null and l.accepted_at is not null) then
    raise exception 'already_linked';
  end if;

  -- A new code replaces any code she has not used yet.
  update public.partner_links l set revoked_at = now()
   where l.mother_id = me and l.revoked_at is null and l.accepted_at is null;

  loop
    v_code := '';
    for i in 1..6 loop
      v_code := v_code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.partner_links l where l.code = v_code);
    tries := tries + 1;
    if tries > 20 then raise exception 'try_again'; end if;
  end loop;

  insert into public.partner_links (mother_id, code) values (me, v_code);
  -- Creating a code is how she chooses to share.
  update public.profiles p set consent_partner_sharing = true where p.id = me;

  return query select l.code, l.expires_at from public.partner_links l where l.code = v_code;
end;
$$;

-- ---------------------------------------------------------------------------
-- Support person: use a code
-- ---------------------------------------------------------------------------
create or replace function public.redeem_partner_invite(p_code text, p_relationship text default 'other')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  v_link public.partner_links;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  if not exists (select 1 from public.profiles p where p.id = me and p.role = 'partner') then
    raise exception 'partners_only';
  end if;
  if exists (select 1 from public.partner_links l where l.partner_id = me and l.revoked_at is null) then
    raise exception 'already_linked';
  end if;

  select * into v_link from public.partner_links l
   where l.code = upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'))
     and l.revoked_at is null and l.accepted_at is null and l.expires_at > now()
   for update;
  if not found then raise exception 'invalid_code'; end if;

  update public.partner_links l
     set partner_id = me,
         accepted_at = now(),
         relationship = case when p_relationship in ('partner', 'mother', 'sister', 'friend', 'other') then p_relationship else 'other' end
   where l.id = v_link.id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Either person: stop sharing
-- ---------------------------------------------------------------------------
create or replace function public.end_partner_link()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  update public.partner_links l set revoked_at = now()
   where l.revoked_at is null and auth.uid() in (l.mother_id, l.partner_id);
end;
$$;

-- ---------------------------------------------------------------------------
-- Mother: her current code or linked support person
-- ---------------------------------------------------------------------------
create or replace function public.my_partner_link()
returns table (code text, expires_at timestamptz, accepted_at timestamptz, partner_first_name text, relationship text)
language sql
stable
security definer
set search_path = ''
as $$
  select l.code, l.expires_at, l.accepted_at, split_part(coalesce(pp.full_name, ''), ' ', 1), l.relationship
    from public.partner_links l
    left join public.profiles pp on pp.id = l.partner_id
   where l.mother_id = auth.uid() and l.revoked_at is null
     and (l.accepted_at is not null or l.expires_at > now())
   limit 1;
$$;

-- ---------------------------------------------------------------------------
-- Support person: the short, read-only summary she shares
-- ---------------------------------------------------------------------------
create or replace function public.partner_shared_view()
returns table (
  mother_first_name text, journey public.neema_journey, sharing boolean,
  due_date date, doctor_due_date date, status public.pregnancy_status, outcome_date date, baby_nickname text,
  relationship text, linked_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select split_part(coalesce(m.full_name, ''), ' ', 1),
         m.journey,
         m.consent_partner_sharing,
         case when m.consent_partner_sharing then pr.due_date end,
         case when m.consent_partner_sharing then pr.doctor_due_date end,
         case when m.consent_partner_sharing then pr.status end,
         case when m.consent_partner_sharing then pr.outcome_date end,
         case when m.consent_partner_sharing then pr.baby_nickname end,
         l.relationship,
         l.accepted_at
    from public.partner_links l
    join public.profiles m on m.id = l.mother_id
    left join lateral (
      select p.* from public.pregnancies p
       where p.user_id = l.mother_id and p.status in ('active', 'born')
       order by (p.status = 'active') desc, p.outcome_date desc nulls last
       limit 1
    ) pr on true
   where l.partner_id = auth.uid() and l.revoked_at is null and l.accepted_at is not null
   limit 1;
$$;

revoke all on function public.create_partner_invite() from public, anon;
revoke all on function public.redeem_partner_invite(text, text) from public, anon;
revoke all on function public.end_partner_link() from public, anon;
revoke all on function public.my_partner_link() from public, anon;
revoke all on function public.partner_shared_view() from public, anon;
grant execute on function public.create_partner_invite() to authenticated;
grant execute on function public.redeem_partner_invite(text, text) to authenticated;
grant execute on function public.end_partner_link() to authenticated;
grant execute on function public.my_partner_link() to authenticated;
grant execute on function public.partner_shared_view() to authenticated;
