
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  org_type text not null default 'ngo' check (org_type in ('ngo','international','university','consultancy','other')),
  country text check (char_length(country) <= 80),
  website text check (char_length(website) <= 200),
  plan text not null default 'free' check (plan in ('free','pro','organization')),
  brand_color text check (brand_color ~ '^#[0-9a-fA-F]{6}$'),
  logo_path text,
  report_footer text check (char_length(report_footer) <= 200),
  created_at timestamptz not null default now()
);
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text check (char_length(full_name) <= 120),
  job_title text check (char_length(job_title) <= 120),
  current_org_id uuid references public.organizations(id) on delete set null,
  created_at timestamptz not null default now()
);
create index profiles_current_org_idx on public.profiles(current_org_id);
create table public.organization_members (
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','admin','member')),
  created_at timestamptz not null default now(),
  primary key (user_id, org_id)
);
create index organization_members_org_idx on public.organization_members(org_id);
create table public.organization_invites (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  org_name text not null default '',
  email text not null check (char_length(email) between 3 and 255),
  role text not null default 'member' check (role in ('admin','member')),
  created_at timestamptz not null default now(),
  unique (org_id, email)
);
create index organization_invites_email_idx on public.organization_invites(email);
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  code text check (char_length(code) <= 40),
  description text not null default '' check (char_length(description) <= 5000),
  objectives text[] not null default '{}',
  challenges text not null default '' check (char_length(challenges) <= 5000),
  sector text check (char_length(sector) <= 100),
  donor text check (char_length(donor) <= 160),
  location text check (char_length(location) <= 160),
  status text not null default 'planning' check (status in ('planning','active','on_hold','completed')),
  start_date date not null,
  end_date date not null,
  budget numeric(14,2) not null default 0 check (budget >= 0),
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  check (end_date >= start_date),
  unique (id, org_id)
);
create index projects_org_idx on public.projects(org_id, created_at desc);
create table public.activities (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  project_id uuid not null,
  title text not null check (char_length(title) between 1 and 240),
  responsible text check (char_length(responsible) <= 120),
  due_date date,
  status text not null default 'not_started' check (status in ('not_started','in_progress','done','delayed')),
  progress integer not null default 0 check (progress between 0 and 100),
  notes text check (char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  foreign key (project_id, org_id) references public.projects(id, org_id) on delete cascade
);
create index activities_project_idx on public.activities(project_id, org_id);
create index activities_org_idx on public.activities(org_id);
create table public.datasets (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  project_id uuid not null,
  name text not null check (char_length(name) between 1 and 160),
  source text not null default 'manual' check (source in ('manual','upload')),
  columns jsonb not null default '[]' check (jsonb_typeof(columns) = 'array'),
  file_path text,
  file_name text,
  created_at timestamptz not null default now(),
  foreign key (project_id, org_id) references public.projects(id, org_id) on delete cascade,
  unique (id, org_id)
);
create index datasets_project_idx on public.datasets(project_id, org_id);
create index datasets_org_idx on public.datasets(org_id, created_at desc);
create table public.dataset_rows (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  dataset_id uuid not null,
  position bigint not null default (extract(epoch from clock_timestamp()) * 1000)::bigint,
  data jsonb not null default '{}' check (jsonb_typeof(data) = 'object'),
  foreign key (dataset_id, org_id) references public.datasets(id, org_id) on delete cascade
);
create index dataset_rows_dataset_idx on public.dataset_rows(dataset_id, position, id);
create index dataset_rows_org_idx on public.dataset_rows(org_id);
create table public.indicators (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  project_id uuid not null,
  name text not null check (char_length(name) between 1 and 240),
  unit text not null default '' check (char_length(unit) <= 40),
  baseline numeric not null default 0,
  target numeric not null,
  source text not null default 'manual' check (source in ('manual','dataset')),
  aggregation text not null default 'sum' check (aggregation in ('sum','average','latest','count')),
  dataset_id uuid,
  dataset_column text,
  created_at timestamptz not null default now(),
  foreign key (project_id, org_id) references public.projects(id, org_id) on delete cascade,
  foreign key (dataset_id, org_id) references public.datasets(id, org_id) on delete set null (dataset_id),
  unique (id, org_id)
);
create index indicators_project_idx on public.indicators(project_id, org_id);
create index indicators_org_idx on public.indicators(org_id);
create index indicators_dataset_idx on public.indicators(dataset_id);
create table public.indicator_readings (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  indicator_id uuid not null,
  recorded_on date not null default current_date,
  value numeric not null,
  note text check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  foreign key (indicator_id, org_id) references public.indicators(id, org_id) on delete cascade
);
create index indicator_readings_indicator_idx on public.indicator_readings(indicator_id, recorded_on);
create index indicator_readings_org_idx on public.indicator_readings(org_id);
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  project_id uuid not null,
  category text not null check (char_length(category) between 1 and 80),
  description text check (char_length(description) <= 300),
  amount numeric(14,2) not null check (amount > 0),
  spent_on date not null default current_date,
  created_at timestamptz not null default now(),
  foreign key (project_id, org_id) references public.projects(id, org_id) on delete cascade
);
create index expenses_project_idx on public.expenses(project_id, spent_on);
create index expenses_org_idx on public.expenses(org_id);
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  project_id uuid not null,
  title text not null check (char_length(title) between 1 and 240),
  report_type text not null check (report_type in ('donor','narrative','dashboard')),
  status text not null default 'draft' check (status in ('draft','final')),
  sections jsonb not null default '[]' check (jsonb_typeof(sections) = 'array'),
  stats jsonb not null default '{}',
  is_demo boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (project_id, org_id) references public.projects(id, org_id) on delete cascade
);
create index reports_org_idx on public.reports(org_id, created_at desc);
create index reports_project_idx on public.reports(project_id, org_id);
create index reports_created_by_idx on public.reports(created_by);
create table public.report_events (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null,
  created_at timestamptz not null default now()
);
create index report_events_org_idx on public.report_events(org_id, created_at);
create table public.support_requests (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null default auth.uid(),
  subject text not null check (char_length(subject) between 1 and 160),
  message text not null check (char_length(message) between 1 and 4000),
  priority text not null default 'standard' check (priority in ('standard','priority')),
  status text not null default 'open' check (status in ('open','closed')),
  created_at timestamptz not null default now()
);
create index support_requests_org_idx on public.support_requests(org_id, created_at desc);

