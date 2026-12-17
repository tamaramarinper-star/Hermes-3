# Hermes 3 · Arquitectura y plan del MVP

Hermes 3 es un SaaS multi-tenant (Next.js 15 App Router + TypeScript + Supabase) que se instala como app en móvil y PC.
Tiene tres pilares:

1. **Portal de negocios**: recepcionista de citas por WhatsApp con IA, embudo de reseñas y suscripción con 30 días de prueba gratis.
2. **Buscador B2B + CRM ligero**: prospección por zonas, enlace único `/demo/[slug]` y contacto con enlaces nativos (WhatsApp, SMS, correo, llamada).
3. **Panel de superadministrador**: KPIs, gestión de tenants, plantillas y configuración global.

Leyenda: ✅ implementado · 🔜 diseñado, se construye en las fases del plan (§10).

## 1. Visión general

| Capa | Tecnología | Estado |
| --- | --- | --- |
| Web / PWA | Next.js 15, React 19, Tailwind, service worker | ✅ |
| Envoltorios nativos (opcional) | Capacitor (iOS/Android), Electron (PC) | ✅ base |
| Auth y datos | Supabase Auth + PostgreSQL con RLS | ✅ esquema |
| Cobros | Stripe Billing (trial 30 días sin tarjeta) | ✅ alta + webhook |
| Mensajería | WhatsApp Cloud API (Meta) | ✅ webhook · 🔜 IA |
| Prospección | Google Places API (New) | ✅ |
| Hosting | Vercel | ✅ |

## 2. Estructura

```
src/app            páginas y route handlers (App Router)
src/components     UI (brand, ui, demo, crm, pwa)
src/lib            demo, outreach, stripe, supabase, whatsapp, b2b
supabase/migrations  esquema SQL + RLS
```

## 3. Rutas

| Ruta | Descripción | Estado |
| --- | --- | --- |
| `/` | portada | ✅ |
| `/registro` | alta con 30 días gratis | ✅ |
| `/demo/[slug]` | landing personalizada por lead (`/demo/ejemplo` sin BD) | ✅ |
| `/b2b/ejemplo` | ficha de lead de ejemplo | ✅ |
| `/privacidad`, `/baja` | legales y baja de comunicaciones | ✅ |
| `/app/*` | portal del negocio (agenda, clientes, reseñas) | 🔜 |
| `/b2b/*` | buscador, listas y fichas reales | 🔜 |
| `/admin/*` | panel de superadministrador | 🔜 |

## 4. API

`/api/onboarding`, `/api/demo/activate`, `/api/demo/track`, `/api/billing/portal`, `/api/stripe/webhook`,
`/api/whatsapp/webhook`, `/api/b2b/places`, `/api/b2b/leads`, `/api/b2b/leads/[id]/outreach`.

## 5. Modelo de datos

`tenants`, `users`, `subscriptions`, `services`, `customers`, `appointments` (con exclusión de solapes),
`reviews`, `whatsapp_messages`, `leads`, `demo_pages`, `lead_events`, `message_templates`. Detalle en `0001_init.sql`.

## 6. Seguridad

- **RLS en todas las tablas**: cada negocio solo ve sus datos; los comerciales solo sus leads; `super_admin` ve todo.
- Las claves `service_role` y los secretos de Stripe/Meta solo se usan en servidor (`server-only`).
- Webhooks verificados: firma de Stripe y `X-Hub-Signature-256` de Meta.
- Landings `/demo/[slug]` con slug aleatorio, caducidad (60 días) y `noindex`.
- Cabeceras de seguridad globales (HSTS, `X-Frame-Options`, `nosniff`, `Permissions-Policy`).

## 7. Cumplimiento (RGPD / LSSI)

- Para negocios (personas jurídicas) se usan datos públicos de su ficha de Google; siempre con enlace de baja visible.
- El contacto en frío se hace desde la app del comercial (deep links): el envío lo confirma una persona.
- Consentimiento explícito en el formulario de activación y registro de eventos.
- 🔜 Revisión jurídica de la política de privacidad antes de producción.

## 8. Flujo de la prueba gratuita

`/demo/[slug]` → formulario con consentimiento → `/registro` (pre-rellenado) → `/api/onboarding` crea tenant + admin + cliente
de Stripe → Stripe Checkout con `trial_period_days: 30` y `payment_method_collection: if_required` → webhook sincroniza `subscriptions`.

## 9. Recepcionista con IA (WhatsApp)

El webhook guarda cada mensaje entrante por tenant (`whatsapp_phone_number_id`). 🔜 El motor de respuesta consulta servicios y
disponibilidad, propone huecos, reserva sin solapes y programa recordatorios y la petición de reseña tras la cita (5★ → Google,
1–3★ → aviso privado al negocio).

## 10. Plan por fases

1. ✅ Esqueleto, PWA, landing de demo, ficha B2B, esquema SQL, alta + Stripe.
2. 🔜 Portal del negocio: agenda, servicios, clientes, ajustes.
3. 🔜 Respuesta con IA por WhatsApp y recordatorios.
4. 🔜 Reseñas automáticas y sincronización con Google Calendar.
5. 🔜 Buscador B2B completo, listas y embudo.
6. 🔜 Panel de superadministrador.
