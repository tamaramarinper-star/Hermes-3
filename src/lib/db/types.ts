import type { LeadStatus } from "@/lib/b2b/types";

/** Filas tal como las devuelve Supabase (snake_case). Solo los campos que usa la app. */
export type LeadRow = {
  id: string;
  owner_id: string | null;
  tenant_id: string | null;
  business_name: string;
  contact_name: string | null;
  city: string | null;
  address: string | null;
  sector: string | null;
  rating: number | null;
  reviews_count: number | null;
  phone_e164: string | null;
  email: string | null;
  website: string | null;
  place_id: string | null;
  status: LeadStatus;
  created_at: string;
};

export type TenantStatus = "active" | "suspended" | "deleted";
export type Plan = "prueba" | "basico" | "pro";

export type TenantRow = {
  id: string;
  name: string;
  status: TenantStatus;
  phone_e164: string | null;
  timezone: string;
  google_review_url: string | null;
  stripe_customer_id: string | null;
  contact_name: string | null;
  email: string | null;
  sector: string | null;
  city: string | null;
  notes: string | null;
  plan: Plan;
  monthly_price_eur: number;
  trial_ends_at: string;
  created_at: string;
};

export type CustomerRow = {
  id: string;
  tenant_id: string;
  full_name: string | null;
  phone_e164: string | null;
  email: string | null;
  notes: string | null;
  last_review_request_at: string | null;
  created_at: string;
};

export type ServiceRow = {
  id: string;
  tenant_id: string;
  name: string;
  duration_minutes: number;
  price_eur: number | null;
  active: boolean;
};

export type AppointmentStatus = "pending" | "confirmed" | "completed" | "canceled" | "no_show";

export type AppointmentRow = {
  id: string;
  tenant_id: string;
  customer_id: string | null;
  service_id: string | null;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
  notes: string | null;
};

export type ReviewRow = {
  id: string;
  tenant_id: string;
  customer_id: string | null;
  rating: number;
  comment: string | null;
  source: "internal" | "google" | "other";
  created_at: string;
};

export type SubscriptionRow = {
  tenant_id: string;
  status: string;
  trial_end: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
};
