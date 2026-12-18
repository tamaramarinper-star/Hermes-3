-- ============================================================
-- HERMES 3 · Esquema inicial multi-tenant (Supabase / PostgreSQL 15+)
-- Ejecutar con: supabase db push   (o pegar en el SQL Editor)
-- ============================================================

create extension if not exists pgcrypto;
create extension if not exists citext;
create extension if not exists btree_gist;   -- evita solapes de citas

-- ------------------------------------------------------------
-- ENUMS
-- ------------------------------------------------------------
create type public.user_role as enum ('super_admin', 'sales_agent', 'tenant_admin', 'staff');
create type public.tenant_status as enum ('active', 'suspended', 'deleted');
create type public.subscription_status as enum
  ('trialing', 'active', 'past_due', 'canceled', 'unpaid', 'incomplete', 'incomplete_expired', 'paused');
create type public.appointment_status as enum ('pending', 'confirmed', 'completed', 'canceled', 'no_show');
create type public.appointment_source as enum ('whatsapp', 'manual', 'web', 'google_calendar');
create type public.review_source as enum ('internal', 'google', 'other');
create type public.lead_status as enum
  ('nuevo', 'contactado', 'demo_vista', 'en_seguimiento', 'prueba_activada', 'cliente', 'descartado');

-- ------------------------------------------------------------
-- TENANTS (cada negocio cliente)
-- ------------------------------------------------------------
create table public.tenants (
  id                       uuid primary key default gen_random_uuid(),
  name                     text not null,
  status                   public.tenant_status not null default 'active',
  phone_e164               text,
  timezone                 text not null default 'Europe/Madrid',
  google_review_url        text,
  stripe_customer_id       text unique,
  created_at               timestamptz not null default now()
);

-- ------------------------------------------------------------
-- USERS (perfil ligado a auth.users)
-- ------------------------------------------------------------
create table public.users (
  id         uuid primary key references auth.users (id) on delete cascade,
  tenant_id  uuid references public.tenants (id) on delete cascade,
  role       public.user_role not null default 'staff',
  full_name  text,
  created_at timestamptz not null default now()
);
create index users_tenant_idx on public.users (tenant_id);

-- Helpers para RLS (security definer: no recursan sobre users)
create or replace function public.current_tenant_id() returns uuid
language sql stable security definer set search_path = public as
$$ select tenant_id from public.users where id = auth.uid() $$;

create or replace function public.current_role_name() returns public.user_role
language sql stable security definer set search_path = public as
$$ select role from public.users where id = auth.uid() $$;

create or replace function public.is_super_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce(public.current_role_name() = 'super_admin', false) $$;

create or replace function public.is_sales() returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce(public.current_role_name() in ('sales_agent', 'super_admin'), false) $$;

-- ------------------------------------------------------------
-- SUSCRIPCIONES (espejo de Stripe)
-- ------------------------------------------------------------
create table public.subscriptions (
  id                     uuid primary key default gen_random_uuid(),
  tenant_id              uuid not null references public.tenants (id) on delete cascade,
  stripe_subscription_id text not null unique,
  stripe_price_id        text,
  status                 public.subscription_status not null,
  trial_end              timestamptz,
  current_period_end     timestamptz,
  cancel_at_period_end   boolean not null default false,
  updated_at             timestamptz not null default now()
);
create index subscriptions_tenant_idx on public.subscriptions (tenant_id);

-- ------------------------------------------------------------
-- CATÁLOGO, CLIENTES Y CITAS
-- ------------------------------------------------------------
create table public.services (
  id               uuid primary key default gen_random_uuid(),
  tenant_id        uuid not null references public.tenants (id) on delete cascade,
  name             text not null,
  duration_minutes integer not null check (duration_minutes > 0),
  price_eur        numeric(8, 2),
  active           boolean not null default true
);
create index services_tenant_idx on public.services (tenant_id);

create table public.customers (
  id         uuid primary key default gen_random_uuid(),
  tenant_id  uuid not null references public.tenants (id) on delete cascade,
  full_name  text,
  phone_e164 text,
  email      citext,
  created_at timestamptz not null default now(),
  unique (tenant_id, phone_e164)
);

