-- 월간 시즌 랭킹. 0001 다음에 SQL Editor에서 실행하세요.

alter table public.accounts
  add column season        text,                      -- 시즌 시작 총자산을 기록한 시즌 (예: 2026-12)
  add column season_start  numeric,                   -- 그 시즌이 시작될 때의 총자산(원)
  add column season_trades integer not null default 0; -- 이번 시즌 거래 횟수

-- 닉네임과 수익률만 담은 랭킹용 뷰. 서버(service role)만 읽을 수 있고, 브라우저 키로는 읽을 수 없다.
create view public.season_ranking as
select a.user_id,
       p.nickname,
       a.season,
       a.season_trades,
       round(((a.total_mine / a.season_start) - 1) * 100, 2) as pct
from public.accounts a
join public.profiles p on p.user_id = a.user_id
where a.season_start > 0;

revoke all on public.season_ranking from anon, authenticated;

create index accounts_season_idx on public.accounts (season);