revoke all on public.organizations, public.profiles, public.organization_members, public.organization_invites, public.projects, public.activities, public.datasets, public.dataset_rows, public.indicators, public.indicator_readings, public.expenses, public.reports, public.report_events, public.support_requests from anon, authenticated;
grant select, update (name, org_type, country, website, brand_color, logo_path, report_footer) on public.organizations to authenticated;
grant select, update (full_name, job_title, current_org_id) on public.profiles to authenticated;
grant select, delete, update (role) on public.organization_members to authenticated;
grant select, delete, insert (org_id, email, role) on public.organization_invites to authenticated;
grant select, insert, update, delete on public.projects, public.activities, public.datasets, public.dataset_rows, public.indicators, public.indicator_readings, public.expenses to authenticated;
grant select, delete, update (title, sections, status) on public.reports to authenticated;
grant select, insert (org_id, subject, message) on public.support_requests to authenticated;
grant all on public.organizations, public.profiles, public.organization_members, public.organization_invites, public.projects, public.activities, public.datasets, public.dataset_rows, public.indicators, public.indicator_readings, public.expenses, public.reports, public.report_events, public.support_requests to service_role;

create function public.user_org_ids() returns setof uuid language sql stable security definer set search_path = public as $$
  select org_id from organization_members where user_id = auth.uid() $$;
create function public.user_admin_org_ids() returns setof uuid language sql stable security definer set search_path = public as $$
  select org_id from organization_members where user_id = auth.uid() and role in ('owner','admin') $$;
create function public.user_owner_org_ids() returns setof uuid language sql stable security definer set search_path = public as $$
  select org_id from organization_members where user_id = auth.uid() and role = 'owner' $$;
revoke execute on function public.user_org_ids(), public.user_admin_org_ids(), public.user_owner_org_ids() from public, anon;
grant execute on function public.user_org_ids(), public.user_admin_org_ids(), public.user_owner_org_ids() to authenticated, service_role;

alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.organization_members enable row level security;
alter table public.organization_invites enable row level security;
alter table public.projects enable row level security;
alter table public.activities enable row level security;
alter table public.datasets enable row level security;
alter table public.dataset_rows enable row level security;
alter table public.indicators enable row level security;
alter table public.indicator_readings enable row level security;
alter table public.expenses enable row level security;
alter table public.reports enable row level security;
alter table public.report_events enable row level security;
alter table public.support_requests enable row level security;

