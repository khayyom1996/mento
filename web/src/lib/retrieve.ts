/** Простой лексический поиск по кускам учебника (без векторной БД — для MVP). */

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-zа-яё0-9\s-]/gi, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2),
  );
}

export function retrieveChunks(chunks: string[], query: string, topN = 3): string[] {
  if (!chunks.length) return [];
  const qTokens = tokenize(query);
  if (qTokens.size === 0) return [];

  const scored = chunks.map((chunk, i) => {
    const cTokens = tokenize(chunk);
    let overlap = 0;
    for (const t of qTokens) if (cTokens.has(t)) overlap += 1;
    return { i, score: cTokens.size ? overlap / Math.sqrt(cTokens.size) : 0 };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored
    .filter((s) => s.score > 0)
    .slice(0, topN)
    .map((s) => chunks[s.i]);
}
