import { LeadsView } from "@/components/b2b/leads-view";

export const metadata = { title: "Mis leads", robots: { index: false, follow: false } };

export default function Leads() {
  return <LeadsView />;
}
