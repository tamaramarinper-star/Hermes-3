/** Variables de entorno. Todo es opcional: sin Supabase/Stripe la app sigue sirviendo
 *  /, /registro, /demo/ejemplo y /b2b/ejemplo (previsualización sin base de datos). */

export const appUrl = () => process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const hasSupabase = () =>
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

export const hasSupabaseAdmin = () => hasSupabase() && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);

export const hasStripe = () => Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_ID);

export const hasWhatsApp = () =>
  Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_ACCESS_TOKEN);

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Falta la variable de entorno ${name}`);
  return value;
}