create policy "Members read organization" on public.organizations for select to authenticated using (id in (select public.user_org_ids()));
create policy "Admins edit organization" on public.organizations for update to authenticated using (id in (select public.user_admin_org_ids())) with check (id in (select public.user_admin_org_ids()));
create policy "Read own and teammate profiles" on public.profiles for select to authenticated using (id = (select auth.uid()) or id in (select user_id from public.organization_members where org_id in (select public.user_org_ids())));
create policy "Edit own profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()) and (current_org_id is null or current_org_id in (select public.user_org_ids())));
create policy "Members read team" on public.organization_members for select to authenticated using (org_id in (select public.user_org_ids()));
create policy "Owners change roles" on public.organization_members for update to authenticated using (role <> 'owner' and org_id in (select public.user_owner_org_ids())) with check (role in ('admin','member') and org_id in (select public.user_owner_org_ids()));
create policy "Admins remove members or members leave" on public.organization_members for delete to authenticated using (role <> 'owner' and (user_id = (select auth.uid()) or (role = 'member' and org_id in (select public.user_admin_org_ids())) or org_id in (select public.user_owner_org_ids())));
create policy "Admins and invitees read invites" on public.organization_invites for select to authenticated using (org_id in (select public.user_admin_org_ids()) or email = lower((select auth.jwt() ->> 'email')));
create policy "Admins invite" on public.organization_invites for insert to authenticated with check (org_id in (select public.user_admin_org_ids()));
create policy "Admins cancel and invitees decline" on public.organization_invites for delete to authenticated using (org_id in (select public.user_admin_org_ids()) or email = lower((select auth.jwt() ->> 'email')));

create policy "Members read projects" on public.projects for select to authenticated using (org_id in (select public.user_org_ids()));
create policy "Members add projects" on public.projects for insert to authenticated with check (org_id in (select public.user_org_ids()));
create policy "Members edit projects" on public.projects for update to authenticated using (org_id in (select public.user_org_ids())) with check (org_id in (select public.user_org_ids()));
create policy "Admins delete projects" on public.projects for delete to authenticated using (org_id in (select public.user_admin_org_ids()));
create policy "Members manage activities" on public.activities for all to authenticated using (org_id in (select public.user_org_ids())) with check (org_id in (select public.user_org_ids()));
create policy "Members manage datasets" on public.datasets for all to authenticated using (org_id in (select public.user_org_ids())) with check (org_id in (select public.user_org_ids()));
create policy "Members manage rows" on public.dataset_rows for all to authenticated using (org_id in (select public.user_org_ids())) with check (org_id in (select public.user_org_ids()));
create policy "Members manage indicators" on public.indicators for all to authenticated using (org_id in (select public.user_org_ids())) with check (org_id in (select public.user_org_ids()));
create policy "Members manage readings" on public.indicator_readings for all to authenticated using (org_id in (select public.user_org_ids())) with check (org_id in (select public.user_org_ids()));
create policy "Members manage expenses" on public.expenses for all to authenticated using (org_id in (select public.user_org_ids())) with check (org_id in (select public.user_org_ids()));
create policy "Members read reports" on public.reports for select to authenticated using (org_id in (select public.user_org_ids()));
create policy "Members edit reports" on public.reports for update to authenticated using (org_id in (select public.user_org_ids())) with check (org_id in (select public.user_org_ids()));
create policy "Members delete reports" on public.reports for delete to authenticated using (org_id in (select public.user_org_ids()));
create policy "Members read support requests" on public.support_requests for select to authenticated using (org_id in (select public.user_org_ids()));
create policy "Members send support requests" on public.support_requests for insert to authenticated with check (org_id in (select public.user_org_ids()) and user_id = (select auth.uid()));

create policy "Members read org files" on storage.objects for select to authenticated using (bucket_id = 'project-files' and (storage.foldername(name))[1] in (select public.user_org_ids()::text));
create policy "Members upload org files" on storage.objects for insert to authenticated with check (bucket_id = 'project-files' and (storage.foldername(name))[1] in (select public.user_org_ids()::text));
create policy "Members delete org files" on storage.objects for delete to authenticated using (bucket_id = 'project-files' and (storage.foldername(name))[1] in (select public.user_org_ids()::text));

create function public.plan_limit(_plan text, _what text) returns integer language sql immutable set search_path = public as $$
  select case _what
    when 'projects' then case _plan when 'free' then 3 when 'pro' then 25 else null end
    when 'reports' then case _plan when 'free' then 5 when 'pro' then 50 else 200 end
    when 'members' then case _plan when 'organization' then 25 else 1 end
  end $$;