create table public.appointments (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references public.tenants (id) on delete cascade,
  customer_id uuid references public.customers (id) on delete set null,
  service_id  uuid references public.services (id) on delete set null,
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  status      public.appointment_status not null default 'confirmed',
  source      public.appointment_source not null default 'whatsapp',
  google_event_id text,
  created_at  timestamptz not null default now(),
  check (ends_at > starts_at),
  -- una misma agenda no puede tener dos citas activas solapadas
  exclude using gist (
    tenant_id with =,
    tstzrange(starts_at, ends_at) with &&
  ) where (status in ('pending', 'confirmed'))
);
create index appointments_tenant_start_idx on public.appointments (tenant_id, starts_at);

-- ------------------------------------------------------------
-- RESEÑAS
-- ------------------------------------------------------------
create table public.reviews (
  id             uuid primary key default gen_random_uuid(),
  tenant_id      uuid not null references public.tenants (id) on delete cascade,
  appointment_id uuid references public.appointments (id) on delete set null,
  rating         smallint not null check (rating between 1 and 5),
  comment        text,
  source         public.review_source not null default 'internal',
  redirected_to_google boolean not null default false,
  created_at     timestamptz not null default now()
);
create index reviews_tenant_idx on public.reviews (tenant_id, created_at desc);

-- ------------------------------------------------------------
-- B2B: LEADS, ENLACES ÚNICOS, EVENTOS Y PLANTILLAS
-- ------------------------------------------------------------
create table public.leads (
  id            uuid primary key default gen_random_uuid(),
  owner_id      uuid references public.users (id) on delete set null,
  tenant_id     uuid references public.tenants (id) on delete set null,
  business_name text not null,
  contact_name  text,
  city          text,
  address       text,
  sector        text,
  rating        numeric(2, 1),
  reviews_count integer,
  phone_e164    text,
  email         citext,
  website       text,
  place_id      text,
  list_name     text,
  status        public.lead_status not null default 'nuevo',
  created_at    timestamptz not null default now()
);
create index leads_owner_idx on public.leads (owner_id, status);
create unique index leads_place_owner_uniq on public.leads (owner_id, place_id) where place_id is not null;

