-- Beacon Tutors: Student Registrations Table & Passport Storage

create table if not exists public.student_registrations (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  middle_name text,
  last_name text not null,
  age smallint not null check (age >= 5 and age <= 45),
  track_class text not null check (
    track_class in (
      'JSS 1', 'JSS 2', 'JSS 3',
      'SS 1', 'SS 2', 'SS 3',
      'WAEC', 'UTME', 'POST UTME', 'SAT'
    )
  ),
  track_category text generated always as (
    case
      when track_class like 'JSS%' then 'JSS'
      when track_class like 'SS%' then 'SS'
      else 'External Exams'
    end
  ) stored,
  package_plan text not null check (
    package_plan in (
      '1 Subject',
      '3-Subject Combo (Discount)',
      '4-Subject Combo (Discount)',
      'External Exam Package'
    )
  ),
  subjects text[] not null check (coalesce(array_length(subjects, 1), 0) >= 1),
  monthly_fee_ngn integer check (monthly_fee_ngn is null or monthly_fee_ngn >= 0),
  school_name text not null,
  active_email text not null,
  student_phone text,
  guardian_phone text not null,
  passport_url text not null,
  passport_path text not null,
  allocation_status text not null default 'Pending Allocation' check (
    allocation_status in ('Pending Allocation', 'Assigned to Tutor')
  ),
  assigned_tutor text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_student_registrations_created_at
  on public.student_registrations (created_at desc);
create index if not exists idx_student_registrations_track_class
  on public.student_registrations (track_class);
create index if not exists idx_student_registrations_package_plan
  on public.student_registrations (package_plan);
create index if not exists idx_student_registrations_allocation_status
  on public.student_registrations (allocation_status);

create or replace function public.set_student_registrations_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_student_registrations_updated_at on public.student_registrations;
create trigger trg_student_registrations_updated_at
  before update on public.student_registrations
  for each row
  execute function public.set_student_registrations_updated_at();

grant usage on schema public to anon, authenticated;
grant insert on public.student_registrations to anon;
grant select, insert, update, delete on public.student_registrations to authenticated;

alter table public.student_registrations enable row level security;

create policy "Public can submit student registrations"
  on public.student_registrations
  for insert
  to anon, authenticated
  with check (
    char_length(trim(first_name)) > 0
    and char_length(trim(last_name)) > 0
    and char_length(trim(school_name)) > 0
    and char_length(trim(active_email)) > 3
    and char_length(trim(guardian_phone)) > 5
    and char_length(trim(passport_url)) > 0
  );

create policy "Admins can view student registrations"
  on public.student_registrations
  for select
  to authenticated
  using (
    (select auth.uid()) is not null
    and coalesce((select (auth.jwt() ->> 'is_anonymous')::boolean), false) = false
  );

create policy "Admins can update student registrations"
  on public.student_registrations
  for update
  to authenticated
  using (
    (select auth.uid()) is not null
    and coalesce((select (auth.jwt() ->> 'is_anonymous')::boolean), false) = false
  )
  with check (
    (select auth.uid()) is not null
    and coalesce((select (auth.jwt() ->> 'is_anonymous')::boolean), false) = false
  );

create policy "Admins can delete student registrations"
  on public.student_registrations
  for delete
  to authenticated
  using (
    (select auth.uid()) is not null
    and coalesce((select (auth.jwt() ->> 'is_anonymous')::boolean), false) = false
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'student-passports',
  'student-passports',
  true,
  2097152,
  array['image/jpeg', 'image/png']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view student passports" on storage.objects;
create policy "Public can view student passports"
  on storage.objects
  for select
  to public
  using (bucket_id = 'student-passports');

drop policy if exists "Public can upload student passports" on storage.objects;
create policy "Public can upload student passports"
  on storage.objects
  for insert
  to anon, authenticated
  with check (
    bucket_id = 'student-passports'
    and name like 'passports/%'
  );

drop policy if exists "Admins can delete student passports" on storage.objects;
create policy "Admins can delete student passports"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'student-passports'
    and (select auth.uid()) is not null
    and coalesce((select (auth.jwt() ->> 'is_anonymous')::boolean), false) = false
  );