create function public.guard_project() returns trigger language plpgsql set search_path = public as $$
declare _plan text; _max integer;
begin
  if current_user <> 'authenticated' then return new; end if;
  if tg_op = 'UPDATE' then
    if new.org_id <> old.org_id then raise exception 'A project cannot be moved to another organization.'; end if;
    new.is_sample := old.is_sample;
    return new;
  end if;
  new.is_sample := false;
  perform pg_advisory_xact_lock(hashtext('projects:' || new.org_id::text));
  select plan into _plan from organizations where id = new.org_id;
  _max := plan_limit(_plan, 'projects');
  if _max is not null and (select count(*) from projects where org_id = new.org_id and not is_sample) >= _max then
    raise exception 'Your plan includes % projects. Upgrade to add more.', _max;
  end if;
  return new;
end $$;
create trigger guard_project before insert or update on public.projects for each row execute function public.guard_project();

create function public.guard_branding() returns trigger language plpgsql set search_path = public as $$
begin
  if current_user = 'authenticated' and new.plan <> 'organization'
     and (new.brand_color, new.logo_path, new.report_footer) is distinct from (old.brand_color, old.logo_path, old.report_footer) then
    raise exception 'Report branding is part of the Organization plan.';
  end if;
  return new;
end $$;
create trigger guard_branding before update on public.organizations for each row execute function public.guard_branding();

create function public.guard_invite() returns trigger language plpgsql set search_path = public as $$
declare _plan text;
begin
  perform pg_advisory_xact_lock(hashtext('members:' || new.org_id::text));
  select plan, name into _plan, new.org_name from organizations where id = new.org_id;
  if _plan is distinct from 'organization' then raise exception 'Team members are part of the Organization plan.'; end if;
  new.email := lower(trim(new.email));
  if (select count(*) from organization_members where org_id = new.org_id) + (select count(*) from organization_invites where org_id = new.org_id) >= plan_limit(_plan, 'members') then
    raise exception 'Your plan includes % team members.', plan_limit(_plan, 'members');
  end if;
  return new;
end $$;
create trigger guard_invite before insert on public.organization_invites for each row execute function public.guard_invite();

create function public.set_support_priority() returns trigger language plpgsql set search_path = public as $$
begin
  if (select plan from organizations where id = new.org_id) = 'organization' then new.priority := 'priority'; end if;
  return new;
end $$;
create trigger set_support_priority before insert on public.support_requests for each row execute function public.set_support_priority();

create function public.accept_invite(_invite uuid) returns uuid language plpgsql security definer set search_path = public as $$
declare _i organization_invites; _plan text;
begin
  select * into _i from organization_invites where id = _invite and email = lower(auth.jwt() ->> 'email');
  if auth.uid() is null or _i.id is null then raise exception 'This invitation is no longer available.'; end if;
  perform pg_advisory_xact_lock(hashtext('members:' || _i.org_id::text));
  select plan into _plan from organizations where id = _i.org_id;
  if (select count(*) from organization_members where org_id = _i.org_id) >= plan_limit(_plan, 'members') then
    raise exception 'This organization has no free team places. Ask its owner to check the plan.';
  end if;
  insert into organization_members(org_id, user_id, role) values (_i.org_id, auth.uid(), _i.role) on conflict do nothing;
  update profiles set current_org_id = _i.org_id where id = auth.uid();
  delete from organization_invites where id = _i.id;
  return _i.org_id;
end $$;

create function public.switch_test_plan(_org uuid, _plan text) returns void language plpgsql security definer set search_path = public as $$
begin
  if _org not in (select user_owner_org_ids()) then raise exception 'Only the organization owner can change the plan.'; end if;
  if _plan not in ('free','pro','organization') then raise exception 'Unknown plan.'; end if;
  update organizations set plan = _plan where id = _org;
end $$;

create function public.report_usage(_org uuid) returns integer language sql stable security definer set search_path = public as $$
  select count(*)::integer from report_events where org_id = _org and _org in (select user_org_ids()) and created_at >= date_trunc('month', now()) $$;

create function public.reserve_report(_org uuid, _type text, _customised boolean) returns uuid language plpgsql security definer set search_path = public as $$
declare _plan text; _id uuid;
begin
  if _org not in (select user_org_ids()) then raise exception 'You are not a member of this organization.'; end if;
  select plan into _plan from organizations where id = _org;
  if _plan = 'free' and (_type <> 'donor' or _customised) then raise exception 'This report option is part of the Pro plan.'; end if;
  perform pg_advisory_xact_lock(hashtext('reports:' || _org::text));
  if (select count(*) from report_events where org_id = _org and created_at >= date_trunc('month', now())) >= plan_limit(_plan, 'reports') then
    raise exception 'You have used all % AI reports in your plan this month.', plan_limit(_plan, 'reports');
  end if;
  insert into report_events(org_id, user_id) values (_org, auth.uid()) returning id into _id;
  return _id;
