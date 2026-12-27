create type public.app_role as enum ('admin');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null unique,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create index user_roles_user_id_idx on public.user_roles (user_id);
create policy "Users can read their own role" on public.user_roles
  for select to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role
  )
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create or replace function public.claim_admin()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  current_user_id uuid := auth.uid();
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;
  insert into public.user_roles (user_id, role)
  values (current_user_id, 'admin')
  on conflict (role) do nothing;
  return public.has_role(current_user_id, 'admin');
end;
$$;
revoke execute on function public.claim_admin() from public, anon;
grant execute on function public.claim_admin() to authenticated;

create table public.site_settings (
  id text primary key default 'site',
  company_name text not null default 'Manikanta Developers',
  tagline text not null default 'Thoughtful spaces. Built with care.',
  about_text text not null default '',
  services jsonb not null default '[]'::jsonb,
  contact_number text,
  logo_url text,
  logo_path text,
  logo_bucket text,
  translations jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
grant select on public.site_settings to anon;
grant select, insert, update on public.site_settings to authenticated;
grant all on public.site_settings to service_role;
alter table public.site_settings enable row level security;
create policy "Visitors can read site settings" on public.site_settings
  for select to anon using (true);
create policy "Signed-in users can read site settings" on public.site_settings
  for select to authenticated using (true);
create policy "Admins can insert site settings" on public.site_settings
  for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can update site settings" on public.site_settings
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  location text not null,
  category text not null,
  status text not null,
  description text not null default '',
  room_sizes jsonb not null default '[]'::jsonb,
  cover_image text,
  cover_media_id uuid,
  published boolean not null default false,
  is_sample boolean not null default false,
  sort_order integer not null default 0,
  translations jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint projects_category_check check (category in ('apartments', 'villas', 'commercial')),
  constraint projects_status_check check (status in ('ongoing', 'completed'))
);
grant select on public.projects to anon;
grant select, insert, update, delete on public.projects to authenticated;
grant all on public.projects to service_role;
alter table public.projects enable row level security;
create index projects_published_sort_idx on public.projects (published, sort_order, created_at desc);
create index projects_category_status_idx on public.projects (category, status, published);
create policy "Visitors can read published projects" on public.projects
  for select to anon using (published = true);
create policy "Signed-in users can read visible projects" on public.projects
  for select to authenticated
  using (published = true or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can insert projects" on public.projects
  for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can update projects" on public.projects
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can delete projects" on public.projects
  for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create table public.project_media (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  media_type text not null,
  url text,
  storage_path text,
  bucket text,
  label text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint project_media_type_check check (media_type in ('image', 'floor_plan', 'model', 'video')),
  constraint project_media_source_check check (url is not null or storage_path is not null)
);
grant select on public.project_media to anon;
grant select, insert, update, delete on public.project_media to authenticated;
grant all on public.project_media to service_role;
alter table public.project_media enable row level security;
create index project_media_project_idx on public.project_media (project_id, media_type, sort_order);
create index project_media_storage_idx on public.project_media (bucket, storage_path);
create policy "Visitors can read published project media" on public.project_media
  for select to anon
  using (exists (
    select 1 from public.projects p
    where p.id = project_id and p.published = true
  ));
create policy "Signed-in users can read visible project media" on public.project_media
  for select to authenticated
  using (
    exists (select 1 from public.projects p where p.id = project_id and p.published = true)
    or (select public.has_role((select auth.uid()), 'admin'))
  );
create policy "Admins can insert project media" on public.project_media
  for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can update project media" on public.project_media
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can delete project media" on public.project_media
  for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

alter table public.projects
  add constraint projects_cover_media_fkey
  foreign key (cover_media_id) references public.project_media(id) on delete set null;
create index projects_cover_media_idx on public.projects (cover_media_id);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger site_settings_touch_updated_at
  before update on public.site_settings
  for each row execute function public.touch_updated_at();
create trigger projects_touch_updated_at
  before update on public.projects
  for each row execute function public.touch_updated_at();

create policy "Admins can manage project files" on storage.objects
  for all to authenticated
  using (
    bucket_id in ('project-images', 'project-models')
    and (select public.has_role((select auth.uid()), 'admin'))
  )
  with check (
    bucket_id in ('project-images', 'project-models')
    and (select public.has_role((select auth.uid()), 'admin'))
  );
create policy "Visitors can read published project files" on storage.objects
  for select to anon
  using (
    (bucket_id = 'project-images' and name like 'site/%')
    or exists (
      select 1
      from public.project_media pm
      join public.projects p on p.id = pm.project_id
      where pm.bucket = storage.objects.bucket_id
        and pm.storage_path = storage.objects.name
        and p.published = true
    )
  );

insert into public.site_settings
  (id, company_name, tagline, about_text, services, translations)
values
  (
    'site',
    'Manikanta Developers',
    'Thoughtful spaces. Built with care.',
    'A family building business creating apartments, villas and commercial spaces. Replace this sample story with your own family history and approach in the admin area.',
    '["Apartments", "Villas", "Commercial spaces"]'::jsonb,
    '{
      "hi": {
        "tagline": "सोच-समझकर बनाई गई जगहें।",
        "about_text": "मणिकांता डेवलपर्स एक पारिवारिक निर्माण व्यवसाय है, जो अपार्टमेंट, विला और वाणिज्यिक स्थान बनाता है। व्यवस्थापन क्षेत्र में अपनी वास्तविक कहानी जोड़ें।",
        "services": ["अपार्टमेंट", "विला", "वाणिज्यिक स्थान"]
      },
      "te": {
        "tagline": "శ్రద్ధగా రూపొందించిన స్థలాలు.",
        "about_text": "మణికాంత డెవలపర్స్ ఒక కుటుంబ నిర్మాణ వ్యాపారం; అపార్ట్‌మెంట్లు, విల్లాలు మరియు వాణిజ్య స్థలాలను నిర్మిస్తుంది. మీ వాస్తవ కథనాన్ని నిర్వాహక విభాగంలో జోడించండి.",
        "services": ["అపార్ట్‌మెంట్లు", "విల్లాలు", "వాణిజ్య స్థలాలు"]
      }
    }'::jsonb
  );

