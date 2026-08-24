begin;

create extension if not exists pgcrypto;

create table if not exists public.graves (
  id uuid primary key default gen_random_uuid(),
  project_name text not null,
  github_url text not null,
  born_from text not null,
  life_story text not null,
  cause_of_death text not null,
  custom_cause text,
  headstone_type text not null,
  plot_id text not null unique,
  buried_at timestamptz not null default now(),
  created_at timestamptz not null default now(),

  constraint graves_project_name_length check (
    char_length(btrim(project_name)) between 1 and 80
  ),
  constraint graves_github_url_format check (
    char_length(github_url) <= 2048
    and github_url ~* '^https://github\.com/[A-Za-z0-9][A-Za-z0-9-]{0,38}/[A-Za-z0-9._-]+/?$'
  ),
  constraint graves_born_from_length check (
    char_length(btrim(born_from)) between 1 and 140
  ),
  constraint graves_life_story_length check (
    char_length(btrim(life_story)) between 1 and 500
  ),
  constraint graves_cause_allowed check (
    cause_of_death in (
      'Scope creep',
      'No users',
      'Lost interest',
      'Too expensive',
      'Bad idea',
      'Better competitor',
      'AI replaced it',
      'Never shipped',
      'Built the wrong thing',
      'Founder got distracted',
      'Other'
    )
  ),
  constraint graves_custom_cause_valid check (
    (
      cause_of_death = 'Other'
      and custom_cause is not null
      and char_length(btrim(custom_cause)) between 1 and 60
    )
    or (
      cause_of_death <> 'Other'
      and custom_cause is null
    )
  ),
  constraint graves_headstone_allowed check (
    headstone_type in ('rounded', 'peaked', 'slab', 'cross', 'tablet', 'obelisk')
  ),
  constraint graves_plot_allowed check (
    plot_id in (
      'old-yard-01', 'old-yard-02', 'old-yard-03',
      'old-yard-04', 'old-yard-05', 'old-yard-06',
      'old-yard-07', 'old-yard-08', 'old-yard-09',
      'old-yard-10', 'old-yard-11', 'old-yard-12'
    )
  )
);

alter table public.graves enable row level security;

drop policy if exists "Public can read graves" on public.graves;
create policy "Public can read graves"
  on public.graves
  for select
  to anon
  using (true);

drop policy if exists "Public can bury valid projects" on public.graves;
create policy "Public can bury valid projects"
  on public.graves
  for insert
  to anon
  with check (
    char_length(btrim(project_name)) between 1 and 80
    and char_length(btrim(born_from)) between 1 and 140
    and char_length(btrim(life_story)) between 1 and 500
    and cause_of_death in (
      'Scope creep', 'No users', 'Lost interest', 'Too expensive', 'Bad idea',
      'Better competitor', 'AI replaced it', 'Never shipped',
      'Built the wrong thing', 'Founder got distracted', 'Other'
    )
    and headstone_type in ('rounded', 'peaked', 'slab', 'cross', 'tablet', 'obelisk')
    and plot_id in (
      'old-yard-01', 'old-yard-02', 'old-yard-03',
      'old-yard-04', 'old-yard-05', 'old-yard-06',
      'old-yard-07', 'old-yard-08', 'old-yard-09',
      'old-yard-10', 'old-yard-11', 'old-yard-12'
    )
    and (
      (cause_of_death = 'Other' and custom_cause is not null and char_length(btrim(custom_cause)) between 1 and 60)
      or (cause_of_death <> 'Other' and custom_cause is null)
    )
  );

revoke all on table public.graves from anon, authenticated;
grant select on table public.graves to anon;
grant insert (
  project_name,
  github_url,
  born_from,
  life_story,
  cause_of_death,
  custom_cause,
  headstone_type,
  plot_id
) on table public.graves to anon;

insert into public.graves (
  project_name, github_url, born_from, life_story, cause_of_death,
  custom_cause, headstone_type, plot_id, buried_at
)
values
  (
    'Todo.txt 2.0',
    'https://github.com/fictional-dev/todo-txt-2',
    'During a suspiciously productive Sunday afternoon',
    'A revolutionary plain-text todo app with seventeen priority levels. The README was immaculate. The app never learned how to mark a task complete.',
    'Built the wrong thing', null, 'rounded', 'old-yard-01', '2025-02-14T12:00:00Z'
  ),
  (
    'Regex Dating',
    'https://github.com/fictional-dev/regex-dating',
    'A bad joke in the office kitchen',
    'Dating profiles matched exclusively through regular expressions. It attracted three users, all of whom escaped the character class.',
    'No users', null, 'cross', 'old-yard-02', '2024-11-03T12:00:00Z'
  ),
  (
    'YaaS',
    'https://github.com/fictional-dev/yaas',
    'A pitch deck with too many gradients',
    'Yet-another-as-a-Service promised to disrupt disruption itself. Nobody could remember what it did by the second stand-up.',
    'Bad idea', null, 'slab', 'old-yard-04', '2025-06-21T12:00:00Z'
  ),
  (
    'Ship It Maybe',
    'https://github.com/fictional-dev/ship-it-maybe',
    'A hackathon with unlimited cold brew',
    'A deployment tool that asked “Are you sure?” until everyone went home. It reached release candidate 0.0.0-rc.19 and went no further.',
    'Never shipped', null, 'peaked', 'old-yard-07', '2023-09-18T12:00:00Z'
  ),
  (
    'Tab Zero',
    'https://github.com/fictional-dev/tab-zero',
    'Tab number 184 in a browser window',
    'An extension that closed every browser tab except the important ones. It considered all tabs important and consumed 1.4 GB of memory explaining why.',
    'Better competitor', null, 'obelisk', 'old-yard-10', '2024-04-01T12:00:00Z'
  )
on conflict (plot_id) do nothing;

commit;