end $$;

create function public.safe_num(_v text) returns numeric language sql immutable set search_path = public as $$
  select case when btrim(_v) ~ '^-?[0-9]+(\.[0-9]+)?$' then btrim(_v)::numeric end $$;

create function public.portfolio(_org uuid, _project uuid default null) returns jsonb language sql stable set search_path = public as $$
  with p as (select * from projects where org_id = _org and (_project is null or id = _project)),
  pj as (
    select p.*, coalesce((select sum(amount) from expenses e where e.project_id = p.id), 0) as spent,
      a.total as activities_total, a.done as activities_done,
      case when a.total = 0 then (case when p.status = 'completed' then 100 else 0 end) else a.avg_progress end as progress
    from p cross join lateral (select count(*) as total, count(*) filter (where status = 'done') as done, round(avg(progress)) as avg_progress from activities where project_id = p.id) a
  ),
  ind as (
    select i.*, case when i.source = 'dataset' then (
        select case i.aggregation when 'sum' then sum(safe_num(r.data ->> i.dataset_column))
          when 'average' then avg(safe_num(r.data ->> i.dataset_column))
          when 'count' then count(*) filter (where coalesce(r.data ->> i.dataset_column, '') <> '')
          else (array_agg(safe_num(r.data ->> i.dataset_column) order by r.position desc, r.id desc) filter (where safe_num(r.data ->> i.dataset_column) is not null))[1] end
        from dataset_rows r where r.dataset_id = i.dataset_id)
      else (
        select case i.aggregation when 'sum' then sum(r.value) when 'average' then avg(r.value) when 'count' then nullif(count(*), 0)
          else (array_agg(r.value order by r.recorded_on desc, r.created_at desc))[1] end
        from indicator_readings r where r.indicator_id = i.id) end as value,
      coalesce((select jsonb_agg(jsonb_build_object('date', d.recorded_on, 'value', d.value) order by d.recorded_on)
        from (select recorded_on, sum(value) as value from indicator_readings where indicator_id = i.id group by recorded_on) d), '[]') as readings
    from indicators i join p on p.id = i.project_id
  )
  select jsonb_build_object(
    'projects', coalesce((select jsonb_agg(to_jsonb(pj) order by pj.created_at desc, pj.id) from pj), '[]'),
    'indicators', coalesce((select jsonb_agg(to_jsonb(ind) order by ind.created_at, ind.name) from ind), '[]'),
    'spend_by_month', coalesce((select jsonb_agg(jsonb_build_object('month', m, 'currency', c, 'amount', s) order by m) from (select to_char(e.spent_on, 'YYYY-MM') m, p.currency c, sum(e.amount) s from expenses e join p on p.id = e.project_id group by 1, 2) x), '[]'),
    'spend_by_category', coalesce((select jsonb_agg(jsonb_build_object('label', c, 'currency', cur, 'amount', s) order by s desc) from (select e.category c, p.currency cur, sum(e.amount) s from expenses e join p on p.id = e.project_id group by 1, 2) x), '[]')
  ) $$;

create function public.dataset_profile(_project uuid) returns jsonb language sql stable set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('dataset', d.name, 'rows', (select count(*) from dataset_rows r where r.dataset_id = d.id), 'columns', (
    select coalesce(jsonb_agg(jsonb_build_object('name', c.v ->> 'name', 'type', c.v ->> 'type', 'summary', case when c.v ->> 'type' = 'number' then
      (select jsonb_build_object('count', count(n), 'sum', sum(n), 'mean', round(avg(n), 2), 'min', min(n), 'max', max(n), 'median', percentile_cont(0.5) within group (order by n), 'std_dev', round(stddev_samp(n), 2)) from (select safe_num(r.data ->> (c.v ->> 'name')) n from dataset_rows r where r.dataset_id = d.id) s)
      else (select coalesce(jsonb_agg(jsonb_build_object('value', left(val, 60), 'count', n) order by n desc, val), '[]') from (select r.data ->> (c.v ->> 'name') val, count(*) n from dataset_rows r where r.dataset_id = d.id and coalesce(r.data ->> (c.v ->> 'name'), '') <> '' group by 1 order by 2 desc, 1 limit 6) t) end) order by c.ord), '[]')
    from jsonb_array_elements(d.columns) with ordinality c(v, ord))) order by d.created_at), '[]')
  from datasets d where d.project_id = _project $$;

