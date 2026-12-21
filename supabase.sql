-- À coller dans Supabase > SQL Editor > New query, puis « Run ».
create table if not exists livres (
  id text primary key,
  data jsonb not null,
  updated_at bigint not null,
  deleted boolean not null default false
);
create table if not exists couvertures (
  id text primary key,
  data text,
  updated_at bigint not null
);
create index if not exists livres_maj on livres (updated_at);
create index if not exists couvertures_maj on couvertures (updated_at);

-- Sécurité : seules les personnes connectées avec le code d'accès peuvent lire ou écrire.
alter table livres enable row level security;
alter table couvertures enable row level security;
create policy "lecteurs connectes" on livres for all to authenticated using (true) with check (true);
create policy "lecteurs connectes" on couvertures for all to authenticated using (true) with check (true);

-- Droits d'accès via l'API (nécessaires sur les projets récents).
grant usage on schema public to authenticated;
grant select, insert, update, delete on table livres, couvertures to authenticated;

-- Journal culturel (sorties et répliques) : même principe que les livres.
create table if not exists journal (
  id text primary key,
  data jsonb not null,
  updated_at bigint not null,
  deleted boolean not null default false
);
create index if not exists journal_maj on journal (updated_at);
alter table journal enable row level security;
create policy "lecteurs connectes" on journal for all to authenticated using (true) with check (true);
grant select, insert, update, delete on table journal to authenticated;
