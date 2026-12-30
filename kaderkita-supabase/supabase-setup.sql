-- Jalankan sekali di SQL Editor Supabase khusus demo skripsi.
-- Tidak menyimpan data warga sebenarnya.
create table if not exists public.posyandu_demo_sessions (
  session_key text primary key,
  state jsonb not null,
  version integer not null check (version >= 0),
  expires_at timestamptz not null
);

alter table public.posyandu_demo_sessions enable row level security;

-- Data hanya diakses melalui Vercel Function dengan server secret key.
revoke all on table public.posyandu_demo_sessions from public, anon, authenticated;
grant select, insert, update, delete on table public.posyandu_demo_sessions to service_role;

create index if not exists posyandu_demo_sessions_expiry_idx
  on public.posyandu_demo_sessions (expires_at);