insert into public.projects
  (id, slug, name, location, category, status, description, room_sizes, cover_image, published, is_sample, sort_order, translations)
values
  (
    '11111111-1111-1111-1111-111111111111',
    'sample-courtyard-apartments',
    'Courtyard Apartments',
    'Hyderabad, Telangana',
    'apartments',
    'ongoing',
    'Sample project content for the portfolio. Replace this text with the approved project story, specifications and handover details in the admin area.',
    '[{"name":"Living room","size":"14 ft × 12 ft"},{"name":"Bedroom","size":"12 ft × 10 ft"},{"name":"Kitchen","size":"10 ft × 8 ft"}]'::jsonb,
    '/images/apartment-courtyard.webp',
    true,
    true,
    1,
    '{"hi":{"name":"कोर्टयार्ड अपार्टमेंट","location":"हैदराबाद, तेलंगाना"},"te":{"name":"కోర్ట్‌యార్డ్ అపార్ట్‌మెంట్లు","location":"హైదరాబాద్, తెలంగాణ"}}'::jsonb
  ),
  (
    '22222222-2222-2222-2222-222222222222',
    'sample-palm-villa',
    'Palm Court Villa',
    'Secunderabad, Telangana',
    'villas',
    'completed',
    'Sample project content for the portfolio. Replace this text with the approved project story, specifications and handover details in the admin area.',
    '[{"name":"Living room","size":"18 ft × 14 ft"},{"name":"Main bedroom","size":"14 ft × 12 ft"},{"name":"Kitchen","size":"12 ft × 10 ft"}]'::jsonb,
    '/images/villa-courtyard.webp',
    true,
    true,
    2,
    '{"hi":{"name":"पाम कोर्ट विला","location":"सिकंदराबाद, तेलंगाना"},"te":{"name":"పామ్ కోర్ట్ విల్లా","location":"సికింద్రాబాద్, తెలంగాణ"}}'::jsonb
  ),
  (
    '33333333-3333-3333-3333-333333333333',
    'sample-market-street-commercial',
    'Market Street Commercial',
    'Hyderabad, Telangana',
    'commercial',
    'ongoing',
    'Sample project content for the portfolio. Replace this text with the approved project story, specifications and handover details in the admin area.',
    '[{"name":"Ground floor unit","size":"30 ft × 20 ft"},{"name":"Office floor","size":"42 ft × 28 ft"}]'::jsonb,
    '/images/commercial-frontage.webp',
    true,
    true,
    3,
    '{"hi":{"name":"मार्केट स्ट्रीट कमर्शियल","location":"हैदराबाद, तेलंगाना"},"te":{"name":"మార్కెట్ స్ట్రీట్ కమర్షియల్","location":"హైదరాబాద్, తెలంగాణ"}}'::jsonb
  );

insert into public.project_media (project_id, media_type, url, label, sort_order)
values
  ('11111111-1111-1111-1111-111111111111', 'image', '/images/apartment-courtyard.webp', 'Building exterior', 1),
  ('11111111-1111-1111-1111-111111111111', 'image', '/images/interior-living.webp', 'Sample interior', 2),
  ('11111111-1111-1111-1111-111111111111', 'floor_plan', '/floor-plans/courtyard-plan.svg', 'Sample floor plan', 1),
  ('22222222-2222-2222-2222-222222222222', 'image', '/images/villa-courtyard.webp', 'Villa exterior', 1),
  ('22222222-2222-2222-2222-222222222222', 'image', '/images/interior-living.webp', 'Sample interior', 2),
  ('22222222-2222-2222-2222-222222222222', 'floor_plan', '/floor-plans/villa-plan.svg', 'Sample floor plan', 1),
  ('33333333-3333-3333-3333-333333333333', 'image', '/images/commercial-frontage.webp', 'Commercial frontage', 1),
  ('33333333-3333-3333-3333-333333333333', 'image', '/images/hero-residence.webp', 'Sample exterior view', 2),
  ('33333333-3333-3333-3333-333333333333', 'floor_plan', '/floor-plans/commercial-plan.svg', 'Sample floor plan', 1);
