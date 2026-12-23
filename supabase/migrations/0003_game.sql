-- 코인·출석·미션 기록. 0002 다음에 SQL Editor에서 실행하세요.
-- 읽기는 기존 정책(내 계좌만)을 따르고, 쓰기는 서버(service role)만 할 수 있습니다.

alter table public.accounts
  add column game jsonb not null default '{}'::jsonb;
