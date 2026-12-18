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
