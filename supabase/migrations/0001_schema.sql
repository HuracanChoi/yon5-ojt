-- =============================================================
-- OJT 퀴즈 사이트 / 데이터베이스 설계도
-- 새 서버(자체 구축한 Supabase)에서 이 파일을 먼저 실행하세요.
-- 실행 순서: 0001_schema.sql  ->  0002_data.sql
-- =============================================================

create extension if not exists pgcrypto;

-- -------------------------------------------------------------
-- 1. 과정 (예: 공통, 출고, 재고 ...)
-- -------------------------------------------------------------
create table if not exists public.courses (
  id            text primary key,
  name          text not null unique,
  icon          text not null default 'ri-book-open-line',
  description   text not null default '',
  has_advanced  boolean not null default true,
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- -------------------------------------------------------------
-- 2. 세부 업무 (과정 안의 단원)
-- -------------------------------------------------------------
create table if not exists public.subjects (
  id                text primary key,
  title             text not null,
  short_title       text not null,
  category          text not null default '',
  level             text not null default 'basic',   -- basic | advanced
  icon              text not null default '',
  description       text not null default '',
  badge             text not null default '',
  image             text not null default '',
  image_alt         text not null default '',
  estimated_minutes integer not null default 3,
  sort_order        integer not null default 0,
  created_at        timestamptz not null default now()
);

-- -------------------------------------------------------------
-- 3. 관리자 (최고 관리자 포함)
-- -------------------------------------------------------------
create table if not exists public.admins (
  id         uuid primary key default gen_random_uuid(),
  code       text not null unique,
  name       text not null default '',
  is_owner   boolean not null default false,
  created_at timestamptz not null default now()
);

-- -------------------------------------------------------------
-- 4. 응시자 계정
-- -------------------------------------------------------------
create table if not exists public.trainees (
  id         uuid primary key default gen_random_uuid(),
  nickname   text not null,
  code       text not null unique,
  is_admin   boolean not null default false,
  created_at timestamptz not null default now()
);

-- -------------------------------------------------------------
-- 5. 문제
-- -------------------------------------------------------------
create table if not exists public.questions (
  id           uuid primary key default gen_random_uuid(),
  subject_id   text not null references public.subjects(id) on delete cascade,
  question     text not null,
  choices      jsonb not null default '[]'::jsonb,
  answer_index integer not null default 0,
  explanation  text not null default '',
  image_path   text,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint questions_subject_sort_order_key unique (subject_id, sort_order)
);

-- -------------------------------------------------------------
-- 6. 단원별 풀이 기록
-- -------------------------------------------------------------
create table if not exists public.quiz_attempts (
  id         uuid primary key default gen_random_uuid(),
  trainee_id uuid references public.trainees(id) on delete set null,
  nickname   text not null default '',
  code       text not null default '',
  subject_id text not null references public.subjects(id) on delete cascade,
  score      integer not null default 0,
  total      integer not null default 0,
  answers    jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- -------------------------------------------------------------
-- 7. 실전 테스트 기록
-- -------------------------------------------------------------
create table if not exists public.practical_attempts (
  id             uuid primary key default gen_random_uuid(),
  trainee_id     uuid,
  nickname       text not null default '',
  code           text not null default '',
  score          integer not null default 0,
  total          integer not null default 0,
  basic_score    integer not null default 0,
  basic_total    integer not null default 0,
  advanced_score integer not null default 0,
  advanced_total integer not null default 0,
  passed         boolean not null default false,
  answers        jsonb not null default '[]'::jsonb,
  created_at     timestamptz not null default now()
);

-- -------------------------------------------------------------
-- 8. 문제 신고
-- -------------------------------------------------------------
create table if not exists public.question_reports (
  id                uuid primary key default gen_random_uuid(),
  question_id       text not null,
  subject_id        text,
  reason            text not null default 'etc',
  detail            text not null default '',
  reporter_nickname text,
  reporter_code     text,
  status            text not null default 'open',   -- open | resolved
  created_at        timestamptz not null default now(),
  resolved_at       timestamptz
);

create index if not exists quiz_attempts_code_idx        on public.quiz_attempts (code);
create index if not exists quiz_attempts_subject_idx     on public.quiz_attempts (subject_id);
create index if not exists practical_attempts_code_idx   on public.practical_attempts (code);
create index if not exists question_reports_status_idx   on public.question_reports (status);
create index if not exists questions_subject_idx         on public.questions (subject_id);

-- =============================================================
-- 접근 권한과 행 수준 보안
--   사이트를 여는 사람(익명/로그인 사용자)은 읽기와 풀이 기록만 가능하고,
--   문제·회원·관리자 관리 기능은 서버 기능(관리자 API)만 수행합니다.
-- =============================================================

alter table public.courses            enable row level security;
alter table public.subjects           enable row level security;
alter table public.questions          enable row level security;
alter table public.trainees           enable row level security;
alter table public.quiz_attempts      enable row level security;
alter table public.practical_attempts enable row level security;
alter table public.admins             enable row level security;
alter table public.question_reports   enable row level security;

-- 과정 / 세부 업무 / 문제 : 누구나 읽기
grant select on public.courses  to anon, authenticated;
grant select on public.subjects to anon, authenticated;
grant select on public.questions to anon, authenticated;

drop policy if exists courses_public_read on public.courses;
create policy courses_public_read on public.courses
  for select to public using (true);

drop policy if exists quiz_read_subjects on public.subjects;
create policy quiz_read_subjects on public.subjects
  for select to anon, authenticated using (true);

drop policy if exists quiz_read_questions on public.questions;
create policy quiz_read_questions on public.questions
  for select to anon, authenticated using (true);

-- 응시자 계정 : 화면에서 쿠코드로 로그인·이름 변경
grant select, insert, update on public.trainees to anon, authenticated;

drop policy if exists quiz_read_trainees on public.trainees;
create policy quiz_read_trainees on public.trainees
  for select to anon, authenticated using (true);

drop policy if exists quiz_insert_trainees on public.trainees;
create policy quiz_insert_trainees on public.trainees
  for insert to anon, authenticated with check (true);

drop policy if exists quiz_update_trainees on public.trainees;
create policy quiz_update_trainees on public.trainees
  for update to anon, authenticated using (true) with check (true);

-- 풀이 기록 / 실전 테스트 기록 : 남기고 읽기
grant select, insert on public.quiz_attempts      to anon, authenticated;
grant select, insert on public.practical_attempts to anon, authenticated;

drop policy if exists quiz_read_attempts on public.quiz_attempts;
create policy quiz_read_attempts on public.quiz_attempts
  for select to anon, authenticated using (true);

drop policy if exists quiz_insert_attempts on public.quiz_attempts;
create policy quiz_insert_attempts on public.quiz_attempts
  for insert to anon, authenticated with check (true);

drop policy if exists practical_read_attempts on public.practical_attempts;
create policy practical_read_attempts on public.practical_attempts
  for select to anon, authenticated using (true);

drop policy if exists practical_insert_attempts on public.practical_attempts;
create policy practical_insert_attempts on public.practical_attempts
  for insert to anon, authenticated with check (true);

-- 관리자 목록 / 문제 신고 : 아무 정책도 두지 않아 서버 기능만 접근합니다.
revoke all on public.admins           from anon, authenticated;
revoke all on public.question_reports from anon, authenticated;

-- =============================================================
-- 문제 사진 보관함
-- =============================================================
insert into storage.buckets (id, name, public)
values ('question-images', 'question-images', true)
on conflict (id) do nothing;

drop policy if exists question_images_read on storage.objects;
create policy question_images_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'question-images');

drop policy if exists question_images_upload on storage.objects;
create policy question_images_upload on storage.objects
  for insert to authenticated
  with check (bucket_id = 'question-images');