-- ashrain.out — 시록고 강의실 모니터 · 격언 목소리 (2026-12)
-- 녹음 모드에서 컷마다 녹음한 것(source 'rec')과, 그 녹음으로 학습한 목소리 모델이 만든 것(source 'ai')을 담는다.
-- 파일은 비공개 저장 공간 gy-voice/<uid>/<rec|ai>/<격언 번호>/<컷>.<확장자>, 표는 컷마다 한 줄 + 격언마다 녹음 상태 한 줄.
-- 모두 「본인 것만」(RLS). 여러 번 실행해도 안전.

create table if not exists public.gy_voice_clips (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  entry_id text not null,                 -- 격언 번호(gyeokeon.v2.json entries[].id)
  seg_key text not null,                  -- 컷: title · story-0 · story-1 … · eum · mean · kid
  source text not null default 'rec' check (source in ('rec', 'ai')),
  text text not null default '',          -- 실제로 읽은 글(읽기용 — 「계발(啓發)」은 「계발」로 한 번만)
  path text not null,                     -- gy-voice 안 경로
  mime text not null default '',
  dur_ms integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner, entry_id, seg_key, source)
);
comment on table public.gy_voice_clips is '시록고 격언 목소리 — 컷마다 녹음(rec) · AI 목소리(ai). 모니터는 rec를 먼저 쓴다';

create table if not exists public.gy_voice_entries (
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  entry_id text not null,
  status text not null default 'partial' check (status in ('partial', 'done')),
  done_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (owner, entry_id)
);
comment on table public.gy_voice_entries is '시록고 격언 녹음 창고 — 격언마다 녹음 상태(마지막 컷까지 「이어서」를 누르면 done)';

alter table public.gy_voice_clips enable row level security;
alter table public.gy_voice_entries enable row level security;

drop policy if exists gy_voice_clips_own on public.gy_voice_clips;
create policy gy_voice_clips_own on public.gy_voice_clips for all to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());
drop policy if exists gy_voice_entries_own on public.gy_voice_entries;
create policy gy_voice_entries_own on public.gy_voice_entries for all to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());

create index if not exists gy_voice_clips_owner_entry on public.gy_voice_clips (owner, entry_id);

-- 저장 공간: 비공개, 파일 하나 20MB까지, 본인 폴더(<uid>/…)만
insert into storage.buckets (id, name, public, file_size_limit)
values ('gy-voice', 'gy-voice', false, 20971520)
on conflict (id) do nothing;

drop policy if exists gy_voice_read on storage.objects;
create policy gy_voice_read on storage.objects for select to authenticated
  using (bucket_id = 'gy-voice' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists gy_voice_insert on storage.objects;
create policy gy_voice_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'gy-voice' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists gy_voice_update on storage.objects;
create policy gy_voice_update on storage.objects for update to authenticated
  using (bucket_id = 'gy-voice' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists gy_voice_delete on storage.objects;
create policy gy_voice_delete on storage.objects for delete to authenticated
  using (bucket_id = 'gy-voice' and (storage.foldername(name))[1] = auth.uid()::text);
