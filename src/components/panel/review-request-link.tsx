"use client";

import { useTransition } from "react";
import { MessageCircle } from "lucide-react";
import { markReviewRequested } from "@/app/app/actions";

/** Abre WhatsApp con el mensaje ya escrito y anota que se ha pedido la reseña. */
export function ReviewRequestLink({ href, customerId, label = "Pedir reseña" }: { href: string; customerId: string; label?: string }) {
  const [, start] = useTransition();
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => start(() => markReviewRequested(customerId))}
      className="inline-flex h-10 items-center gap-1 rounded-xl bg-[#25D366] px-3 text-sm font-semibold text-white"
    >
      <MessageCircle className="h-4 w-4" /> {label}
    </a>
  );
}
