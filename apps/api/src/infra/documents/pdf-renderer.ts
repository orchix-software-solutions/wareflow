import puppeteer from "puppeteer";

/**
 * Renders an HTML string to a PDF buffer via headless Chrome.
 *
 * ponytail: launches a fresh browser per call. Fine at current PDF volume;
 * switch to a shared/pooled puppeteer instance (launch once, reuse `browser.newPage()`)
 * if PDF generation becomes frequent enough for launch overhead to matter.
 */
export async function renderHtmlToPdf(html: string): Promise<Buffer> {
  const browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready); // Poppins from Google Fonts; falls back to system fonts offline
    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: { top: "16px", bottom: "16px", left: "16px", right: "16px" },
    });
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}

/** Fetches an image URL and returns it as a base64 data URI, or null if unreachable. */
export async function fetchImageAsDataUri(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") ?? "image/png";
    const buffer = Buffer.from(await res.arrayBuffer());
    return `data:${contentType};base64,${buffer.toString("base64")}`;
  } catch {
    return null;
  }
}
