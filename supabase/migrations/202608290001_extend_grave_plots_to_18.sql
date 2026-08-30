begin;

-- Extend the existing allowlist without touching or renaming any grave rows.
-- Dropping and recreating these named objects makes reruns safe in environments
-- where the migration may have been applied manually before being recorded.
alter table public.graves
  drop constraint if exists graves_plot_allowed;

alter table public.graves
  add constraint graves_plot_allowed check (
    plot_id in (
      'old-yard-01', 'old-yard-02', 'old-yard-03',
      'old-yard-04', 'old-yard-05', 'old-yard-06',
      'old-yard-07', 'old-yard-08', 'old-yard-09',
      'old-yard-10', 'old-yard-11', 'old-yard-12',
      'old-yard-13', 'old-yard-14', 'old-yard-15',
      'old-yard-16', 'old-yard-17', 'old-yard-18'
    )
  ) not valid;

alter table public.graves
  validate constraint graves_plot_allowed;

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
      'old-yard-10', 'old-yard-11', 'old-yard-12',
      'old-yard-13', 'old-yard-14', 'old-yard-15',
      'old-yard-16', 'old-yard-17', 'old-yard-18'
    )
    and (
      (
        cause_of_death = 'Other'
        and custom_cause is not null
        and char_length(btrim(custom_cause)) between 1 and 60
      )
      or (cause_of_death <> 'Other' and custom_cause is null)
    )
  );

commit;
