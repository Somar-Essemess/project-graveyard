begin;

-- Rename in place so every existing repository URL remains attached to its grave.
alter table public.graves
  rename column github_url to repository_url;

alter table public.graves
  alter column repository_url drop not null;

alter table public.graves
  drop constraint if exists graves_github_url_format;

alter table public.graves
  add constraint graves_repository_url_format check (
    repository_url is null
    or (
      repository_url = btrim(repository_url)
      and char_length(repository_url) between 1 and 2048
      and repository_url ~* '^https://[^[:space:]/?#]+([/?#][^[:space:]]*)?$'
    )
  );

-- The original column-level insert grant follows the renamed column. Repeating
-- it here makes the intended public insert surface explicit for this schema.
grant insert (repository_url) on table public.graves to anon;

commit;
