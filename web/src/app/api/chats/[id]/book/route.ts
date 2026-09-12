import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import * as repo from "@/lib/repo";
import { chunkText, extractPdfText } from "@/lib/pdf";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const session = await getSession();
  if (!session || session.role !== "child" || !session.childId) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const chat = await repo.getChat(id);
  if (!chat || chat.childId !== session.childId) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Нужен файл PDF (поле 'file')" }, { status: 400 });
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
    await repo.setBook(id, file.name, text);

    return NextResponse.json({ ok: true, fileName: file.name, chars: text.length, chunks: chunks.length });
  } catch (err) {
    console.error("book route error:", err);
    return NextResponse.json({ error: "Не удалось обработать PDF" }, { status: 500 });
  }
}
