"use client";

import { useEffect } from "react";
import { track } from "@/lib/demo/track-client";

/** Registra una visita de la landing (una vez por carga). */
export function DemoViewTracker({ slug }: { slug: string }) {
  useEffect(() => {
    track(slug, "view");
  }, [slug]);
  return null;
}
