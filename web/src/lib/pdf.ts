import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

/** Извлекает текст из PDF (буфер). Возвращает очищенный текст или пустую строку. */
export async function extractPdfText(data: ArrayBuffer): Promise<string> {
  const doc = await getDocument({ data: new Uint8Array(data), useSystemFonts: true }).promise;
  const pages: string[] = [];

  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item) => ("str" in item ? (item as { str: string }).str : ""))
      .join(" ");
    pages.push(pageText);
    page.cleanup();
  }

  await doc.cleanup();
  return pages.join("\n\n").replace(/\s+/g, " ").trim();
}

/** Режет текст на перекрывающиеся куски фиксированного размера. */
export function chunkText(text: string, size = 700, overlap = 100): string[] {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return [];
  const chunks: string[] = [];
  let start = 0;
  while (start < cleaned.length) {
    chunks.push(cleaned.slice(start, start + size));
    start += size - overlap;
  }
  return chunks;
}
