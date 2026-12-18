-- Convierte a una persona en ADMINISTRADORA de Hermes 3.
-- 1) En Supabase: Authentication > Users > Add user (correo y contraseña, marca "Auto Confirm User").
-- 2) Cambia el correo de abajo por el tuyo y ejecuta este SQL en el SQL Editor.
insert into public.users (id, role, full_name)
select id, 'super_admin', 'Administradora'
from auth.users
where email = 'CAMBIA-ESTE@CORREO.COM'
on conflict (id) do update set role = 'super_admin', tenant_id = null;
