-- 모의투자 계정과 계좌. Supabase 대시보드의 SQL Editor에 붙여 넣어 한 번 실행하세요.

create table public.profiles (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  nickname   text not null check (char_length(nickname) between 2 and 12),
  created_at timestamptz not null default now()
);
-- 대소문자를 구분하지 않고 닉네임이 겹치지 않게 한다.
create unique index profiles_nickname_key on public.profiles (lower(nickname));

create table public.accounts (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  mine       jsonb not null,                  -- 내 가상 계좌
  ai         jsonb not null,                  -- AI 팀 가상 계좌
  version    integer not null default 0,      -- 동시에 들어온 거래가 서로 덮어쓰지 않게 하는 번호
  total_mine numeric not null default 10000000, -- 랭킹용 총자산(원)
  total_ai   numeric not null default 10000000,
  updated_at timestamptz not null default now()
);
create index accounts_total_mine_idx on public.accounts (total_mine desc);

-- 계좌는 서버(service role)만 바꾼다. 브라우저에서 직접 고칠 수 없게 쓰기 권한을 모두 막는다.
alter table public.profiles enable row level security;
alter table public.accounts enable row level security;

revoke insert, update, delete on public.profiles from anon, authenticated;
revoke insert, update, delete on public.accounts from anon, authenticated;
revoke select on public.profiles, public.accounts from anon;

create policy "내 계좌만 읽기" on public.accounts for select to authenticated using (auth.uid() = user_id);
create policy "닉네임은 로그인한 사람에게 공개" on public.profiles for select to authenticated using (true);