create function public.dataset_group(_dataset uuid, _group text, _value text, _agg text, _by_label boolean) returns jsonb language sql stable set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('label', label, 'value', round(value, 2)) order by case when _by_label then label end, value desc), '[]')
  from (select coalesce(nullif(data ->> _group, ''), '(blank)') as label,
      case _agg when 'sum' then coalesce(sum(safe_num(data ->> _value)), 0) when 'average' then coalesce(avg(safe_num(data ->> _value)), 0) else count(*) end as value
    from dataset_rows where dataset_id = _dataset group by 1
    order by case when _by_label then coalesce(nullif(data ->> _group, ''), '(blank)') end, 2 desc limit 24) g $$;

create function public.seed_sample_data(_org uuid) returns void language plpgsql security definer set search_path = public as $$
declare w uuid; e uuid; c uuid; d uuid; i uuid; m date := date_trunc('month', now())::date;
begin
  insert into projects(org_id, name, code, description, objectives, challenges, sector, donor, location, status, start_date, end_date, budget, currency, is_sample, created_at)
  values (_org, 'Clean Water Access in Turkana', 'WASH-01', 'Rural households in Turkana County walk long distances to unsafe water sources, and clinics report repeated outbreaks of waterborne disease. The project rehabilitates boreholes, trains community water committees and promotes safe hygiene in twelve villages.',
    array['Provide safe drinking water within 1 km for 12,000 people','Train 24 community water committees to run and repair water points','Raise the share of households practising safe water storage from 31% to 75%'],
    'Flooding on the Lokichar road delayed two borehole drilling visits. Spare pump parts cost more than planned after import delays.', 'Water, sanitation and hygiene', 'Sample Donor Foundation', 'Turkana County, Kenya', 'active', (m - interval '9 months')::date, (m + interval '8 months')::date, 420000, 'USD', true, now()) returning id into w;
  insert into projects(org_id, name, code, description, objectives, challenges, sector, donor, location, status, start_date, end_date, budget, currency, is_sample, created_at)
  values (_org, 'Girls Stay in School', 'EDU-02', 'Girls in northern Ghana leave secondary school at a higher rate than boys because of cost, distance and early marriage. The project combines bursaries, mentoring and teacher training in eighteen schools.',
    array['Support 900 girls to complete the school year','Train 120 teachers in inclusive teaching methods','Raise average attendance among supported girls to 90%'],
    'Two schools changed head teachers mid-year, which slowed the mentoring timetable.', 'Education', 'Example Education Trust', 'Northern Region, Ghana', 'active', (m - interval '6 months')::date, (m + interval '12 months')::date, 265000, 'USD', true, now() - interval '1 minute') returning id into e;
  insert into projects(org_id, name, code, description, objectives, challenges, sector, donor, location, status, start_date, end_date, budget, currency, is_sample, created_at)
  values (_org, 'Climate-Resilient Maize Study', 'RES-03', 'A university-led field study comparing drought-tolerant maize varieties with local seed on smallholder farms in central Malawi over one growing season.',
    array['Run paired field trials on 40 smallholder farms','Measure the yield difference between seed types','Share findings with extension services'],
    'Four farms withdrew before harvest and were replaced with farms from the reserve list.', 'Agricultural research', 'Sample Research Council', 'Central Region, Malawi', 'completed', (m - interval '16 months')::date, (m - interval '2 months')::date, 98000, 'USD', true, now() - interval '2 minutes') returning id into c;

  insert into activities(org_id, project_id, title, responsible, due_date, status, progress, created_at) values
    (_org, w, 'Rehabilitate 12 boreholes', 'Water engineer', (m + interval '3 months')::date, 'in_progress', 67, now()),
    (_org, w, 'Train community water committees', 'Community officer', (m + interval '1 month')::date, 'in_progress', 75, now() + interval '1 second'),
    (_org, w, 'Household hygiene campaign', 'Health promoter', (m + interval '5 months')::date, 'in_progress', 55, now() + interval '2 seconds'),
    (_org, w, 'Baseline household survey', 'M&E officer', (m - interval '8 months')::date, 'done', 100, now() + interval '3 seconds'),
    (_org, w, 'Water quality testing', 'Lab partner', (m - interval '10 days')::date, 'delayed', 40, now() + interval '4 seconds'),
    (_org, e, 'Award school bursaries', 'Education lead', (m - interval '3 months')::date, 'done', 100, now()),
    (_org, e, 'Teacher training workshops', 'Training partner', (m + interval '4 months')::date, 'in_progress', 45, now() + interval '1 second'),
    (_org, e, 'Monthly mentoring sessions', 'Mentor coordinator', (m + interval '11 months')::date, 'in_progress', 35, now() + interval '2 seconds'),
    (_org, e, 'End-of-year learning assessment', 'M&E officer', (m + interval '10 months')::date, 'not_started', 0, now() + interval '3 seconds'),
    (_org, c, 'Select farms and prepare plots', 'Field team', (m - interval '14 months')::date, 'done', 100, now()),
    (_org, c, 'Plant and monitor trials', 'Field team', (m - interval '7 months')::date, 'done', 100, now() + interval '1 second'),
    (_org, c, 'Harvest and weigh yields', 'Research assistants', (m - interval '5 months')::date, 'done', 100, now() + interval '2 seconds'),
    (_org, c, 'Publish findings', 'Principal investigator', (m - interval '2 months')::date, 'done', 100, now() + interval '3 seconds');

  insert into expenses(org_id, project_id, category, description, amount, spent_on)
  select _org, w, x.cat, x.des, x.base + g * x.step, (m - make_interval(months => 9 - g))::date + 14
  from generate_series(0, 8) g, (values ('Equipment','Pumps, pipes and drilling', 9800, 850), ('Staff','Field team salaries', 7600, 120), ('Transport','Vehicles and fuel', 2100, 90), ('Training','Committee training', 1300, 210)) x(cat, des, base, step);
  insert into expenses(org_id, project_id, category, description, amount, spent_on)
  select _org, e, x.cat, x.des, x.base + g * x.step, (m - make_interval(months => 6 - g))::date + 14
  from generate_series(0, 5) g, (values ('Bursaries','Fees, uniforms and books', 9200, -650), ('Staff','Programme team', 4100, 60), ('Training','Teacher workshops', 1800, 340)) x(cat, des, base, step);
  insert into expenses(org_id, project_id, category, description, amount, spent_on)
  select _org, c, x.cat, x.des, x.amt, (m - make_interval(months => 16 - g))::date + 14
  from generate_series(0, 13) g, (values ('Field work','Trial plots and farm visits', 3150), ('Staff','Research assistants', 2800), ('Analysis','Laboratory and data analysis', 820)) x(cat, des, amt);

  insert into datasets(org_id, project_id, name, columns) values (_org, w, 'Household water survey', '[{"name":"Household","type":"text"},{"name":"Village","type":"text"},{"name":"Household size","type":"number"},{"name":"Minutes to water","type":"number"},{"name":"Safe storage","type":"text"},{"name":"Survey date","type":"date"}]') returning id into d;
  insert into dataset_rows(org_id, dataset_id, position, data)
  select _org, d, g, jsonb_build_object('Household', 'HH-' || lpad(g::text, 3, '0'), 'Village', (array['Lokichar','Kalokol','Lodwar','Kakuma'])[1 + g % 4], 'Household size', 3 + (g * 7) % 6, 'Minutes to water', 8 + (g * 11) % 27, 'Safe storage', case when g % 3 = 0 then 'No' else 'Yes' end, 'Survey date', to_char((m - interval '1 month')::date + (g % 20), 'YYYY-MM-DD'))
  from generate_series(1, 48) g;
  insert into indicators(org_id, project_id, name, unit, baseline, target, source, aggregation, dataset_id, dataset_column, created_at) values (_org, w, 'Average walk to a water point', 'minutes', 48, 15, 'dataset', 'average', d, 'Minutes to water', now() + interval '3 seconds');
  insert into indicators(org_id, project_id, name, unit, target, created_at) values (_org, w, 'People with safe drinking water', 'people', 12000, now()) returning id into i;
  insert into indicator_readings(org_id, indicator_id, recorded_on, value) select _org, i, (m - make_interval(months => 8 - g))::date + 20, (array[420,610,880,950,1120,1240,1310,1390])[g + 1] from generate_series(0, 7) g;
  insert into indicators(org_id, project_id, name, unit, target, created_at) values (_org, w, 'Water committees trained', 'committees', 24, now() + interval '1 second') returning id into i;
  insert into indicator_readings(org_id, indicator_id, recorded_on, value) select _org, i, (m - make_interval(months => 7 - g))::date + 20, (array[2,3,3,4,3,3])[g + 1] from generate_series(0, 5) g;
  insert into indicators(org_id, project_id, name, unit, baseline, target, aggregation, created_at) values (_org, w, 'Households storing water safely', '%', 31, 75, 'latest', now() + interval '2 seconds') returning id into i;
  insert into indicator_readings(org_id, indicator_id, recorded_on, value) values (_org, i, (m - interval '7 months')::date, 36), (_org, i, (m - interval '4 months')::date, 49), (_org, i, (m - interval '1 month')::date, 58);

  insert into indicators(org_id, project_id, name, unit, target, created_at) values (_org, e, 'Girls receiving bursaries', 'girls', 900, now()) returning id into i;
  insert into indicator_readings(org_id, indicator_id, recorded_on, value) values (_org, i, (m - interval '5 months')::date, 310), (_org, i, (m - interval '4 months')::date, 284), (_org, i, (m - interval '3 months')::date, 192);
  insert into indicators(org_id, project_id, name, unit, target, created_at) values (_org, e, 'Teachers trained', 'teachers', 120, now() + interval '1 second') returning id into i;
  insert into indicator_readings(org_id, indicator_id, recorded_on, value) values (_org, i, (m - interval '4 months')::date, 18), (_org, i, (m - interval '2 months')::date, 21), (_org, i, (m - interval '1 month')::date, 14);
  insert into indicators(org_id, project_id, name, unit, baseline, target, aggregation, created_at) values (_org, e, 'Average attendance', '%', 71, 90, 'latest', now() + interval '2 seconds') returning id into i;
  insert into indicator_readings(org_id, indicator_id, recorded_on, value) select _org, i, (m - make_interval(months => 5 - g))::date + 25, (array[73,76,78,81,83])[g + 1] from generate_series(0, 4) g;

  insert into datasets(org_id, project_id, name, columns) values (_org, c, 'Trial plot yields', '[{"name":"Farm","type":"text"},{"name":"Seed type","type":"text"},{"name":"Yield (t/ha)","type":"number"},{"name":"District","type":"text"}]') returning id into d;
  insert into dataset_rows(org_id, dataset_id, position, data)
  select _org, d, g * 2 + s, jsonb_build_object('Farm', 'F-' || lpad(g::text, 2, '0'), 'Seed type', case s when 0 then 'Drought-tolerant' else 'Local' end, 'Yield (t/ha)', round((case s when 0 then 2.4 else 1.7 end + ((g * 7) % 10) * 0.09)::numeric, 2), 'District', (array['Dedza','Lilongwe','Dowa'])[1 + g % 3])
  from generate_series(1, 40) g, generate_series(0, 1) s;
  insert into indicators(org_id, project_id, name, unit, target, source, aggregation, dataset_id, dataset_column, created_at) values (_org, c, 'Trial plots harvested', 'plots', 80, 'dataset', 'count', d, 'Farm', now());
  insert into indicators(org_id, project_id, name, unit, baseline, target, source, aggregation, dataset_id, dataset_column, created_at) values (_org, c, 'Average yield, all plots', 't/ha', 1.6, 2.4, 'dataset', 'average', d, 'Yield (t/ha)', now() + interval '1 second');
