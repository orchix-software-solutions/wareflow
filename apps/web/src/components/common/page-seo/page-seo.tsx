"use client";

import { useSeo } from "@/hooks/use-seo";

interface PageSeoProps {
  /** Raw page title, e.g. "Sign In" (the template adds the suffix). */
  title: string;
  /** Optional page meta description; the settings default is used when omitted. */
  description?: string;
}

/**
 * Declarative SEO for pages — usable inside server components (e.g. auth pages)
 * where the `useSeo` hook cannot be called directly. Renders nothing.
 */
export function PageSeo({ title, description }: PageSeoProps) {
  useSeo(title, description);
  return null;
}
