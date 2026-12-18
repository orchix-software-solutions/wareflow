"use client";

import { useEffect } from "react";
import { useGeneralSettings } from "@/hooks/general";
import { useSeoStore } from "@/store/use-seo-store";
import {
  buildDocumentTitle,
  DEFAULT_APPLICATION_NAME,
  DEFAULT_META_TITLE_TEMPLATE,
} from "@/lib/seo";

function ensureMetaDescription(): HTMLMetaElement {
  let tag = document.head.querySelector<HTMLMetaElement>('meta[name="description"]');
  if (!tag) {
    tag = document.createElement("meta");
    tag.name = "description";
    document.head.appendChild(tag);
  }
  return tag;
}

/**
 * Applies each page's registered SEO metadata to the document. Reads the meta
 * title template + default description from General Settings (cached via
 * TanStack Query) and updates `document.title` and `<meta name="description">`
 * whenever the page or the settings change.
 *
 * On client-side navigation Next.js re-applies the route's resolved metadata,
 * which falls back to the root layout ("WareFlow") and overwrites the values we
 * set imperatively. A MutationObserver on `<head>` re-asserts our dynamic values
 * whenever that happens, so the page title/description always win. Writes are
 * guarded on divergence, so the observer settles after one correction (no loop).
 */
export function SeoProvider() {
  const title = useSeoStore((s) => s.title);
  const description = useSeoStore((s) => s.description);
  const { data: settings } = useGeneralSettings();

  const template = settings?.metaTitleTemplate ?? DEFAULT_META_TITLE_TEMPLATE;
  const applicationName = settings?.applicationName ?? DEFAULT_APPLICATION_NAME;
  const defaultDescription = settings?.defaultMetaDescription ?? "";

  useEffect(() => {
    const desiredTitle = buildDocumentTitle(template, title, applicationName);
    const desiredDescription = (description?.trim() || defaultDescription).trim();

    const apply = () => {
      if (document.title !== desiredTitle) document.title = desiredTitle;
      if (desiredDescription) {
        const tag = ensureMetaDescription();
        if (tag.getAttribute("content") !== desiredDescription) {
          tag.setAttribute("content", desiredDescription);
        }
      }
    };

    apply();

    const observer = new MutationObserver(apply);
    observer.observe(document.head, {
      childList: true,
      subtree: true,
      attributes: true,
      characterData: true,
    });
    return () => observer.disconnect();
  }, [template, title, applicationName, description, defaultDescription]);

  return null;
}