create table public.demo_pages (
  slug       text primary key,
  lead_id    uuid not null references public.leads (id) on delete cascade,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
create index demo_pages_lead_idx on public.demo_pages (lead_id);

create table public.lead_events (
  id         uuid primary key default gen_random_uuid(),
  lead_id    uuid not null references public.leads (id) on delete cascade,
  type       text not null,
  meta       jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index lead_events_lead_idx on public.lead_events (lead_id, created_at desc);

create table public.message_templates (
  id         uuid primary key default gen_random_uuid(),
  scope      text not null default 'b2b_outreach',
  channel    text not null check (channel in ('whatsapp', 'sms', 'email')),
  name       text not null,
  subject    text,
  body       text not null,
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------
-- ROW LEVEL SECURITY
-- ------------------------------------------------------------
alter table public.tenants           enable row level security;
alter table public.users             enable row level security;
alter table public.subscriptions     enable row level security;
alter table public.services          enable row level security;
alter table public.customers         enable row level security;
alter table public.appointments      enable row level security;
alter table public.reviews           enable row level security;
alter table public.leads             enable row level security;
alter table public.demo_pages        enable row level security;
alter table public.lead_events       enable row level security;
alter table public.message_templates enable row level security;

-- Tenants: cada negocio ve el suyo; super_admin ve todos
create policy tenants_select on public.tenants for select
  using (id = public.current_tenant_id() or public.is_super_admin());
create policy tenants_update on public.tenants for update
  using (id = public.current_tenant_id() and public.current_role_name() = 'tenant_admin')
  with check (id = public.current_tenant_id());

-- Users: cada uno ve a su equipo; super_admin ve todos
create policy users_select on public.users for select
  using (id = auth.uid() or tenant_id = public.current_tenant_id() or public.is_super_admin());

-- Tablas del negocio: aislamiento total por tenant
create policy subscriptions_select on public.subscriptions for select
  using (tenant_id = public.current_tenant_id() or public.is_super_admin());

create policy services_all on public.services for all
  using (tenant_id = public.current_tenant_id() or public.is_super_admin())
  with check (tenant_id = public.current_tenant_id());

create policy customers_all on public.customers for all
  using (tenant_id = public.current_tenant_id() or public.is_super_admin())
  with check (tenant_id = public.current_tenant_id());

create policy appointments_all on public.appointments for all
  using (tenant_id = public.current_tenant_id() or public.is_super_admin())
  with check (tenant_id = public.current_tenant_id());

create policy reviews_all on public.reviews for all
  using (tenant_id = public.current_tenant_id() or public.is_super_admin())
  with check (tenant_id = public.current_tenant_id());

-- B2B: cada comercial ve sus leads; super_admin ve todos. Los negocios cliente no ven nada de esto.
create policy leads_all on public.leads for all
  using (public.is_sales() and (owner_id = auth.uid() or public.is_super_admin()))
  with check (public.is_sales() and (owner_id = auth.uid() or public.is_super_admin()));

create policy demo_pages_all on public.demo_pages for all
  using (public.is_sales() and exists (
    select 1 from public.leads l where l.id = lead_id and (l.owner_id = auth.uid() or public.is_super_admin())))
  with check (public.is_sales());

create policy lead_events_all on public.lead_events for all
  using (public.is_sales() and exists (
    select 1 from public.leads l where l.id = lead_id and (l.owner_id = auth.uid() or public.is_super_admin())))
  with check (public.is_sales());

create policy message_templates_select on public.message_templates for select using (public.is_sales());
create policy message_templates_write on public.message_templates for all
  using (public.is_super_admin()) with check (public.is_super_admin());

-- ------------------------------------------------------------
-- PLANTILLAS B2B POR DEFECTO
-- ------------------------------------------------------------
insert into public.message_templates (channel, name, subject, body) values
('whatsapp', 'Primer contacto WhatsApp', null,
 'Hola, equipo de {{nombre_negocio}} 👋 He preparado una página para enseñaros cómo una recepcionista con IA en WhatsApp podría atender vuestras consultas 24 h y reservar citas automáticamente en {{ciudad}}. Con {{valoracion_actual}}★ ya tenéis buena reputación; esto os ayuda a no perder clientes. Echadle un vistazo (30 días gratis): {{enlace_unico}}'),
('whatsapp', 'Seguimiento tras ver la demo', null,
 '¡Hola de nuevo, {{nombre_negocio}}! Vi que pudisteis echar un ojo a la demo. ¿Os lo dejo configurado esta semana? Son 15 min y la prueba es gratis 30 días: {{enlace_unico}}'),
('sms', 'Primer contacto SMS', null,
 '{{nombre_negocio}}: os he preparado una demo de recepcionista IA por WhatsApp con 30 días gratis: {{enlace_unico}}'),
('email', 'Primer contacto Email', '{{nombre_negocio}}: ¿cuántas consultas se os escapan al mes?',
 E'Hola,\n\nHe preparado una página personalizada para {{nombre_negocio}} con una estimación de las consultas que podríais estar perdiendo y cómo Hermes 3 las atendería por WhatsApp 24 h.\n\nPodéis verla aquí: {{enlace_unico}}\n\nUn saludo,\n{{nombre_comercial}}');
-- ============================================================
-- HERMES 3 · 0002 · Panel de admin + portal de clientes
-- Ejecutar DESPUÉS de 0001_init.sql
-- ============================================================

-- ------------------------------------------------------------
-- Ficha comercial del cliente (negocio)
-- ------------------------------------------------------------
alter table public.tenants
  add column if not exists contact_name       text,
  add column if not exists email              citext,
  add column if not exists sector             text,
  add column if not exists city               text,
  add column if not exists notes              text,
  add column if not exists plan               text not null default 'prueba'
    check (plan in ('prueba', 'basico', 'pro')),
  add column if not exists monthly_price_eur  numeric(8, 2) not null default 49 check (monthly_price_eur >= 0),
  add column if not exists trial_ends_at      timestamptz not null default (now() + interval '30 days');

-- Contactos del negocio (sus clientes finales) y reseñas
alter table public.customers
  add column if not exists notes text,
  add column if not exists last_review_request_at timestamptz;

alter table public.appointments
  add column if not exists notes text;

alter table public.reviews
  add column if not exists customer_id uuid references public.customers (id) on delete set null;

-- ------------------------------------------------------------
-- Un cliente (tenant_admin) NO puede cambiarse el plan, el precio, el estado ni la prueba.
-- El service role (auth.uid() es null) y el super_admin sí.
-- ------------------------------------------------------------
create or replace function public.protect_tenant_commercial_columns() returns trigger
language plpgsql security definer set search_path = public as
$$
begin
  if auth.uid() is not null and not public.is_super_admin() then
    if new.status is distinct from old.status
       or new.plan is distinct from old.plan
       or new.monthly_price_eur is distinct from old.monthly_price_eur
       or new.trial_ends_at is distinct from old.trial_ends_at
       or new.stripe_customer_id is distinct from old.stripe_customer_id
       or new.notes is distinct from old.notes then
      raise exception 'No puedes modificar los datos comerciales del negocio';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists tenants_protect_commercial on public.tenants;
create trigger tenants_protect_commercial before update on public.tenants
  for each row execute function public.protect_tenant_commercial_columns();

-- ------------------------------------------------------------
-- RLS: el super_admin también puede ESCRIBIR en todo
-- ------------------------------------------------------------
drop policy if exists tenants_update on public.tenants;
create policy tenants_update on public.tenants for update
  using ((id = public.current_tenant_id() and public.current_role_name() = 'tenant_admin') or public.is_super_admin())
  with check (id = public.current_tenant_id() or public.is_super_admin());

create policy tenants_insert on public.tenants for insert with check (public.is_super_admin());
create policy tenants_delete on public.tenants for delete using (public.is_super_admin());

drop policy if exists services_all on public.services;
create policy services_all on public.services for all
  using (tenant_id = public.current_tenant_id() or public.is_super_admin())
  with check (tenant_id = public.current_tenant_id() or public.is_super_admin());

drop policy if exists customers_all on public.customers;
create policy customers_all on public.customers for all
  using (tenant_id = public.current_tenant_id() or public.is_super_admin())
  with check (tenant_id = public.current_tenant_id() or public.is_super_admin());

drop policy if exists appointments_all on public.appointments;
create policy appointments_all on public.appointments for all
  using (tenant_id = public.current_tenant_id() or public.is_super_admin())
  with check (tenant_id = public.current_tenant_id() or public.is_super_admin());

drop policy if exists reviews_all on public.reviews;
create policy reviews_all on public.reviews for all
  using (tenant_id = public.current_tenant_id() or public.is_super_admin())
  with check (tenant_id = public.current_tenant_id() or public.is_super_admin());

-- Los datos de un cliente final no pueden apuntar a filas de otro negocio
create or replace function public.check_same_tenant() returns trigger
language plpgsql as
$$
begin
  if tg_table_name = 'appointments' then
    if new.customer_id is not null and not exists
         (select 1 from public.customers c where c.id = new.customer_id and c.tenant_id = new.tenant_id) then
      raise exception 'El contacto no pertenece a este negocio';
    end if;
    if new.service_id is not null and not exists
         (select 1 from public.services s where s.id = new.service_id and s.tenant_id = new.tenant_id) then
      raise exception 'El servicio no pertenece a este negocio';
    end if;
  elsif tg_table_name = 'reviews' then
    if new.customer_id is not null and not exists
         (select 1 from public.customers c where c.id = new.customer_id and c.tenant_id = new.tenant_id) then
      raise exception 'El contacto no pertenece a este negocio';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists appointments_same_tenant on public.appointments;
create trigger appointments_same_tenant before insert or update on public.appointments
  for each row execute function public.check_same_tenant();

drop trigger if exists reviews_same_tenant on public.reviews;
create trigger reviews_same_tenant before insert or update on public.reviews
  for each row execute function public.check_same_tenant();

-- Índices para las listas del panel
create index if not exists customers_tenant_created_idx on public.customers (tenant_id, created_at desc);
create index if not exists leads_owner_created_idx on public.leads (owner_id, created_at desc);
