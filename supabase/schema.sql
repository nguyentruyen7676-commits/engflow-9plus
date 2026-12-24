-- ================================================================
-- EngFlow 9+ · Supabase Free Tier Schema (Private Study Group)
-- Hướng dẫn: Mở Supabase Dashboard -> SQL Editor -> dán & Run!
-- ================================================================

-- 1. Bảng hồ sơ & bảng xếp hạng chăm học (nhóm riêng theo group_code)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Học sinh',
  avatar_emoji text not null default '🌿',
  group_code text not null default 'TEAM9PLUS',
  target_score numeric(3,1) not null default 8.5,
  xp_total integer not null default 0,
  xp_week integer not null default 0,
  xp_month integer not null default 0,
  streak_days integer not null default 0,
  longest_streak integer not null default 0,
  week_key text not null default '',
  month_key text not null default '',
  minutes_today integer not null default 0,
  cards_mastered integer not null default 0,
  questions_done integer not null default 0,
  last_study_date text not null default '',
  updated_at timestamptz not null default now()
);

-- 2. Bảng lưu dữ liệu học riêng tư của từng tài khoản (tài liệu, highlight, note, SRS)
-- Đảm bảo sách chụp/tài liệu khoá học chỉ chủ tài khoản mới đọc & sửa được!
create table if not exists public.user_states (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 3. Bật Row Level Security (RLS) để bảo mật dữ liệu riêng
alter table public.profiles enable row level security;
alter table public.user_states enable row level security;

-- Chỉ chủ tài khoản đọc & ghi dữ liệu học riêng (sách, ghi chú, highlight, API key local không đẩy lên)
drop policy if exists "user_states_own_select" on public.user_states;
create policy "user_states_own_select" on public.user_states
  for select using (auth.uid() = user_id);

drop policy if exists "user_states_own_insert" on public.user_states;
create policy "user_states_own_insert" on public.user_states
  for insert with check (auth.uid() = user_id);

drop policy if exists "user_states_own_update" on public.user_states;
create policy "user_states_own_update" on public.user_states
  for update using (auth.uid() = user_id);

-- Hàm lấy group_code của user hiện tại (security definer để tránh lỗi vòng lặp RLS)
create or replace function public.my_group_code()
returns text language sql security definer stable set search_path = public as $$
  select group_code from public.profiles where id = auth.uid();
$$;

-- Thành viên cùng group_code có thể xem chỉ số chăm học trên BXH (KHÔNG thấy tài liệu riêng)
drop policy if exists "profiles_group_select" on public.profiles;
create policy "profiles_group_select" on public.profiles
  for select using (
    auth.uid() = id
    or group_code = public.my_group_code()
  );

drop policy if exists "profiles_own_insert" on public.profiles;
create policy "profiles_own_insert" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "profiles_own_update" on public.profiles;
create policy "profiles_own_update" on public.profiles
  for update using (auth.uid() = id);

-- Tự động tạo dòng profile khi user đăng ký tài khoản mới
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Index hỗ trợ BXH nhanh
create index if not exists idx_profiles_group_xp on public.profiles (group_code, xp_week desc);
