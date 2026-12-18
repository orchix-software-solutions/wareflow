"use client";

import { useEffect } from "react";
import { useSeoStore } from "@/store/use-seo-store";

/**
 * Registers the current page's SEO metadata. Call once per page (or render a
 * `<PageSeo>` in server components). `SeoProvider` reads this, applies the
 * meta title template from General Settings, and updates the document title
 * and meta description on route changes.
 *
 * @param title       Raw page title, e.g. "Categories" (no " | WareFlow" suffix).
 * @param description Optional page meta description; the settings default is
 *                    used when omitted.
 */
export function useSeo(title: string, description?: string): void {
  const setSeo = useSeoStore((s) => s.setSeo);

  useEffect(() => {
    setSeo(title, description);
  }, [title, description, setSeo]);
}