end $$;

create function public.reload_sample_data(_org uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  if _org not in (select user_admin_org_ids()) then raise exception 'Only owners and admins can restore sample projects.'; end if;
  delete from projects where org_id = _org and is_sample;
  perform seed_sample_data(_org);
end $$;

create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare _org uuid; _name text; _type text := new.raw_user_meta_data ->> 'organization_type';
begin
  _name := left(coalesce(nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''), nullif(btrim(new.raw_user_meta_data ->> 'name'), ''), split_part(coalesce(new.email, 'New user'), '@', 1)), 100);
  insert into organizations(name, org_type) values (
    left(coalesce(nullif(btrim(new.raw_user_meta_data ->> 'organization_name'), ''), _name || '''s organization'), 120),
    case when _type in ('ngo','international','university','consultancy','other') then _type else 'ngo' end) returning id into _org;
  insert into profiles(id, email, full_name, current_org_id) values (new.id, lower(new.email), _name, _org);
  insert into organization_members(org_id, user_id, role) values (_org, new.id, 'owner');
  perform seed_sample_data(_org);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

revoke execute on function public.accept_invite(uuid), public.switch_test_plan(uuid, text), public.report_usage(uuid), public.reserve_report(uuid, text, boolean), public.portfolio(uuid, uuid), public.dataset_profile(uuid), public.dataset_group(uuid, text, text, text, boolean), public.seed_sample_data(uuid), public.reload_sample_data(uuid), public.handle_new_user(), public.guard_project(), public.guard_branding(), public.guard_invite(), public.set_support_priority() from public, anon, authenticated;
grant execute on function public.accept_invite(uuid), public.switch_test_plan(uuid, text), public.report_usage(uuid), public.reserve_report(uuid, text, boolean), public.portfolio(uuid, uuid), public.dataset_profile(uuid), public.dataset_group(uuid, text, text, text, boolean), public.reload_sample_data(uuid) to authenticated, service_role;
