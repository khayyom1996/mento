import { NextResponse } from "next/server";
import { chunkText, extractPdfText } from "@/lib/pdf";
import { setBook } from "@/lib/store";

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Нужен файл PDF (поле 'file')" }, { status: 400 });
    }
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      return NextResponse.json({ error: "Поддерживается только PDF" }, { status: 400 });
    }

    const buf = await file.arrayBuffer();
    const text = await extractPdfText(buf);

    if (!text) {
      return NextResponse.json(
        { error: "Не удалось извлечь текст. Возможно, PDF отсканирован без текстового слоя." },
        { status: 422 },
      );
    }

    const chunks = chunkText(text);
    await setBook(file.name, chunks, text.length);

    return NextResponse.json({ ok: true, fileName: file.name, chars: text.length, chunks: chunks.length });
  } catch (err) {
    console.error("book route error:", err);
    return NextResponse.json({ error: "Не удалось обработать PDF" }, { status: 500 });
  }
}
