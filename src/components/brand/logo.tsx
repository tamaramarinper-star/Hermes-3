import Image from "next/image";
import { cn } from "@/lib/utils";

export function LogoMark({ size = 44, className }: { size?: number; className?: string }) {
  return <Image src="/brand-logo.svg" alt="" width={size} height={size} priority className={cn("shrink-0", className)} />;
}

export function Logo({ size = 44, withTagline = false, className }: { size?: number; withTagline?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)} aria-label="Hermes 3">
      <LogoMark size={size} />
      <span className="flex flex-col leading-none">
        <span className="text-[15px] font-extrabold tracking-wide text-ink">
          HERMES <span className="text-gradient">3</span>
        </span>
        {withTagline && (
          <span className="mt-1 text-[9px] font-semibold tracking-[0.18em] text-ink-muted">CITAS · WHATSAPP · RESEÑAS</span>
        )}
      </span>
    </span>
  );
}
