"use client";

import { buttonVariants } from "@/components/ui/button";
import { track } from "@/lib/demo/track-client";

type Props = {
  slug: string;
  cta: string;
  href: string;
  size?: "md" | "lg";
  variant?: "primary" | "secondary" | "ghost";
  children: React.ReactNode;
};

export function TrackedCta({ slug, cta, href, size, variant, children }: Props) {
  return (
    <a href={href} onClick={() => track(slug, "cta", { cta })} className={buttonVariants({ size, variant })}>
      {children}
    </a>
  );
}
