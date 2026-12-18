/**
 * SEO helpers shared by the `useSeo` hook and `SeoProvider`.
 *
 * The final document title is derived from a template configured in General
 * Settings (e.g. `%PAGE_TITLE% | WareFlow`). Pages only supply their own raw
 * page title — the suffix/template lives in settings, never hardcoded per page.
 */

/** Placeholder in the meta title template replaced with the current page title. */
export const PAGE_TITLE_TOKEN = "%PAGE_TITLE%";

/** Fallbacks used before General Settings have loaded from the API. */
export const DEFAULT_META_TITLE_TEMPLATE = `${PAGE_TITLE_TOKEN} | WareFlow`;
export const DEFAULT_APPLICATION_NAME = "WareFlow";

/**
 * Builds the final document title from the template and the current page title.
 * - No page title → just the application name.
 * - Template without the token → the page title alone (avoids an empty suffix).
 */
export function buildDocumentTitle(
  template: string | undefined,
  pageTitle: string | null | undefined,
  applicationName: string,
): string {
  const title = pageTitle?.trim();
  if (!title) return applicationName;

  const effectiveTemplate = template?.trim() || DEFAULT_META_TITLE_TEMPLATE;
  if (!effectiveTemplate.includes(PAGE_TITLE_TOKEN)) return title;

  return effectiveTemplate.split(PAGE_TITLE_TOKEN).join(title);
}
