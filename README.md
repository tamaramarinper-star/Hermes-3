# Hermes 3 · Citas · WhatsApp · Reseñas

SaaS multi-tenant (Next.js 15 + Supabase) instalable como app en móvil y PC.

- Arquitectura, esquema, seguridad y plan del MVP: [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md)
- Esquema SQL + RLS: [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql)
- Deep links nativos: [`src/lib/outreach/`](src/lib/outreach)
- Landing personalizada: [`src/app/demo/[slug]/page.tsx`](src/app/demo/[slug]/page.tsx)

```bash
cp .env.example .env.local
npm install
npm run icons      # genera los iconos PNG (una vez)
npm run dev        # http://localhost:3000/demo/ejemplo  ·  /b2b/ejemplo
npm test
```

`/demo/ejemplo` y `/b2b/ejemplo` funcionan sin base de datos para previsualizar.

> Este repositorio es una reconstrucción a partir de la app desplegada en Vercel (`hermes3-rouge.vercel.app`).

## Puesta en marcha del panel (admin + clientes)

1. En Vercel → proyecto → **Storage** → **Create Database** → **Supabase**, y conéctalo al proyecto (rellena las variables solas).
2. En Supabase → **SQL Editor**, pega y ejecuta **`supabase/instalar.sql`** (crea todas las tablas y la seguridad).
3. Abre `/setup` y crea la administradora con el código `B2B_ACCESS_CODE`. Solo funciona una vez.
4. Entra en `/login`: la administradora va a `/admin` (leads, clientes, actividad, cobros) y cada negocio a `/app`
   (contactos, citas, reseñas, ajustes). Los accesos de los clientes se crean desde `/admin/clientes`.

Rutas: `/login` · `/setup` · `/admin/*` (solo `super_admin`) · `/app/*` (usuarios de un negocio).
Cada negocio solo ve sus datos: lo garantiza la base de datos (RLS), no solo la interfaz.

