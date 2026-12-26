-- PickMyPhone – Postgres / Supabase schema
-- Run in the Supabase SQL editor (or psql), then `npm run db:seed` to load the sample dataset.

create table if not exists phones (
  id               text primary key,
  brand            text not null,
  model            text not null,
  launch_date      date,
  price_inr        integer not null check (price_inr > 0),
  chipset          text,
  ram_options      integer[],
  storage_options  integer[],
  display          jsonb,
  battery_capacity integer,
  charging_speed   integer,
  camera_specs     jsonb,
  video_capabilities text,
  software         jsonb,
  update_policy    jsonb,
  connectivity     jsonb,
  durability       jsonb,
  benchmark_scores jsonb,         -- real benchmark numbers once imported from a permitted source
  camera_rating    numeric, battery_rating numeric, display_rating numeric, performance_rating numeric,
  pros             text[], cons text[],
  source_url       text,
  data_quality     text not null default 'sample' check (data_quality in ('sample','sourced','verified')),
  last_updated     date not null default current_date,
  data             jsonb not null    -- full application record (what the app reads)
);
create index if not exists phones_price_idx on phones(price_inr);
create index if not exists phones_brand_idx on phones(brand);

create table if not exists phone_specifications (
  phone_id text references phones(id) on delete cascade,
  spec_key text not null,
  spec_value text not null,
  source_url text,
  primary key (phone_id, spec_key)
);

create table if not exists price_history (
  id bigserial primary key,
  phone_id text references phones(id) on delete cascade,
  price_inr integer not null,
  retailer text,
  source_url text,
  observed_on date not null default current_date
);
create index if not exists price_history_phone_idx on price_history(phone_id, observed_on desc);

create table if not exists benchmarks (
  id bigserial primary key,
  phone_id text references phones(id) on delete cascade,
  benchmark text not null,        -- e.g. 'Geekbench 6 multi-core'
  score numeric not null,
  source_name text not null,
  source_url text,
  license_note text,              -- record the permission/licence under which the number was imported
  measured_on date
);

create table if not exists quiz_sessions (            -- user questionnaire responses
  id uuid primary key default gen_random_uuid(),
  answers jsonb not null,
  dealbreakers text[] default '{}',
  top_phone_ids text[] default '{}',                  -- recommendation results (top picks)
  created_at timestamptz not null default now()
);

create table if not exists user_preferences (
  user_id uuid primary key,
  theme text default 'dark',
  saved_answers jsonb,
  compare_ids text[] default '{}',
  updated_at timestamptz default now()
);

create table if not exists recommendation_results (
  id bigserial primary key,
  session_id uuid references quiz_sessions(id) on delete cascade,
  phone_id text references phones(id),
  rank integer not null,
  match_percent integer not null,
  category_scores jsonb,
  reasons text[]
);

alter table phones enable row level security;
alter table quiz_sessions enable row level security;
create policy "phones are public" on phones for select using (true);
-- quiz_sessions is written only by the server using the service-role key.
