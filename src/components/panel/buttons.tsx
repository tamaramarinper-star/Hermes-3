"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/** Botón de envío que se desactiva y muestra un spinner mientras la acción del servidor trabaja. */
export function SubmitButton({ children, className }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      className={cn(
        "inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-gradient px-5 font-bold text-white disabled:opacity-60",
        className,
      )}
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" />} {children}
    </button>
  );
}

/** Botón de envío que pide confirmación antes de borrar. */
export function ConfirmButton({ children, message, className }: { children: React.ReactNode; message: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
      className={cn("text-xs font-medium text-red-600 disabled:opacity-50", className)}
    >
      {children}
    </button>
  );
}
